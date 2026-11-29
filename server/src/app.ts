import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import apiRouter from './routes';

export function createApp(): Express {
  const app = express();

  // CORS configuration
  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-demo-user-id', 'x-demo-user-email']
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

  // Mount API router
  app.use('/api', apiRouter);

  const platformInfo = {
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
  };

  // Serve client static files if built
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath, { index: false }));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      // Return JSON info for API/non-browser callers at root
      if (req.path === '/' && !req.headers.accept?.includes('text/html')) {
        return res.json(platformInfo);
      }
      // Serve SPA index.html for browsers
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  } else {
    // Root welcome / health check when client not built
    app.get('/', (_req: Request, res: Response) => {
      res.json(platformInfo);
    });
  }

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
