import { createServer } from 'http';
import { SocketService } from './services/socket.service';
import { CronService } from './services/cron.service';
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
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200, // Limitar cada IP a 200 peticiones por ventana
  message: { error: 'Demasiadas peticiones desde esta IP, por favor intenta de nuevo más tarde.' }
});

// Middlewares
app.use(cors());
app.use(express.json());
app.use('/api/', apiLimiter); // Aplicar limite a todas las rutas /api/

// Servir la carpeta uploads estáticamente
app.use('/uploads', express.static('uploads'));

// Swagger documentation route
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/parking', parkingRoutes);





// Enterprise Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Crear el servidor HTTP puro a partir de la app de Express
const httpServer = createServer(app);

// Inicializar WebSockets (Fase 4 - Tiempo Real)
SocketService.init(httpServer);

// Inicializar Tareas Automáticas (Fase 3 - Cron Jobs)
const cronService = new CronService();
cronService.startJobs();

httpServer.listen(port, () => {
  console.log(`[Server]: Servidor ejecutándose en http://localhost:${port}`);
  console.log(`[Swagger]: Documentación en http://localhost:${port}/api-docs`);
});

