import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

/*
 * Content snapshot: moves the site's content from one database to another (e.g. this computer → MongoDB Atlas).
 *
 *   npm run export-data      writes server/data-export/site-content.json from the current database
 *   (automatic)              on start-up, if the database has no brands yet and the file exists, it is imported
 *
 * Left out on purpose: admin accounts (the host creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD)
 * and contact-form messages (visitors' personal details don't belong in uploaded files).
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SNAPSHOT_FILE = path.resolve(__dirname, '../data-export/site-content.json');
const COLLECTIONS = ['settings', 'brands', 'coupons', 'peptides', 'posts', 'pages'];
const { EJSON } = mongoose.mongo.BSON;

export async function exportSnapshot(file = SNAPSHOT_FILE) {
  const db = mongoose.connection.db;
  const out = { format: 'peptide-codes-snapshot', version: 1, collections: {} };
  for (const name of COLLECTIONS) {
    out.collections[name] = await db.collection(name).find({}).toArray();
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // EJSON keeps ObjectIds and dates exactly, so links between vendors, codes and prices survive the move
  fs.writeFileSync(file, EJSON.stringify(out, null, 1, { relaxed: false }));
  return Object.fromEntries(Object.entries(out.collections).map(([k, v]) => [k, v.length]));
}

/** Imports the snapshot only into an empty site (no brands), so it can never overwrite live edits. */
export async function importSnapshotIfEmpty(file = SNAPSHOT_FILE, log = console.log) {
  if (!fs.existsSync(file)) return null;
  const db = mongoose.connection.db;
  if ((await db.collection('brands').countDocuments()) > 0) return null;
  const data = EJSON.parse(fs.readFileSync(file, 'utf8'), { relaxed: false });
  if (data?.format !== 'peptide-codes-snapshot') { log('[snapshot] unrecognised file, skipped'); return null; }
  const counts = {};
  for (const name of COLLECTIONS) {
    const docs = data.collections?.[name] || [];
    if (!docs.length) continue;
    // Replace any starter content created before the import (e.g. default settings or pages)
    await db.collection(name).deleteMany({});
    await db.collection(name).insertMany(docs, { ordered: false });
    counts[name] = docs.length;
  }
  log(`[snapshot] imported site content: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}`);
  return counts;
}

// CLI: `node src/snapshot.js export`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await import('./env.js');
  const { connectDB, disconnectDB } = await import('./db.js');
  if (process.argv[2] !== 'export') { console.log('Usage: node src/snapshot.js export'); process.exit(1); }
  await connectDB();
  const counts = await exportSnapshot();
  console.log(`Exported to ${path.relative(process.cwd(), SNAPSHOT_FILE)}:`, counts);
  await disconnectDB();
  process.exit(0);
}
