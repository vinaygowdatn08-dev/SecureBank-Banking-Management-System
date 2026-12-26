import Account from '../models/Account.js';
import Beneficiary from '../models/Beneficiary.js';
import ApiError from '../utils/ApiError.js';

const resolveAccount = async (userId, accountNumber) => {
  const account = await Account.findOne({ accountNumber, status: 'Active' }).populate('userId', 'name');
  if (!account) throw new ApiError(404, 'Active SecureBank account not found.');
  const ownAccount = await Account.exists({ userId, accountNumber });
  if (ownAccount) throw new ApiError(400, 'You cannot add your own account as a beneficiary.');
  return account;
};

export const addBeneficiary = async (userId, { accountNumber, nickname }) => {
  const account = await resolveAccount(userId, accountNumber);
  const beneficiary = await Beneficiary.create({
    userId,
    accountNumber,
    name: account.userId.name,
    nickname: nickname || ''
  });
  return beneficiary;
};

export const listBeneficiaries = (userId) => Beneficiary.find({ userId }).sort({ createdAt: -1 });

export const updateBeneficiary = async (userId, id, updates) => {
  const beneficiary = await Beneficiary.findOne({ _id: id, userId });
  if (!beneficiary) throw new ApiError(404, 'Beneficiary not found.');
  if (updates.accountNumber && updates.accountNumber !== beneficiary.accountNumber) {
    const account = await resolveAccount(userId, updates.accountNumber);
    beneficiary.accountNumber = account.accountNumber;
    beneficiary.name = account.userId.name;
  }
  if (updates.nickname !== undefined) beneficiary.nickname = updates.nickname;
  return beneficiary.save();
};

export const deleteBeneficiary = async (userId, id) => {
  const beneficiary = await Beneficiary.findOneAndDelete({ _id: id, userId });
  if (!beneficiary) throw new ApiError(404, 'Beneficiary not found.');
};
