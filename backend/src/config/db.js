import mongoose from 'mongoose';
import { ENV } from './env.js';

let mongod = null;

const connectWithRetry = async (uri, retries = 3, delayMs = 2000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await mongoose.connect(uri, {
        autoIndex: true,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      });
      return conn;
    } catch (error) {
      if (attempt === retries) throw error;
      console.warn(`[MongoDB] Connection attempt ${attempt}/${retries} failed: ${error.message}. Retrying in ${delayMs}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
};

export const connectDB = async () => {
  try {
    let uri = ENV.MONGODB_URI;

    if (!uri) {
      console.log('No MONGODB_URI provided in environment. Initializing local MongoDB memory server for development/testing...');
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
      console.log(`In-memory MongoDB instance ready at: ${uri}`);
    }

    mongoose.set('strictQuery', false);
    const conn = await connectWithRetry(uri);
    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host} (DB: ${conn.connection.name})`);
    return conn;
  } catch (error) {
    console.error('[MongoDB] Connection error:', error.message);
    // If external URI failed, fallback to in-memory for resilience
    if (!mongod && ENV.NODE_ENV !== 'production') {
      try {
        console.log('Falling back to MongoMemoryServer for development...');
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        mongod = await MongoMemoryServer.create({
          instance: { 
            ipv6: false, 
            dbName: 'qissa-dev' 
          }
        });
        const uri = mongod.getUri();
        const conn = await mongoose.connect(uri, {
          autoIndex: true,
          serverSelectionTimeoutMS: 10000,
        });
        console.log(`[MongoDB] Connected to in-memory fallback: ${uri}`);
        return conn;
      } catch (fallbackErr) {
        console.error('[MongoDB] Fallback also failed:', fallbackErr.message);
        console.error('[MongoDB] Starting server without database - API will return empty results');
        // Don't exit - allow server to start for API testing
        // Return a mock connection object
        return null;
      }
    } else {
      if (ENV.NODE_ENV === 'production') {
        process.exit(1);
      }
      console.error('[MongoDB] Starting server without database - API will return empty results');
      return null;
    }
  }
};

export const closeDB = async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
};
