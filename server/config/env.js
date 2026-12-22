import dotenv from 'dotenv';

// `quiet: true` suppresses dotenv's promotional startup "tip" banner (and
// its external URLs) so server/seed script output stays clean for a demo.
dotenv.config({ quiet: true });

const required = ['JWT_SECRET'];
// MONGO_URI may be left out when EMBEDDED_DB=true starts a temporary database.
if (process.env.EMBEDDED_DB !== 'true') required.push('MONGO_URI');

if (process.env.NODE_ENV !== 'test') {
  for (const key of required) {
    if (!process.env[key]) {
      // eslint-disable-next-line no-console
      console.warn(`[config] Missing environment variable: ${key}. See .env.example.`);
    }
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Render sets RENDER_EXTERNAL_URL to the service's own https address.
  clientUrl: process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
  resendApiKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Pizza House <onboarding@resend.dev>',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  adminName: process.env.ADMIN_NAME || '',
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  // Cron expression for the low-stock check (jobs/lowStockCron.job.js).
  // Unset uses the module's own default (every 15 minutes).
  lowStockCronSchedule: process.env.LOW_STOCK_CRON_SCHEDULE || '',
  // Public demo deployment: one-click demo accounts, catalogue bootstrap on
  // startup and a daily data reset. Never enable it for a real shop.
  demoMode: process.env.DEMO_MODE === 'true',
  // With no MONGO_URI, start a temporary MongoDB inside this process
  // (mongodb-memory-server). Its data is lost on every restart, which suits
  // a self-seeding demo and nothing else. MONGO_URI always takes precedence.
  embeddedDb: process.env.EMBEDDED_DB === 'true',
  demoResetCronSchedule: process.env.DEMO_RESET_CRON_SCHEDULE || '',
  demoResetTimezone: process.env.DEMO_RESET_TIMEZONE || 'Asia/Kolkata',
  // Serve the built web client (client/dist) from the API process, so the
  // site and the API share one origin and the session cookie is first-party.
  serveClient: process.env.SERVE_CLIENT === 'true',
  // Number of reverse proxies in front of the app (1 on Render, Railway,
  // Heroku and similar). Without it every visitor shares the proxy's IP and
  // the rate limiter would lock everyone out together.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
};

export const isProduction = env.nodeEnv === 'production';
export const isDevelopment = env.nodeEnv === 'development';
