import cors from 'cors';
import helmet from 'helmet';
import { env } from './env.js';

export const corsMiddleware = cors({
  origin: env.NODE_ENV === 'production' ? env.FRONTEND_URL : true,
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
});

export const helmetMiddleware = helmet(
  env.NODE_ENV === 'development'
    ? { contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }
    : undefined,
);
