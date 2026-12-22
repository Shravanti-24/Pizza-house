import cron from 'node-cron';
import { env } from '../config/env.js';
import { resetDemoData } from '../services/demo.service.js';

// 04:00 every day, in DEMO_RESET_TIMEZONE (India by default).
const DEFAULT_SCHEDULE = '0 4 * * *';

let task = null;

/**
 * Schedules the daily demo reset. Called from server.js only when
 * DEMO_MODE=true, so a real deployment can never wipe its own orders.
 */
export function startDemoResetJob() {
  if (task) return task;

  const configured = env.demoResetCronSchedule;
  const schedule = configured && cron.validate(configured) ? configured : DEFAULT_SCHEDULE;
  if (configured && schedule !== configured) {
    console.warn(
      `[demo-reset] Invalid DEMO_RESET_CRON_SCHEDULE "${configured}" - falling back to "${DEFAULT_SCHEDULE}".`,
    );
  }

  task = cron.schedule(
    schedule,
    async () => {
      try {
        const result = await resetDemoData();
        console.log(
          `[demo-reset] Deleted ${result.ordersDeleted} order(s) and ${result.usersDeleted} visitor account(s); restocked ${result.inventoryReset} ingredient(s).`,
        );
      } catch (error) {
        console.error('[demo-reset] Reset failed:', error.message);
      }
    },
    { timezone: env.demoResetTimezone },
  );

  console.log(`[demo-reset] Daily reset scheduled ("${schedule}", ${env.demoResetTimezone}).`);
  return task;
}

export function stopDemoResetJob() {
  if (task) {
    task.stop();
    task = null;
  }
}
