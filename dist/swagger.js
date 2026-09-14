"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerSpec = void 0;
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Parking Monitoring API',
            version: '1.0.0',
            description: 'API para la gestión de estacionamientos y análisis de imágenes',
        },
        servers: [
            {
                url: 'http://localhost:3000',
                description: 'Servidor Local',
            },
        ],
        tags: [
            {
                name: 'Autenticación',
                description: 'Gestión de usuarios, login y acceso'
            },
            {
                name: 'Estacionamientos',
                description: 'Gestión y análisis de espacios de estacionamiento'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'Introduce tu token JWT aquí (sin la palabra Bearer)'
                }
            }
        },
        security: [{ bearerAuth: [] }]
    },
    // Documentamos las rutas basándonos en los comentarios de JSDoc
    apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};
exports.swaggerSpec = (0, swagger_jsdoc_1.default)(options);
