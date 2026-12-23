import { buildApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { pool } from './db/index.js';

// Connected to Supabase PostgreSQL

async function main() {
  const app = buildApp();

  try {
    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });

    logger.info(`🚀 PPE Compliance Backend running on http://${env.HOST}:${env.PORT}`);
    logger.info(`📚 Swagger API Documentation available at http://${env.HOST}:${env.PORT}/documentation`);
  } catch (err) {
    logger.fatal({ err }, 'Failed to start server');
    process.exit(1);
  }

  // Graceful shutdown handling
  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info(`Received ${signal}. Shutting down gracefully...`);
      try {
        await app.close();
        await pool.end();
        logger.info('Server and database pool closed successfully.');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'Error during graceful shutdown');
        process.exit(1);
      }
    });
  });
}

main();
