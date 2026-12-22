import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env, isDevelopment } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import healthRoutes from './routes/health.routes.js';
import pizzaRoutes from './routes/pizza.routes.js';
import ingredientRoutes from './routes/ingredient.routes.js';
import builderRoutes from './routes/builder.routes.js';
import orderRoutes from './routes/order.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import adminOrderRoutes from './routes/adminOrder.routes.js';
import demoRoutes from './routes/demo.routes.js';
import { notFound, errorHandler } from './middleware/error.middleware.js';

const app = express();

// Behind a hosting proxy, req.ip would otherwise be the proxy's address for
// every visitor, and the rate limiter would treat them all as one client.
if (env.trustProxy > 0) {
  app.set('trust proxy', env.trustProxy);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Razorpay Checkout loads its script, opens its own frame and
        // reports back to razorpay.com; menu photos come from an image CDN.
        scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        connectSrc: ["'self'", 'https://*.razorpay.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    // Razorpay can open a bank or UPI window; same-origin would cut it off.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  }),
);
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

// Development only: in tests this would just bury the reporter's output, and
// in production request logging is the platform's job.
if (isDevelopment) {
  app.use(morgan('dev'));
}

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/pizzas', pizzaRoutes);
app.use('/api/ingredients', ingredientRoutes);
app.use('/api/builder', builderRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin/inventory', inventoryRoutes);
app.use('/api/admin/orders', adminOrderRoutes);
app.use('/api/demo', demoRoutes);

// One-origin deployment: the API also serves the built web client, and any
// non-API path falls through to index.html so client-side routes survive a
// refresh. Unknown /api paths still reach the JSON 404 below.
if (env.serveClient) {
  const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
  app.use(express.static(clientDist, { index: false, maxAge: '1y', immutable: true }));
  // Paths ending in a file extension (a missing asset) still get a real 404.
  app.get(/^\/(?!api(?:\/|$))(?!.*\.[a-z0-9]+$).*/i, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'), { maxAge: 0 });
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
