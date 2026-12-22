import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

let connectionPromise = null;
let embeddedServer = null;

// A temporary MongoDB for demo deployments without a hosted database. The
// package is only loaded when asked for, so normal runs never touch it.
async function startEmbeddedMongo() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  embeddedServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'pizza-delivery',
      // Small hosts (512 MB, a fraction of a CPU) start mongod slowly and
      // must keep its cache small.
      launchTimeout: 120000,
      args: ['--wiredTigerCacheSizeGB', '0.25'],
    },
  });
  // eslint-disable-next-line no-console
  console.warn('[db] Using an embedded temporary MongoDB - data is lost on restart.');
  return embeddedServer.getUri('pizza-delivery');
}

export function connectDB() {
  if (!env.mongoUri && !env.embeddedDb) {
    // eslint-disable-next-line no-console
    console.warn('[db] MONGO_URI is not set. Skipping database connection.');
    return Promise.resolve(null);
  }

  if (!connectionPromise) {
    const uri = env.mongoUri ? Promise.resolve(env.mongoUri) : startEmbeddedMongo();
    connectionPromise = uri
      .then((mongoUri) => mongoose.connect(mongoUri))
      .then((conn) => {
        // eslint-disable-next-line no-console
        console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      });
  }

  return connectionPromise;
}

export function getDbState() {
  return mongoose.connection.readyState; // 0 disconnected, 1 connected, 2 connecting, 3 disconnecting
}

export async function disconnectDB() {
  await mongoose.disconnect();
  connectionPromise = null;
  if (embeddedServer) {
    await embeddedServer.stop();
    embeddedServer = null;
  }
}
