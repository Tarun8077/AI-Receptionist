import mongoose from 'mongoose';
import { env, isProduction } from '../config/env';
import { logger } from './logger';
// Side effect: registers every schema before anything queries or populates.
import '../db/models';

/**
 * Single Mongoose connection for the process. Fail-fast on boot (same
 * philosophy as env.ts): if the DB is unreachable we crash immediately with
 * a clear error instead of accepting traffic we can't serve.
 */
export async function connectDb(): Promise<void> {
  // In production, indexes are created via a deliberate step (Phase 11 deploy
  // docs), not on every boot — autoIndex on a large collection blocks.
  mongoose.set('autoIndex', !isProduction);

  mongoose.connection.on('error', (err) => {
    logger.error({ err }, 'MongoDB connection error');
  });
  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected — driver will retry automatically');
  });

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5_000, // don't hang for 30s when Mongo is down
  });
  logger.info(`MongoDB connected (${mongoose.connection.name})`);
}

export async function disconnectDb(): Promise<void> {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
}
