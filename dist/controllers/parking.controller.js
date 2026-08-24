"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParkingController = void 0;
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const pg_1 = require("pg");
const ai_service_1 = require("../services/ai.service");
const socket_service_1 = require("../services/socket.service");
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:1234@localhost:5432/parking_db';
const pool = new pg_1.Pool({ connectionString });
const adapter = new adapter_pg_1.PrismaPg(pool);
const prisma = new client_1.PrismaClient({ adapter });
const aiService = new ai_service_1.AiService();
// Función auxiliar para calcular el IoU (Intersection over Union) entre dos rectángulos
function calculateIoU(box1, box2) {
    const xA = Math.max(box1.x1, box2.x1);
    const yA = Math.max(box1.y1, box2.y1);
    const xB = Math.min(box1.x2, box2.x2);
    const yB = Math.min(box1.y2, box2.y2);
    const interArea = Math.max(0, xB - xA) * Math.max(0, yB - yA);
    const box1Area = (box1.x2 - box1.x1) * (box1.y2 - box1.y1);
    const box2Area = (box2.x2 - box2.x1) * (box2.y2 - box2.y1);
    const iou = interArea / (box1Area + box2Area - interArea);
    return iou;
}
class ParkingController {
    /**
     * Sube una imagen y la analiza mediante la IA, sin guardar en BD (Para pruebas).
     */
    async analyzeOnly(req, res) {
        try {
            if (!req.file) {
                res.status(400).json({ error: 'No se ha subido ninguna imagen' });
                return;
            }
            const imagePath = req.file.path;
            const result = await aiService.analyzeParkingImage(imagePath);
            res.status(200).json({
                message: 'Análisis de prueba exitoso',
                data: result,
            });
        }
        catch (error) {
            console.error('[ParkingController] Error en analyzeOnly:', error);
            res.status(500).json({ error: 'Error interno del servidor', details: error.message });
        }
    }
    /**
     * Sube una imagen, la analiza mediante la IA y guarda/actualiza los espacios individuales en BD.
     */
    async uploadAndAnalyze(req, res) {
        try {
            if (!req.file) {
                res.status(400).json({ error: 'No se ha subido ninguna imagen' });
                return;
            }
            let { parkingName } = req.body;
            if (!parkingName) {
                parkingName = 'Principal'; // Valor por defecto si el usuario no proporciona uno
            }
            const imagePath = req.file.path;
            // 1. Llamar al servicio de IA
            const aiResult = await aiService.analyzeParkingImage(imagePath);
            const { detections, freeSpaces, occupiedSpaces, totalSpaces } = aiResult;
            // 2. Obtener espacios actuales de este estacionamiento
            const existingSpaces = await prisma.parkingSpace.findMany({
                where: { parkingName }
            });
            // 3. Emparejamiento (Tracking) de los cajones detectados contra los existentes en la base de datos
            const matchedDetections = new Set();
            let newSpacesCount = existingSpaces.length;
            const IOU_THRESHOLD = 0.5;
            for (let i = 0; i < detections.length; i++) {
                const det = detections[i];
                const detBox = { x1: det.bbox[0], y1: det.bbox[1], x2: det.bbox[2], y2: det.bbox[3] };
                let bestMatch = null;
                let bestIou = 0;
                for (const space of existingSpaces) {
                    const spaceBox = { x1: space.x1, y1: space.y1, x2: space.x2, y2: space.y2 };
                    const iou = calculateIoU(detBox, spaceBox);
                    if (iou > bestIou && iou > IOU_THRESHOLD) {
                        bestIou = iou;
                        bestMatch = space;
                    }
                }
                if (bestMatch) {
                    // Actualizar el espacio existente
                    await prisma.parkingSpace.update({
                        where: { id: bestMatch.id },
                        data: {
                            status: det.class_name,
                            confidence: det.confidence,
                            // Opcional: actualizar un poco las coordenadas para que se vayan adaptando
                            x1: detBox.x1,
                            y1: detBox.y1,
                            x2: detBox.x2,
                            y2: detBox.y2,
                        }
                    });
                    matchedDetections.add(i);
                }
                else {
                    // Es un cajón nuevo
                    newSpacesCount++;
                    await prisma.parkingSpace.create({
                        data: {
                            parkingName,
                            spaceIdentifier: `Cajon_${newSpacesCount}`,
                            status: det.class_name,
                            confidence: det.confidence,
                            x1: detBox.x1,
                            y1: detBox.y1,
                            x2: detBox.x2,
                            y2: detBox.y2,
                        }
                    });
                }
            }
            // 4. Guardar en el historial (Registro Global de la foto)
            await prisma.parkingHistory.create({
                data: {
                    parkingName,
                    totalSpaces,
                    freeSpaces,
                    occupiedSpaces,
                    imagePath,
                }
            });
            // 5. Registrar en Auditoría (Trazabilidad)
            const user = req.user;
            if (user) {
                await prisma.auditLog.create({
                    data: {
                        userId: user.id,
                        action: 'UPLOAD_IMAGE',
                        details: `Analizó y actualizó estacionamiento: ${parkingName}`
                    }
                });
            }
            // Obtenemos el estado final de todos los cajones de este recinto para devolverlo
            const finalSpaces = await prisma.parkingSpace.findMany({
                where: { parkingName }
            });
            // 6. Notificar a las Pantallas / TVs en tiempo real (Socket.io)
            socket_service_1.SocketService.emit('parkingUpdated', {
                parkingName,
                totalSpaces,
                freeSpaces,
                occupiedSpaces,
                message: 'Nueva imagen procesada'
            });
            res.status(200).json({
                message: 'Imagen analizada y cajones actualizados correctamente',
                summary: {
                    totalSpaces, freeSpaces, occupiedSpaces
                },
                spaces: finalSpaces
            });
        }
        catch (error) {
            console.error('[ParkingController] Error en uploadAndAnalyze:', error);
            res.status(500).json({ error: 'Error interno del servidor', details: error.message });
        }
    }
    /**
     * Obtiene el último estado de los estacionamientos (por recinto y cajón).
     */
    async getStatus(req, res) {
        try {
            const { parkingName } = req.query;
            const filters = {};
            if (parkingName) {
                filters.parkingName = parkingName;
            }
            const spaces = await prisma.parkingSpace.findMany({
                where: filters
            });
            res.status(200).json(spaces);
        }
        catch (error) {
            console.error('[ParkingController] Error en getStatus:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
    /**
     * Obtiene registros filtrados por rango de fechas del historial.
     */
    async exportData(req, res) {
        try {
            const { startDate, endDate, parkingName } = req.query;
            const filters = {};
            if (startDate && endDate) {
                filters.analysisDate = {
                    gte: new Date(startDate),
                    lte: new Date(endDate),
                };
            }
            if (parkingName) {
                filters.parkingName = parkingName;
            }
            const records = await prisma.parkingHistory.findMany({
                where: filters,
                orderBy: { analysisDate: 'asc' },
            });
            res.status(200).json(records);
        }
        catch (error) {
            console.error('[ParkingController] Error en exportData:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
    /**
     * Obtiene la lista de nombres de estacionamientos disponibles en la base de datos.
     */
    async getLocations(req, res) {
        try {
            const locations = await prisma.parkingSpace.findMany({
                select: {
                    parkingName: true
                },
                distinct: ['parkingName']
            });
            const names = locations.map((l) => l.parkingName);
            // Si no hay ninguno, devolver al menos "Principal"
            if (names.length === 0) {
                names.push('Principal');
            }
            res.status(200).json(names);
        }
        catch (error) {
            console.error('[ParkingController] Error en getLocations:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
}
exports.ParkingController = ParkingController;
