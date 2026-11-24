"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParkingController = void 0;
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const pg_1 = require("pg");
const ai_service_1 = require("../services/ai.service");
const socket_service_1 = require("../services/socket.service");
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:1234@localhost:5432/postgres';
const pool = new pg_1.Pool({ connectionString });
const adapter = new adapter_pg_1.PrismaPg(pool);
const prisma = new client_1.PrismaClient({ adapter });
const aiService = new ai_service_1.AiService();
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
    async uploadAndAnalyze(req, res) {
        try {
            if (!req.file) {
                res.status(400).json({ error: 'No se ha subido ninguna imagen' });
                return;
            }
            let { parkingName, appendMode } = req.body;
            if (!parkingName) {
                parkingName = 'Nivel 1 (Principal)';
            }
            const isAppend = appendMode === 'true' || appendMode === true;
            const imagePath = req.file.path;
            const aiResult = await aiService.analyzeParkingImage(imagePath);
            const { detections, freeSpaces, occupiedSpaces, totalSpaces } = aiResult;
            const existingSpaces = await prisma.parkingSpace.findMany({
                where: { parkingName }
            });
            const matchedDetections = new Set();
            const matchedExistingIds = new Set();
            const createdSpaceIds = [];
            let newSpacesCount = existingSpaces.length;
            const IOU_THRESHOLD = 0.5;
            for (let i = 0; i < detections.length; i++) {
                const det = detections[i];
                const detBox = { x1: det.bbox[0], y1: det.bbox[1], x2: det.bbox[2], y2: det.bbox[3] };
                let bestMatch = null;
                let bestIou = 0;
                if (!isAppend) {
                    for (const space of existingSpaces) {
                        const spaceBox = { x1: space.x1, y1: space.y1, x2: space.x2, y2: space.y2 };
                        const iou = calculateIoU(detBox, spaceBox);
                        if (iou > bestIou && iou > IOU_THRESHOLD) {
                            bestIou = iou;
                            bestMatch = space;
                        }
                    }
                }
                const rawStatus = (det.class_name || '').toString().toLowerCase();
                const isFree = rawStatus === 'free_space' || rawStatus === 'vacio' || rawStatus === 'vacío' || rawStatus === 'libre' || rawStatus === 'empty';
                const normalizedStatus = isFree ? 'free_space' : 'occupied_space';
                if (bestMatch) {
                    if (bestMatch.status !== normalizedStatus) {
                        await prisma.parkingSpace.update({
                            where: { id: bestMatch.id },
                            data: {
                                status: normalizedStatus,
                                confidence: det.confidence,
                                x1: detBox.x1,
                                y1: detBox.y1,
                                x2: detBox.x2,
                                y2: detBox.y2,
                            }
                        });
                        await prisma.spaceEventLog.create({
                            data: {
                                parkingSpaceId: bestMatch.id,
                                previousStatus: bestMatch.status,
                                newStatus: normalizedStatus
                            }
                        });
                    }
                    matchedDetections.add(i);
                    matchedExistingIds.add(bestMatch.id);
                }
                else {
                    newSpacesCount++;
                    const created = await prisma.parkingSpace.create({
                        data: {
                            parkingName,
                            spaceIdentifier: `Cajon_${newSpacesCount}`,
                            status: normalizedStatus,
                            confidence: det.confidence,
                            x1: detBox.x1,
                            y1: detBox.y1,
                            x2: detBox.x2,
                            y2: detBox.y2,
                        }
                    });
                    createdSpaceIds.push(created.id);
                }
            }
            // LIMPIEZA: Solo eliminar cajones fantasma si NO estamos agregando una nueva cámara adicional al recinto
            if (!isAppend) {
                const phantomIds = existingSpaces
                    .filter(space => !matchedExistingIds.has(space.id))
                    .map(space => space.id);
                if (phantomIds.length > 0) {
                    await prisma.parkingSpace.deleteMany({
                        where: { id: { in: phantomIds } }
                    });
                }
            }
            const historyRec = await prisma.parkingHistory.create({
                data: {
                    parkingName,
                    totalSpaces,
                    freeSpaces,
                    occupiedSpaces,
                    imagePath,
                }
            });
            const user = req.user;
            if (user && user.id) {
                await prisma.auditLog.create({
                    data: {
                        userId: user.id,
                        action: 'UPLOAD_IMAGE',
                        details: `Analizó y actualizó estacionamiento: ${parkingName} (${createdSpaceIds.length} nuevos registros)`
                    }
                });
            }
            const finalSpaces = await prisma.parkingSpace.findMany({
                where: { parkingName }
            });
            // Emit to specific room (Phase 4)
            if (typeof socket_service_1.SocketService.emitToRoom === 'function') {
                socket_service_1.SocketService.emitToRoom(parkingName, 'parkingUpdated', {
                    parkingName,
                    totalSpaces,
                    freeSpaces,
                    occupiedSpaces,
                    message: 'Nueva imagen procesada'
                });
            }
            else {
                socket_service_1.SocketService.emit('parkingUpdated', {
                    parkingName,
                    totalSpaces,
                    freeSpaces,
                    occupiedSpaces,
                    message: 'Nueva imagen procesada'
                });
            }
            res.status(200).json({
                message: 'Imagen analizada y cajones actualizados correctamente',
                summary: {
                    totalSpaces, freeSpaces, occupiedSpaces
                },
                createdSpaceIds,
                historyId: historyRec.id,
                spaces: finalSpaces
            });
        }
        catch (error) {
            console.error('[ParkingController] Error en uploadAndAnalyze:', error);
            res.status(500).json({ error: 'Error interno del servidor', details: error.message });
        }
    }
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
    async exportData(req, res) {
        try {
            const { startDate, endDate, parkingName, page = "1", limit = "50" } = req.query;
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
            const pageNumber = parseInt(page, 10) || 1;
            const pageSize = parseInt(limit, 10) || 50;
            const skip = (pageNumber - 1) * pageSize;
            const [totalRecords, records] = await Promise.all([
                prisma.parkingHistory.count({ where: filters }),
                prisma.parkingHistory.findMany({
                    where: filters,
                    orderBy: { analysisDate: 'asc' },
                    skip,
                    take: pageSize
                })
            ]);
            res.status(200).json({
                meta: {
                    total: totalRecords,
                    page: pageNumber,
                    limit: pageSize,
                    totalPages: Math.ceil(totalRecords / pageSize)
                },
                data: records
            });
        }
        catch (error) {
            console.error('[ParkingController] Error en exportData:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
    async getLocations(req, res) {
        try {
            const locations = await prisma.location.findMany();
            if (locations.length === 0) {
                // Fallback default
                res.status(200).json([{ name: 'Principal' }]);
                return;
            }
            res.status(200).json(locations);
        }
        catch (error) {
            console.error('[ParkingController] Error en getLocations:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
    async addLocation(req, res) {
        try {
            const { name, description } = req.body;
            if (!name) {
                res.status(400).json({ error: 'El nombre del piso/locación es requerido' });
                return;
            }
            const newLocation = await prisma.location.create({
                data: { name, description }
            });
            res.status(201).json({ message: 'Piso/Locación creado con éxito', data: newLocation });
        }
        catch (error) {
            console.error('[ParkingController] Error en addLocation:', error);
            res.status(500).json({ error: 'Error interno o nombre duplicado' });
        }
    }
    async deleteLocation(req, res) {
        try {
            const { id } = req.params;
            const numId = parseInt(id, 10);
            if (isNaN(numId)) {
                res.status(400).json({ error: 'ID inválido' });
                return;
            }
            await prisma.location.delete({
                where: { id: numId }
            });
            res.status(200).json({ message: 'Piso/Locación eliminado con éxito' });
        }
        catch (error) {
            console.error('[ParkingController] Error en deleteLocation:', error);
            res.status(500).json({ error: 'Error al eliminar el piso/locación' });
        }
    }
    async getEvents(req, res) {
        try {
            const { limit = '20' } = req.query;
            const pageSize = parseInt(limit, 10) || 20;
            const events = await prisma.spaceEventLog.findMany({
                take: pageSize,
                orderBy: { timestamp: 'desc' },
                include: {
                    parkingSpace: true
                }
            });
            res.status(200).json(events);
        }
        catch (error) {
            console.error('[ParkingController] Error en getEvents:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
    async getAuditLogs(req, res) {
        try {
            const { limit = '50' } = req.query;
            const pageSize = parseInt(limit, 10) || 50;
            const logs = await prisma.auditLog.findMany({
                take: pageSize,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: {
                        select: { email: true, role: true }
                    }
                }
            });
            res.status(200).json(logs);
        }
        catch (error) {
            console.error('[ParkingController] Error en getAuditLogs:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
    async deleteCameraRecords(req, res) {
        try {
            const { spaceIds, historyId, parkingName, count } = req.body;
            let deletedCount = 0;
            if (Array.isArray(spaceIds) && spaceIds.length > 0) {
                const numericIds = spaceIds.map((id) => Number(id)).filter((id) => !isNaN(id));
                if (numericIds.length > 0) {
                    const delRes = await prisma.parkingSpace.deleteMany({
                        where: { id: { in: numericIds } }
                    });
                    deletedCount = delRes.count;
                }
            }
            else if (parkingName && count && Number(count) > 0) {
                // Fallback: eliminar los últimos N registros creados en ese recinto
                const latestSpaces = await prisma.parkingSpace.findMany({
                    where: { parkingName },
                    orderBy: { id: 'desc' },
                    take: Number(count)
                });
                const idsToDelete = latestSpaces.map(s => s.id);
                if (idsToDelete.length > 0) {
                    const delRes = await prisma.parkingSpace.deleteMany({
                        where: { id: { in: idsToDelete } }
                    });
                    deletedCount = delRes.count;
                }
            }
            if (historyId && !isNaN(Number(historyId))) {
                await prisma.parkingHistory.deleteMany({
                    where: { id: Number(historyId) }
                });
            }
            const user = req.user;
            if (user && user.id) {
                await prisma.auditLog.create({
                    data: {
                        userId: user.id,
                        action: 'DELETE_CAMERA_RECORDS',
                        details: `Eliminó ${deletedCount} registros de estacionamientos asociados a cámara en ${parkingName || 'recinto'}`
                    }
                });
            }
            socket_service_1.SocketService.emit('parkingUpdated', {
                parkingName: parkingName || 'Principal',
                message: `Se eliminaron ${deletedCount} registros de estacionamientos`
            });
            res.status(200).json({
                message: 'Registros de estacionamientos eliminados correctamente',
                deletedCount
            });
        }
        catch (error) {
            console.error('[ParkingController] Error en deleteCameraRecords:', error);
            res.status(500).json({ error: 'Error al eliminar los registros de la cámara' });
        }
    }
}
exports.ParkingController = ParkingController;
