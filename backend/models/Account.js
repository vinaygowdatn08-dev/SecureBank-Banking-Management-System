import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  accountNumber: {
    type: String,
    required: true,
    unique: true,
    match: /^\d{12}$/
  },
  accountType: {
    type: String,
    enum: ['Savings Account', 'Current Account'],
    required: true
  },
  balanceCents: { type: Number, required: true, min: 0, default: 0, max: Number.MAX_SAFE_INTEGER },
  currency: { type: String, enum: ['USD'], default: 'USD' },
  status: { type: String, enum: ['Active', 'Frozen', 'Closed'], default: 'Active' }
}, { timestamps: true });

accountSchema.index({ userId: 1, createdAt: -1 });

const Account = mongoose.model('Account', accountSchema);
export default Account;
