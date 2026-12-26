import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import User from '../models/User.js';
import Account from '../models/Account.js';
import Transaction from '../models/Transaction.js';
import ApiError from '../utils/ApiError.js';

const toAdminDto = (admin) => ({
  id: admin._id.toString(),
  name: admin.name,
  email: admin.email,
  role: admin.role,
  createdAt: admin.createdAt
});

const createAdminToken = (admin) => jwt.sign(
  { tokenType: 'admin', role: admin.role, tokenVersion: admin.tokenVersion },
  process.env.JWT_SECRET,
  { subject: admin._id.toString(), expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '1h' }
);

const recordAudit = ({ adminId = null, action, targetType = 'system', targetId = null, req, metadata = {} }) =>
  AdminAuditLog.create({
    adminId,
    action,
    targetType,
    targetId: targetId?.toString() || null,
    ipAddress: req?.ip || null,
    userAgent: req?.get('user-agent')?.slice(0, 512) || null,
    metadata
  });

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getPagination = (filters) => ({
  page: Math.max(Number(filters.page) || 1, 1),
  limit: Math.min(Math.max(Number(filters.limit) || 25, 1), 100)
});

const makePage = (items, total, page, limit) => ({
  items,
  pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
});

const mapUser = (user) => ({
  id: user._id.toString(),
  customerId: user.customerId,
  name: user.name,
  email: user.email,
  phone: user.phone,
  status: user.status || 'Active',
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

const mapAccount = (account) => ({
  id: account._id.toString(),
  accountNumber: account.accountNumber,
  accountType: account.accountType,
  balance: account.balanceCents / 100,
  currency: account.currency,
  status: account.status,
  createdAt: account.createdAt,
  customer: account.userId ? mapUser(account.userId) : null
});

const mapTransaction = (transaction) => ({
  id: transaction.transactionNumber,
  transactionNumber: transaction.transactionNumber,
  type: transaction.type,
  direction: transaction.direction,
  amount: transaction.amountCents / 100,
  description: transaction.description,
  status: transaction.status,
  date: transaction.createdAt,
  accountNumber: transaction.accountNumber,
  counterpartyAccountNumber: transaction.counterpartyAccountNumber,
  counterpartyName: transaction.counterpartyName,
  customer: transaction.userId ? mapUser(transaction.userId) : null,
  accountType: transaction.accountId?.accountType || null
});

const dateQuery = (filters) => {
  const createdAt = {};
  if (filters.startDate) createdAt.$gte = new Date(`${filters.startDate}T00:00:00.000Z`);
  if (filters.endDate) {
    const end = new Date(`${filters.endDate}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    createdAt.$lt = end;
  }
  return Object.keys(createdAt).length ? { createdAt } : {};
};

const buildTransactionQuery = async (filters) => {
  const query = { ...dateQuery(filters) };
  if (filters.type) query.type = filters.type;
  if (filters.status) query.status = filters.status;
  if (filters.search) {
    const search = escapeRegex(filters.search);
    const matchingUsers = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { customerId: { $regex: search, $options: 'i' } }
      ]
    }).distinct('_id');
    const searchConditions = [
      { transactionNumber: { $regex: search, $options: 'i' } },
      { accountNumber: { $regex: search, $options: 'i' } },
      { counterpartyAccountNumber: { $regex: search, $options: 'i' } }
    ];
    if (matchingUsers.length) searchConditions.push({ userId: { $in: matchingUsers } });
    query.$or = searchConditions;
  }
  return query;
};

export const loginAdmin = async (email, password, req) => {
  const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash +tokenVersion');
  if (!admin || admin.status !== 'Active' || !(await admin.comparePassword(password))) {
    await recordAudit({ action: 'ADMIN_LOGIN_FAILED', targetType: 'admin', req });
    throw new ApiError(401, 'Invalid administrator email or password.');
  }

  await recordAudit({ adminId: admin._id, action: 'ADMIN_LOGIN', targetType: 'admin', targetId: admin._id, req });
  return { admin: toAdminDto(admin), token: createAdminToken(admin) };
};

export const logoutAdmin = async (admin, req) => {
  await Admin.updateOne({ _id: admin._id }, { $inc: { tokenVersion: 1 } });
  await recordAudit({ adminId: admin._id, action: 'ADMIN_LOGOUT', targetType: 'admin', targetId: admin._id, req });
};

export const getDashboard = async (admin, req) => {
  const activeUsers = { $or: [{ status: 'Active' }, { status: { $exists: false } }] };
  const volumeMatch = {
    status: 'SUCCESS',
    $or: [{ type: { $ne: 'TRANSFER' } }, { direction: { $ne: 'INCOMING' } }]
  };
  const [
    totalUsers,
    activeUserCount,
    blockedUsers,
    totalAccounts,
    totalTransactions,
    successfulTransactions,
    failedTransactions,
    volumeResult,
    recentUsers,
    recentTransactions
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments(activeUsers),
    User.countDocuments({ status: 'Blocked' }),
    Account.countDocuments(),
    Transaction.countDocuments(),
    Transaction.countDocuments({ status: 'SUCCESS' }),
    Transaction.countDocuments({ status: { $ne: 'SUCCESS' } }),
    Transaction.aggregate([
      { $match: volumeMatch },
      { $group: { _id: null, totalCents: { $sum: '$amountCents' } } }
    ]),
    User.find().select('customerId name email status createdAt').sort({ createdAt: -1 }).limit(6),
    Transaction.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('userId', 'customerId name email phone status')
      .populate('accountId', 'accountType')
  ]);
  await recordAudit({ adminId: admin._id, action: 'DASHBOARD_VIEW', req });

  return {
    statistics: {
      totalUsers,
      activeUsers: activeUserCount,
      blockedUsers,
      totalAccounts,
      totalTransactions,
      successfulTransactions,
      failedTransactions,
      transactionVolume: (volumeResult[0]?.totalCents || 0) / 100
    },
    recentUsers: recentUsers.map(mapUser),
    recentTransactions: recentTransactions.map(mapTransaction)
  };
};

export const listUsers = async (filters, admin, req) => {
  const { page, limit } = getPagination(filters);
  const query = {};
  if (filters.status === 'Active') {
    query.$or = [{ status: 'Active' }, { status: { $exists: false } }];
  } else if (filters.status) {
    query.status = filters.status;
  }
  if (filters.search) {
    const search = escapeRegex(filters.search);
    const searchOr = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
      { customerId: { $regex: search, $options: 'i' } }
    ];
    query.$and = [...(query.$or ? [{ $or: query.$or }] : []), { $or: searchOr }];
    delete query.$or;
  }
  const direction = filters.sortOrder === 'asc' ? 1 : -1;
  const sortBy = ['name', 'email', 'createdAt'].includes(filters.sortBy) ? filters.sortBy : 'createdAt';
  const [users, total] = await Promise.all([
    User.find(query).select('customerId name email phone status createdAt updatedAt')
      .sort({ [sortBy]: direction }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(query)
  ]);
  if (admin) await recordAudit({ adminId: admin._id, action: 'CUSTOMER_DIRECTORY_VIEW', req });
  return makePage(users.map(mapUser), total, page, limit);
};

export const getUser = async (admin, id, req) => {
  const user = await User.findById(id).select('customerId name email phone status createdAt updatedAt');
  if (!user) throw new ApiError(404, 'Customer not found.');
  const [accounts, transactions] = await Promise.all([
    Account.find({ userId: user._id }).sort({ createdAt: -1 }),
    Transaction.find({ userId: user._id }).sort({ createdAt: -1 }).limit(25)
      .populate('userId', 'customerId name email phone status')
      .populate('accountId', 'accountType')
  ]);
  await recordAudit({ adminId: admin._id, action: 'CUSTOMER_PROFILE_VIEW', targetType: 'user', targetId: id, req });
  return {
    user: mapUser(user),
    accounts: accounts.map((account) => mapAccount({ ...account.toObject(), userId: user })),
    transactions: transactions.map(mapTransaction)
  };
};

export const updateUserStatus = async (admin, id, status, req) => {
  const user = await User.findById(id).select('status customerId name email phone createdAt updatedAt');
  if (!user) throw new ApiError(404, 'Customer not found.');
  const previousStatus = user.status || 'Active';
  if (previousStatus !== status) {
    user.status = status;
    await user.save();
    await recordAudit({
      adminId: admin._id, action: 'CUSTOMER_STATUS_UPDATE', targetType: 'user', targetId: id, req,
      metadata: { previousStatus, status }
    });
  }
  return mapUser(user);
};

export const listAccounts = async (filters, admin, req) => {
  const { page, limit } = getPagination(filters);
  const query = {};
  if (filters.status) query.status = filters.status;
  if (filters.accountType) query.accountType = filters.accountType;
  if (filters.search) {
    const search = escapeRegex(filters.search);
    const users = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { customerId: { $regex: search, $options: 'i' } }
      ]
    }).distinct('_id');
    const conditions = [{ accountNumber: { $regex: search, $options: 'i' } }];
    if (users.length) conditions.push({ userId: { $in: users } });
    query.$or = conditions;
  }
  const direction = filters.sortOrder === 'asc' ? 1 : -1;
  const sortBy = ['accountNumber', 'balanceCents', 'createdAt'].includes(filters.sortBy)
    ? filters.sortBy : 'createdAt';
  const [accounts, total] = await Promise.all([
    Account.find(query).populate('userId', 'customerId name email phone status')
      .sort({ [sortBy]: direction }).skip((page - 1) * limit).limit(limit),
    Account.countDocuments(query)
  ]);
  if (admin) await recordAudit({ adminId: admin._id, action: 'ACCOUNT_DIRECTORY_VIEW', req });
  return makePage(accounts.map(mapAccount), total, page, limit);
};

export const getAccount = async (admin, id, req) => {
  const account = await Account.findById(id).populate('userId', 'customerId name email phone status');
  if (!account) throw new ApiError(404, 'Bank account not found.');
  const transactions = await Transaction.find({ accountId: account._id })
    .sort({ createdAt: -1 }).limit(25)
    .populate('userId', 'customerId name email phone status')
    .populate('accountId', 'accountType');
  await recordAudit({ adminId: admin._id, action: 'BANK_ACCOUNT_VIEW', targetType: 'account', targetId: id, req });
  return { account: mapAccount(account), transactions: transactions.map(mapTransaction) };
};

export const updateAccountStatus = async (admin, id, status, req) => {
  const account = await Account.findById(id);
  if (!account) throw new ApiError(404, 'Bank account not found.');
  const previousStatus = account.status;
  if (previousStatus !== status) {
    account.status = status;
    await account.save();
    await recordAudit({
      adminId: admin._id, action: 'BANK_ACCOUNT_STATUS_UPDATE', targetType: 'account', targetId: id, req,
      metadata: { previousStatus, status }
    });
  }
  return mapAccount(account);
};

export const listTransactions = async (filters, admin, req) => {
  const { page, limit } = getPagination(filters);
  const query = await buildTransactionQuery(filters);
  const direction = filters.sortOrder === 'asc' ? 1 : -1;
  const sortBy = ['amountCents', 'transactionNumber', 'createdAt'].includes(filters.sortBy)
    ? filters.sortBy : 'createdAt';
  const [transactions, total] = await Promise.all([
    Transaction.find(query).populate('userId', 'customerId name email phone status')
      .populate('accountId', 'accountType')
      .sort({ [sortBy]: direction }).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(query)
  ]);
  if (admin) await recordAudit({ adminId: admin._id, action: 'TRANSACTION_MONITOR_VIEW', req });
  return makePage(transactions.map(mapTransaction), total, page, limit);
};

export const getTransaction = async (admin, transactionNumber, req) => {
  const transaction = await Transaction.findOne({ transactionNumber })
    .populate('userId', 'customerId name email phone status')
    .populate('accountId', 'accountType');
  if (!transaction) throw new ApiError(404, 'Transaction not found.');
  await recordAudit({
    adminId: admin._id, action: 'TRANSACTION_VIEW', targetType: 'transaction',
    targetId: transaction.transactionNumber, req
  });
  return mapTransaction(transaction);
};

const periodConfig = (period) => {
  const now = new Date();
  if (period === 'weekly') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 83));
    return { start, format: '%G-W%V' };
  }
  if (period === 'monthly') {
    return {
      start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1)),
      format: '%Y-%m'
    };
  }
  return {
    start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29)),
    format: '%Y-%m-%d'
  };
};

export const getAnalytics = async (admin, period = 'daily', req) => {
  const { start, format } = periodConfig(period);
  const [transactionTrends, registrationTrends, transactionTypes] = await Promise.all([
    Transaction.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format, date: '$createdAt', timezone: 'UTC' } },
          count: { $sum: 1 },
          successful: { $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $ne: ['$status', 'SUCCESS'] }, 1, 0] } },
          volumeCents: {
            $sum: {
              $cond: [{
                $and: [
                  { $eq: ['$status', 'SUCCESS'] },
                  { $or: [{ $ne: ['$type', 'TRANSFER'] }, { $ne: ['$direction', 'INCOMING'] }] }
                ]
              }, '$amountCents', 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    User.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: { $dateToString: { format, date: '$createdAt', timezone: 'UTC' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    Transaction.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ])
  ]);
  await recordAudit({ adminId: admin._id, action: 'ANALYTICS_VIEW', req, metadata: { period } });
  return {
    period,
    transactions: transactionTrends.map((row) => ({
      period: row._id,
      count: row.count,
      successful: row.successful,
      failed: row.failed,
      volume: row.volumeCents / 100
    })),
    registrations: registrationTrends.map((row) => ({ period: row._id, count: row.count })),
    transactionTypes: transactionTypes.map((row) => ({ type: row._id, count: row.count }))
  };
};

export const getReport = async (admin, req) => {
  const query = await buildTransactionQuery(req.query);
  await recordAudit({ adminId: admin._id, action: 'TRANSACTION_REPORT_EXPORT', req });
  return Transaction.find(query).sort({ createdAt: -1 })
    .populate('userId', 'customerId name email')
    .cursor();
};

export const toCsvRow = (transaction) => {
  const quote = (value) => {
    const text = String(value ?? '');
    const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safeText.replaceAll('"', '""')}"`;
  };
  const owner = transaction.userId;
  return [
    transaction.transactionNumber,
    transaction.type,
    transaction.direction,
    (transaction.amountCents / 100).toFixed(2),
    transaction.description,
    transaction.accountNumber,
    transaction.counterpartyAccountNumber,
    owner?.name,
    owner?.email,
    transaction.status,
    transaction.createdAt?.toISOString()
  ].map(quote).join(',');
};

export const listAuditLogs = async (filters, admin, req) => {
  const { page, limit } = getPagination(filters);
  const query = {};
  if (filters.action) query.action = { $regex: escapeRegex(filters.action), $options: 'i' };
  const [logs, total] = await Promise.all([
    AdminAuditLog.find(query).populate('adminId', 'name email')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    AdminAuditLog.countDocuments(query)
  ]);
  if (admin) await recordAudit({ adminId: admin._id, action: 'AUDIT_LOG_VIEW', req });
  return makePage(logs.map((log) => ({
    id: log._id.toString(),
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    metadata: log.metadata,
    createdAt: log.createdAt,
    admin: log.adminId ? { name: log.adminId.name, email: log.adminId.email } : null
  })), total, page, limit);
};

export const getProfile = (admin) => toAdminDto(admin);

export const updateProfile = async (admin, updates, req) => {
  admin.name = updates.name;
  admin.email = updates.email;
  await admin.save();
  await recordAudit({ adminId: admin._id, action: 'ADMIN_PROFILE_UPDATE', targetType: 'admin', targetId: admin._id, req });
  return toAdminDto(admin);
};

export const changePassword = async (admin, currentPassword, newPassword, req) => {
  const account = await Admin.findById(admin._id).select('+passwordHash +tokenVersion');
  if (!account || !(await account.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }
  account.passwordHash = newPassword;
  account.tokenVersion += 1;
  await account.save();
  await recordAudit({ adminId: account._id, action: 'ADMIN_PASSWORD_CHANGE', targetType: 'admin', targetId: account._id, req });
  return { admin: toAdminDto(account), token: createAdminToken(account) };
};

export const getSessions = (admin, session) => ({
  sessions: session.issuedAt && session.expiresAt ? [{
    current: true,
    createdAt: new Date(session.issuedAt * 1000),
    expiresAt: new Date(session.expiresAt * 1000),
    revokedAt: null
  }] : [],
  revocationPolicy: 'Signing out or changing the password revokes all administrator sessions.'
});

export const createFirstAdmin = async ({ name, email, password }) => {
  if (await Admin.exists()) throw new ApiError(409, 'An administrator already exists; bootstrap is disabled.');
  const passwordHash = password;
  const admin = await Admin.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'admin',
    status: 'Active'
  });
  return toAdminDto(admin);
};

