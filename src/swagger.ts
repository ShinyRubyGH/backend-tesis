import swaggerJSDoc from 'swagger-jsdoc';

const options: swaggerJSDoc.Options = {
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

export const swaggerSpec = swaggerJSDoc(options);
