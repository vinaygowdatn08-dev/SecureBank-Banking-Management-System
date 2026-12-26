import mongoose from 'mongoose';

const adminAuditLogSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
  action: { type: String, required: true, trim: true, maxlength: 80, index: true },
  targetType: { type: String, enum: ['admin', 'user', 'account', 'transaction', 'beneficiary', 'system'], default: 'system' },
  targetId: { type: String, default: null, maxlength: 100 },
  ipAddress: { type: String, default: null, maxlength: 64 },
  userAgent: { type: String, default: null, maxlength: 512 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: () => ({}) }
}, { timestamps: true });

adminAuditLogSchema.index({ createdAt: -1 });

const AdminAuditLog = mongoose.model('AdminAuditLog', adminAuditLogSchema);
export default AdminAuditLog;
