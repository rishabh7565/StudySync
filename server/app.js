import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { forbidden } from './utils/ApiError.js';
import env from './config/env.js';
import { getDBStatus } from './config/db.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import preferenceRoutes from './routes/preferenceRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import examRoutes from './routes/examRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({ mountRoutes } = {}) {
  const app = express();

  // Trust single proxy (Render / reverse proxy) for secure cookies & rate limiting
  if (env.isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: env.isProduction
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              frameAncestors: ["'none'"],
              baseUri: ["'none'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:'],
              connectSrc: ["'self'"],
            },
          }
        : false,
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin requests, curl, Postman, and Supertest (no Origin header)
        if (!origin) return callback(null, true);
        if (env.CLIENT_URLS.includes(origin)) return callback(null, true);
        return callback(forbidden('Request origin is not permitted.'));
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  if (!env.isTest) {
    app.use(morgan(':method :status :response-time ms'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  // Health check endpoint (used by Render & monitoring)
  app.get('/api/health', (_req, res) => {
    const dbStatus = getDBStatus();
    const isHealthy = dbStatus === 'connected';
    res.status(isHealthy || env.isTest ? 200 : 503).json({
      success: isHealthy || env.isTest,
      service: 'StudySync API',
      status: isHealthy ? 'healthy' : 'degraded',
      database: dbStatus,
      timestamp: new Date().toISOString(),
    });
  });

  // Apply global API rate limiting
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  }, apiLimiter);

  app.use('/api/auth', authRoutes);
  app.use('/api/preferences', preferenceRoutes);
  app.use('/api/subjects', subjectRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/schedules', scheduleRoutes);
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/assignments', assignmentRoutes);
  app.use('/api/exams', examRoutes);
  app.use('/api/notes', noteRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  if (typeof mountRoutes === 'function') {
    mountRoutes(app);
  }

  // Serve built React frontend in single-service production deployment
  const clientDistPath = path.resolve(__dirname, '../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(
      express.static(clientDistPath, {
        maxAge: env.isProduction ? '7d' : 0,
        setHeaders(res, file) {
          if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
        },
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use('/api/*', notFoundHandler);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
