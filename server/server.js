import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startLowStockCronJob } from './jobs/lowStockCron.job.js';
import { startDemoResetJob } from './jobs/demoReset.job.js';
import { bootstrapDemoData } from './services/demo.service.js';

async function start() {
  const connection = await connectDB();

  // A fresh demo database needs no manual seeding: the catalogue, stock and
  // demo accounts are created on first boot.
  if (env.demoMode && connection) {
    const { seededCatalogue } = await bootstrapDemoData();
    console.log(
      `[demo] Demo mode on${seededCatalogue ? ' - seeded the catalogue into an empty database' : ''}.`,
    );
  }

  app.listen(env.port, () => {
    console.log(`[server] Listening on port ${env.port} (${env.nodeEnv})`);
  });

  // Scheduled independently of any HTTP request - runs for as long as the
  // server process does, not only while someone has the inventory page open.
  startLowStockCronJob();

  if (env.demoMode) {
    startDemoResetJob();
  }
}

start().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});
