import { Router, Request, Response, NextFunction } from 'express';
import { ParkingController } from '../controllers/parking.controller';
import { upload } from '../middlewares/upload.middleware';
import { authenticateToken, requireRole, AuthRequest } from '../middlewares/auth.middleware';

const router = Router();
const controller = new ParkingController();

// Middleware permisivo para pantalla pública / Kiosco TV
const optionalAuthForKiosk = (req: AuthRequest, res: Response, next: NextFunction): void => {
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
  authenticateToken(req, res, () => {
    next();
  });
};

/**
 * @swagger
 * tags:
 *   name: Estacionamientos
 *   description: Gestión y análisis de espacios de estacionamiento
 */

router.post('/analyze-only', authenticateToken, requireRole(['ADMIN', 'OPERATOR']), upload.single('image'), controller.analyzeOnly.bind(controller));
router.post('/upload', authenticateToken, requireRole(['ADMIN', 'OPERATOR']), upload.single('image'), controller.uploadAndAnalyze.bind(controller));
router.get('/status', optionalAuthForKiosk, requireRole(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getStatus.bind(controller));
router.get('/export', authenticateToken, requireRole(['ADMIN']), controller.exportData.bind(controller));
router.get('/locations', optionalAuthForKiosk, requireRole(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getLocations.bind(controller));
router.post('/locations', authenticateToken, requireRole(['ADMIN']), controller.addLocation.bind(controller));
router.delete('/locations/:id', authenticateToken, requireRole(['ADMIN']), controller.deleteLocation.bind(controller));
router.get('/events', optionalAuthForKiosk, requireRole(['ADMIN', 'OPERATOR', 'KIOSK_TV']), controller.getEvents.bind(controller));
router.get('/audit', authenticateToken, requireRole(['ADMIN']), controller.getAuditLogs.bind(controller));

export default router;
