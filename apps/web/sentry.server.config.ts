import * as Sentry from '@sentry/nextjs';

const dsn = process.env.SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    environment: process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    beforeSend(event) {
      // Redact Authorization header if it sneaks in
      const req = event.request;
      if (req?.headers?.authorization) {
        req.headers.authorization = '[REDACTED]';
      }
      return event;
    },
  });
}
