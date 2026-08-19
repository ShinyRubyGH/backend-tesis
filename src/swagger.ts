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
  },
  // Documentamos las rutas basándonos en los comentarios de JSDoc en los archivos de rutas
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

export const swaggerSpec = swaggerJSDoc(options);
