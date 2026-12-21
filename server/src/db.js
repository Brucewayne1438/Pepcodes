import mongoose from 'mongoose';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let memoryServer;

export async function connectDB() {
  let uri = process.env.MONGO_URI;

  if (!uri) {
    // LOCAL_DB=1 lets the live (production) build run on this computer with the local database
    if (process.env.NODE_ENV === 'production' && !process.env.LOCAL_DB) {
      throw new Error('MONGO_URI is required in production');
    }
    // Development fallback: a real MongoDB binary, persisted to server/.data
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve(__dirname, '../.data');
    fs.mkdirSync(dbPath, { recursive: true });
    memoryServer = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', port: 27027 },
    });
    uri = memoryServer.getUri('peptidecodes');
    console.log(`[db] Using local development database in ${dbPath}`);
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[db] Connected');
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop({ doCleanup: false });
}
