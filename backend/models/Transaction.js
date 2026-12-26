import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const transactionSchema = new mongoose.Schema({
  transactionNumber: {
    type: String,
    unique: true,
    required: true,
    default: () => `TXN${randomBytes(6).toString('hex').toUpperCase()}`
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true, index: true },
  accountNumber: { type: String, required: true, index: true },
  type: { type: String, enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER'], required: true },
  direction: { type: String, enum: ['INCOMING', 'OUTGOING', 'NEUTRAL'], default: 'NEUTRAL' },
  amountCents: { type: Number, required: true, min: 1 },
  description: { type: String, required: true, trim: true, maxlength: 200 },
  status: { type: String, enum: ['SUCCESS'], default: 'SUCCESS' },
  openingBalanceCents: { type: Number, required: true, min: 0 },
  closingBalanceCents: { type: Number, required: true, min: 0 },
  counterpartyAccountNumber: { type: String, default: null },
  counterpartyName: { type: String, default: null },
  reference: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null }
}, { timestamps: true });

transactionSchema.index({ accountId: 1, createdAt: -1 });
transactionSchema.index({ userId: 1, type: 1, status: 1, createdAt: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;
