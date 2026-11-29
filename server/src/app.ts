import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import apiRouter from './routes';

export function createApp(): Express {
  const app = express();

  // CORS configuration
  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    })
  );

  // Body parsers
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Lightweight request logging
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    }
    next();
  });

  // Root welcome / health check
  app.get('/', (_req: Request, res: Response) => {
    res.json({
      name: 'Needle Platform API',
      tagline: 'Bandcamp-inspired independent editorial music platform',
      version: '1.0.0',
      status: 'operational',
      endpoints: {
        health: '/api/health',
        albums: '/api/albums',
        artists: '/api/artists',
        wishlist: '/api/wishlist',
        collection: '/api/collection',
        discover: '/api/discover',
        voiceNarration: '/api/voice/narrate',
        workflowDiscover: '/api/workflow/discover'
      }
    });
  });

  // Mount API router
  app.use('/api', apiRouter);

  // 404 Catch-all handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: `Endpoint ${req.method} ${req.path} not found.`
    });
  });

  // Global error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Internal Server Error'
    });
  });

  return app;
}
