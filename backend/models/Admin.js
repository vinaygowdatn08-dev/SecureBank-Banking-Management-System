import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const adminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin'], default: 'admin', immutable: true },
  status: { type: String, enum: ['Active', 'Disabled'], default: 'Active' },
  tokenVersion: { type: Number, default: 0, select: false }
}, { timestamps: true });

adminSchema.pre('save', async function hashPassword() {
  if (!this.isModified('passwordHash')) return;
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
  this.passwordHash = await bcrypt.hash(this.passwordHash, rounds);
});

adminSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

const Admin = mongoose.model('Admin', adminSchema);
export default Admin;
