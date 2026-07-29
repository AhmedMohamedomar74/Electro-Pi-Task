import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Task Board API',
      version: '1.0.0',
      description: 'Task Board API with role-based authentication',
    },
    components: {
      securitySchemes: {
        AdminAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'Authorization',
          description: 'ADMIN <token>',
        },
        MemberAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'Authorization',
          description: 'MEMBER <token>',
        },
      },
    },
  },
  apis: ['src/modules/**/*.routes.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
