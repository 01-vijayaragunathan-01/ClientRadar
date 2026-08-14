// ─── Express application ──────────────────────────────────────────────────────
// Kept separate from the listener so tests can mount the app without binding a
// port.

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { apiRouter } from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimit';

export function createApp() {
  const app = express();

  // Behind a proxy the client IP arrives in X-Forwarded-For; without this the
  // rate limiter would bucket every request under the proxy's address.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());

  // Credentialed CORS cannot use a wildcard origin, so every allowed front end
  // is named explicitly.
  //
  // A callback rather than a fixed string because Netlify serves each deploy
  // preview from its own subdomain (abc123--site.netlify.app). Naming only the
  // production URL would leave every preview build unable to call the API,
  // which looks like the backend being down.
  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header: same-origin, curl, or a health check. Not a browser
        // cross-site request, so there is nothing to police.
        if (!origin) return callback(null, true);

        if (env.allowedOrigins.includes(origin)) return callback(null, true);

        // Any preview subdomain of an allowed Netlify site.
        const previewOf = env.allowedOrigins.some((allowed) => {
          const host = allowed.replace(/^https?:\/\//, '');
          return host.endsWith('.netlify.app') && origin.endsWith(`--${host}`);
        });
        if (previewOf) return callback(null, true);

        return callback(new Error(`Origin ${origin} is not allowed`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  // A body cap keeps a single oversized request from exhausting memory.
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api', apiLimiter, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
