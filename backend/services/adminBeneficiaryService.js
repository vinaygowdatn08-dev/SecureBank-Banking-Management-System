import Account from '../models/Account.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import Beneficiary from '../models/Beneficiary.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const mapBeneficiary = (beneficiary, account) => ({
  id: beneficiary._id.toString(),
  accountNumber: beneficiary.accountNumber,
  name: beneficiary.name,
  nickname: beneficiary.nickname || '',
  bankName: beneficiary.bankName,
  status: account?.status || 'Inactive',
  createdAt: beneficiary.createdAt,
  updatedAt: beneficiary.updatedAt,
  customer: beneficiary.userId ? {
    id: beneficiary.userId._id.toString(),
    customerId: beneficiary.userId.customerId,
    name: beneficiary.userId.name,
    email: beneficiary.userId.email,
    phone: beneficiary.userId.phone
  } : null,
  accountHolder: account?.userId ? {
    name: account.userId.name,
    email: account.userId.email
  } : null
});

const recordView = ({ admin, req, targetId = null, action }) => AdminAuditLog.create({
  adminId: admin._id,
  action,
  targetType: targetId ? 'beneficiary' : 'system',
  targetId: targetId?.toString() || null,
  ipAddress: req.ip || null,
  userAgent: req.get('user-agent')?.slice(0, 512) || null
});

export const listBeneficiaries = async (admin, filters, req) => {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Math.max(Number(filters.limit) || 25, 1), 100);
  const query = {};

  if (filters.status) {
    const activeAccountNumbers = await Account.find({ status: 'Active' }).distinct('accountNumber');
    query.accountNumber = filters.status === 'Active'
      ? { $in: activeAccountNumbers }
      : { $nin: activeAccountNumbers };
  }

  if (filters.search) {
    const search = escapeRegex(filters.search);
    const matchingCustomers = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { customerId: { $regex: search, $options: 'i' } }
      ]
    }).distinct('_id');
    const conditions = [
      { name: { $regex: search, $options: 'i' } },
      { nickname: { $regex: search, $options: 'i' } },
      { accountNumber: { $regex: search, $options: 'i' } }
    ];
    if (matchingCustomers.length) conditions.push({ userId: { $in: matchingCustomers } });
    query.$and = [{ $or: conditions }];
  }

  const [beneficiaries, total] = await Promise.all([
    Beneficiary.find(query).populate('userId', 'customerId name email phone')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Beneficiary.countDocuments(query)
  ]);
  const accountNumbers = beneficiaries.map((beneficiary) => beneficiary.accountNumber);
  const accounts = await Account.find({ accountNumber: { $in: accountNumbers } })
    .populate('userId', 'name email');
  const accountByNumber = new Map(accounts.map((account) => [account.accountNumber, account]));
  await recordView({ admin, req, action: 'BENEFICIARY_DIRECTORY_VIEW' });

  return {
    items: beneficiaries.map((beneficiary) => mapBeneficiary(beneficiary, accountByNumber.get(beneficiary.accountNumber))),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
};

export const getBeneficiary = async (admin, id, req) => {
  const beneficiary = await Beneficiary.findById(id).populate('userId', 'customerId name email phone');
  if (!beneficiary) throw new ApiError(404, 'Beneficiary not found.');
  const account = await Account.findOne({ accountNumber: beneficiary.accountNumber })
    .populate('userId', 'name email');
  await recordView({ admin, req, targetId: id, action: 'BENEFICIARY_VIEW' });
  return mapBeneficiary(beneficiary, account);
};
