"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const parking_controller_1 = require("../controllers/parking.controller");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
const controller = new parking_controller_1.ParkingController();
// Middleware permisivo para pantalla pública / Kiosco TV
const optionalAuthForKiosk = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
        req.user = { id: 0, email: 'kiosk@public.tv', role: 'KIOSK_TV' };
        return next();
    }
    const token = authHeader.split(' ')[1];
    if (!token) {
        req.user = { id: 0, email: 'kiosk@public.tv', role: 'KIOSK_TV' };
        return next();
    }
    (0, auth_middleware_1.authenticateToken)(req, res, () => {
        next();
    });
};
/**
 * @swagger
 * tags:
 *   name: Estacionamientos
 *   description: Gestión y análisis de espacios de estacionamiento
 */
router.post('/analyze-only', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR']), upload_middleware_1.upload.single('image'), controller.analyzeOnly.bind(controller));
router.post('/upload', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR']), upload_middleware_1.upload.single('image'), controller.uploadAndAnalyze.bind(controller));
router.get('/status', optionalAuthForKiosk, (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getStatus.bind(controller));
router.get('/export', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN']), controller.exportData.bind(controller));
router.get('/locations', optionalAuthForKiosk, (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getLocations.bind(controller));
router.post('/locations', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN']), controller.addLocation.bind(controller));
router.delete('/locations/:id', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN']), controller.deleteLocation.bind(controller));
router.get('/events', optionalAuthForKiosk, (0, auth_middleware_1.requireRole)(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getEvents.bind(controller));
router.get('/audit', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN']), controller.getAuditLogs.bind(controller));
exports.default = router;
