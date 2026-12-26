import mongoose from 'mongoose';

const beneficiarySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  accountNumber: { type: String, required: true, match: /^\d{12}$/ },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  nickname: { type: String, trim: true, maxlength: 50, default: '' },
  bankName: { type: String, default: 'SecureBank' }
}, { timestamps: true });

beneficiarySchema.index({ userId: 1, accountNumber: 1 }, { unique: true });

const Beneficiary = mongoose.model('Beneficiary', beneficiarySchema);
export default Beneficiary;
