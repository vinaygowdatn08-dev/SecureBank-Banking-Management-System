import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Admin from '../models/Admin.js';
import AdminAuditLog from '../models/AdminAuditLog.js';

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(backendDirectory, '.env') });

const required = ['MONGODB_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  console.error(`Missing required environment values: ${missing.join(', ')}`);
  process.exitCode = 1;
} else if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must contain at least 32 characters.');
  process.exitCode = 1;
} else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.ADMIN_EMAIL)) {
  console.error('ADMIN_EMAIL must be a valid email address.');
  process.exitCode = 1;
} else if (
  process.env.ADMIN_PASSWORD.length < 12 ||
  process.env.ADMIN_PASSWORD.length > 72 ||
  Buffer.byteLength(process.env.ADMIN_PASSWORD, 'utf8') > 72
) {
  console.error('ADMIN_PASSWORD must contain 12 to 72 characters and at most 72 UTF-8 bytes.');
  process.exitCode = 1;
} else {
  let session;
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const admin = await Admin.findOne({
        email: process.env.ADMIN_EMAIL.trim().toLowerCase()
      }).select('+tokenVersion').session(session);

      if (!admin) throw new Error('No administrator exists with that email; no account was changed.');

      admin.passwordHash = process.env.ADMIN_PASSWORD;
      admin.tokenVersion += 1;
      await admin.save({ session });

      await AdminAuditLog.create([{
        adminId: admin._id,
        action: 'ADMIN_PASSWORD_RESET',
        targetType: 'admin',
        targetId: admin._id.toString(),
        metadata: { sessionRevocation: 'all', method: 'controlled-cli-reset' }
      }], { session });
    });

    console.log(`Administrator password reset successfully; all sessions revoked for ${process.env.ADMIN_EMAIL.trim().toLowerCase()}.`);
  } catch (error) {
    console.error(`Unable to reset administrator password: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (session) await session.endSession();
    await mongoose.disconnect();
  }
}
