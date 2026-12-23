import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss Z',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  redact: {
    paths: [
      'req.headers.authorization',
      'password',
      'rtsp_url',
      'rtspUrl',
      'token',
      'SUPABASE_SERVICE_ROLE_KEY',
    ],
    censor: '[PROTECTED]',
  },
});
