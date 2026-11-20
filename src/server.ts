import { createServer } from 'http';
import { SocketService } from './services/socket.service';
import { CronService } from './services/cron.service';
import { logger } from './utils/logger';
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './swagger';
import parkingRoutes from './routes/parking.routes';
import authRoutes from './routes/auth.routes';
import rateLimit from 'express-rate-limit';

const app = express();
const port = process.env.PORT || 3000;

// Enterprise Security: Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5000,
  message: { error: 'Demasiadas peticiones desde esta IP, por favor intenta de nuevo más tarde.' }
});

app.use(cors());
app.use(express.json());
app.use('/api/', apiLimiter);
app.use('/uploads', express.static('uploads'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api/parking', parkingRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

const httpServer = createServer(app);
SocketService.init(httpServer);

const cronService = new CronService();
cronService.startJobs();

httpServer.listen(port, () => {
  logger.info(`[Server]: Servidor ejecutándose en http://localhost:${port}`);
  logger.info(`[Swagger]: Documentación en http://localhost:${port}/api-docs`);
});
