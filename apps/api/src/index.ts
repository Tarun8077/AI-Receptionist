import { buildApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';
import { connectDb, disconnectDb } from './lib/db';

async function main() {
  // DB first, then listen — never accept requests we can't serve.
  await connectDb();

  const app = buildApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  /**
   * Graceful shutdown: on deploys, Railway sends SIGTERM. We stop accepting new
   * connections and let in-flight requests (and later, live calls) finish
   * instead of dropping them mid-response.
   */
  function shutdown(signal: string) {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(() => {
      void disconnectDb().finally(() => process.exit(0));
    });
    // Force-exit if something hangs (e.g. an open WebSocket) beyond 10s
    setTimeout(() => process.exit(1), 10_000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start API');
  process.exit(1);
});
