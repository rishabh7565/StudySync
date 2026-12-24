import env, { validateEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

let server;

async function startServer() {
  try {
    validateEnv();
    await connectDB(env.MONGO_URI);
    console.log('[StudySync] Connected to MongoDB successfully');

    const app = createApp();

    server = app.listen(env.PORT, () => {
      console.log(`[StudySync] Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });
  } catch {
    console.error('[StudySync] Startup failed. Check server settings and database connectivity.');
    process.exit(1);
  }
}

async function gracefulShutdown(signal) {
  console.log(`[StudySync] Received ${signal}. Closing server gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      console.log('[StudySync] Shutdown complete.');
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
