"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = require("http");
const socket_service_1 = require("./services/socket.service");
const cron_service_1 = require("./services/cron.service");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const swagger_1 = require("./swagger");
const parking_routes_1 = __importDefault(require("./routes/parking.routes"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
// Enterprise Security: Rate Limiting
const apiLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 200, // Limitar cada IP a 200 peticiones por ventana
    message: { error: 'Demasiadas peticiones desde esta IP, por favor intenta de nuevo más tarde.' }
});
// Middlewares
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use('/api/', apiLimiter); // Aplicar limite a todas las rutas /api/
// Servir la carpeta uploads estáticamente
app.use('/uploads', express_1.default.static('uploads'));
// Swagger documentation route
app.use('/api-docs', swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_1.swaggerSpec));
// API Routes
app.use('/api/auth', auth_routes_1.default);
app.use('/api/parking', parking_routes_1.default);
// Enterprise Health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});
// Crear el servidor HTTP puro a partir de la app de Express
const httpServer = (0, http_1.createServer)(app);
// Inicializar WebSockets (Fase 4 - Tiempo Real)
socket_service_1.SocketService.init(httpServer);
// Inicializar Tareas Automáticas (Fase 3 - Cron Jobs)
const cronService = new cron_service_1.CronService();
cronService.startJobs();
httpServer.listen(port, () => {
    console.log(`[Server]: Servidor ejecutándose en http://localhost:${port}`);
    console.log(`[Swagger]: Documentación en http://localhost:${port}/api-docs`);
});
