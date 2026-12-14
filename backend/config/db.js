import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import env from './env.js';

let memoryServer = null;

export async function connectDB() {
  mongoose.set('strictQuery', true);

  if (!mongoose.connection.listeners('connected').length) {
    mongoose.connection.on('connected', () => {
      console.log(`[MongoDB] Connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    });
    mongoose.connection.on('error', (err) => {
      console.error(`[MongoDB] Connection error: ${err.message}`);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Disconnected');
    });
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 2500,
    });
    return mongoose.connection;
  } catch (err) {
    const isLocalRefused =
      env.nodeEnv !== 'production' &&
      (err.message?.includes('ECONNREFUSED') || err.name === 'MongooseServerSelectionError');

    if (!isLocalRefused) {
      throw err;
    }

    console.warn(
      `[MongoDB] No external MongoDB listening at ${env.mongoUri}. Starting persistent local embedded MongoDB...`
    );
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(env.backendRoot, '.mongodb-data');
    fs.mkdirSync(dbPath, { recursive: true });

    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
        dbName: 'ai_virtual_trial_room',
      },
    });

    const memUri = memoryServer.getUri('ai_virtual_trial_room');
    await mongoose.connect(memUri);
    return mongoose.connection;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
