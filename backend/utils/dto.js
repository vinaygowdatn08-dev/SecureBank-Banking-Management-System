export const toAccountDto = (account) => ({
  id: account._id.toString(),
  accountNumber: account.accountNumber,
  accountType: account.accountType,
  balance: account.balanceCents / 100,
  availableBalance: account.balanceCents / 100,
  status: account.status,
  currency: account.currency,
  createdAt: account.createdAt
});

export const toTransactionDto = (transaction) => ({
  id: transaction.transactionNumber,
  transactionNumber: transaction.transactionNumber,
  accountNumber: transaction.accountNumber,
  type: transaction.type,
  direction: transaction.direction,
  amount: transaction.amountCents / 100,
  description: transaction.description,
  date: transaction.createdAt,
  status: transaction.status,
  openingBalance: transaction.openingBalanceCents / 100,
  closingBalance: transaction.closingBalanceCents / 100,
  beneficiaryAccount: transaction.counterpartyAccountNumber || undefined,
  beneficiaryName: transaction.counterpartyName || undefined,
  reference: transaction.reference?.toString()
});

export const toUserDto = (user, accounts = []) => {
  const primary = accounts.find((account) =>
    account._id.toString() === user.primaryAccount?.toString()
  ) || accounts[0];

  return {
    id: user._id.toString(),
    customerId: user.customerId,
    name: user.name,
    email: user.email,
    phone: user.phone,
    primaryAccountId: primary?._id.toString() || null,
    accountNumber: primary?.accountNumber || null,
    accountType: primary?.accountType || null,
    balance: primary ? primary.balanceCents / 100 : 0,
    status: primary?.status || 'Active',
    accounts: accounts.map(toAccountDto)
  };
};
