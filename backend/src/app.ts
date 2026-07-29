import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { pinoHttp } from 'pino-http';
import { logger } from './config/logger.js';
import { corsMiddleware, helmetMiddleware } from './config/security.js';
import { swaggerSpec } from './config/swagger.js';
import { v1Router } from './routes/index.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { prisma } from './lib/prisma.js';

const app = express();

app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.json());
app.use(pinoHttp({ logger }));

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      uptime: process.uptime(),
    });
  } catch (err) {
    logger.error({ err }, 'Health check — database disconnected');
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
    });
  }
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/v1', v1Router);
app.use(notFound);
app.use(errorHandler);

export { app };
