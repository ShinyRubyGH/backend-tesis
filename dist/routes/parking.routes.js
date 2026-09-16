"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const parking_controller_1 = require("../controllers/parking.controller");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
const controller = new parking_controller_1.ParkingController();
/**
 * @swagger
 * tags:
 *   name: Estacionamientos
 *   description: Gestión y análisis de espacios de estacionamiento
 */
router.use(auth_middleware_1.authenticateToken);
/**
 * @swagger
 * /api/parking/analyze-only:
 *   post:
 *     summary: (Prueba) Analiza una imagen de estacionamiento sin guardarla en la base de datos.
 *     tags: [Estacionamientos]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Imagen capturada del estacionamiento.
 *     responses:
 *       200:
 *         description: Análisis retornado correctamente.
 */
router.post('/analyze-only', (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR']), upload_middleware_1.upload.single('image'), controller.analyzeOnly.bind(controller));
/**
 * @swagger
 * /api/parking/upload:
 *   post:
 *     summary: Sube una imagen para analizarla y actualizar el estado del estacionamiento.
 *     tags: [Estacionamientos]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               parkingName:
 *                 type: string
 *                 description: Nombre o identificador del lugar. Si lo dejas vacío se guardará en "Principal".
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Imagen capturada del estacionamiento.
 *     responses:
 *       200:
 *         description: Imagen analizada y guardada correctamente.
 *       400:
 *         description: Faltan parámetros (imagen o nombre).
 */
router.post('/upload', (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR']), upload_middleware_1.upload.single('image'), controller.uploadAndAnalyze.bind(controller));
/**
 * @swagger
 * /api/parking/status:
 *   get:
 *     summary: Obtiene el estado actual (disponible/ocupado) de todos los estacionamientos.
 *     tags: [Estacionamientos]
 *     responses:
 *       200:
 *         description: Lista con el estado más reciente de cada estacionamiento.
 */
router.get('/status', (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getStatus.bind(controller));
/**
 * @swagger
 * /api/parking/export:
 *   get:
 *     summary: Obtiene el historial de registros para exportación (diaria, mensual, etc.).
 *     tags: [Estacionamientos]
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Fecha de inicio (ISO 8601)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Fecha de fin (ISO 8601)
 *     responses:
 *       200:
 *         description: Historial de registros.
 */
router.get('/export', (0, auth_middleware_1.requireRole)(['ADMIN']), controller.exportData.bind(controller));
/**
 * @swagger
 * /api/parking/locations:
 *   get:
 *     summary: Obtiene la lista de estacionamientos únicos disponibles.
 *     tags: [Estacionamientos]
 *     responses:
 *       200:
 *         description: Arreglo de strings con los nombres.
 */
router.get('/locations', (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getLocations.bind(controller));
/**
 * @swagger
 * /api/parking/locations:
 *   post:
 *     summary: Añadir un nuevo piso o ubicación (Admin).
 *     tags: [Estacionamientos]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Ubicación creada.
 */
router.post('/locations', (0, auth_middleware_1.requireRole)(['ADMIN']), controller.addLocation.bind(controller));
/**
 * @swagger
 * /api/parking/locations/{id}:
 *   delete:
 *     summary: Eliminar un piso o ubicación (Admin).
 *     tags: [Estacionamientos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ubicación eliminada.
 */
router.delete('/locations/:id', (0, auth_middleware_1.requireRole)(['ADMIN']), controller.deleteLocation.bind(controller));
/**
 * @swagger
 * /api/parking/events:
 *   get:
 *     summary: Obtiene el feed de eventos recientes.
 *     tags: [Estacionamientos]
 *     responses:
 *       200:
 *         description: Lista de eventos.
 */
router.get('/events', (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getEvents.bind(controller));
/**
 * @swagger
 * /api/parking/audit:
 *   get:
 *     summary: Obtiene los registros de auditoría (Admin).
 *     tags: [Estacionamientos]
 *     responses:
 *       200:
 *         description: Lista de auditoría.
 */
router.get('/audit', (0, auth_middleware_1.requireRole)(['ADMIN']), controller.getAuditLogs.bind(controller));
exports.default = router;
