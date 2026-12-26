import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Admin from '../models/Admin.js';

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(backendDirectory, '.env') });

const required = ['MONGODB_URI', 'JWT_SECRET', 'ADMIN_NAME', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment values: ${missing.join(', ')}`);
  process.exitCode = 1;
} else if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must contain at least 32 characters.');
  process.exitCode = 1;
} else if (
  process.env.ADMIN_PASSWORD.length < 12 ||
  process.env.ADMIN_PASSWORD.length > 72 ||
  Buffer.byteLength(process.env.ADMIN_PASSWORD, 'utf8') > 72
) {
  console.error('ADMIN_PASSWORD must contain 12 to 72 characters and at most 72 UTF-8 bytes.');
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    if (await Admin.exists()) {
      throw new Error('An administrator already exists; bootstrap is disabled.');
    }

    await Admin.create({
      name: process.env.ADMIN_NAME,
      email: process.env.ADMIN_EMAIL.toLowerCase(),
      passwordHash: process.env.ADMIN_PASSWORD,
      role: 'admin',
      status: 'Active'
    });
    console.log('Initial SecureBank administrator created. Remove the ADMIN_* environment values from this shell.');
  } catch (error) {
    console.error(`Unable to create initial administrator: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
