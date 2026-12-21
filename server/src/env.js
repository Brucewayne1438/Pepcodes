// Loads server/.env no matter which folder the server is started from (project root on hosts like Render,
// server/ on this computer). On a host, real environment variables are used and this file is simply absent.
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') });

// Public address: SITE_URL if set (your own domain), otherwise the address Render assigns (RENDER_EXTERNAL_URL)
if (!process.env.SITE_URL && process.env.RENDER_EXTERNAL_URL) process.env.SITE_URL = process.env.RENDER_EXTERNAL_URL;
