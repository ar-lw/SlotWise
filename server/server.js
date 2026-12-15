const createApp = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const { config, assertConfig } = require('./config/env');

async function start() {
  try {
    assertConfig();
    const location = await connectDatabase();
    console.log(`[db] connected to ${location}`);

    const app = createApp();
    const server = app.listen(config.port, '127.0.0.1', () => {
      console.log(`[api] SlotWise running at http://127.0.0.1:${config.port}/api`);
      console.log(`[api] environment: ${config.env}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[api] ${signal} received, shutting down`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[api] failed to start:', error.message);
    process.exit(1);
  }
}

start();
