import { randomInt } from 'node:crypto';
import Account from '../models/Account.js';

export const createUniqueAccountNumber = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const accountNumber = String(randomInt(100000000000, 999999999999));
    const exists = await Account.exists({ accountNumber });
    if (!exists) return accountNumber;
  }

  throw new Error('Unable to allocate a unique account number.');
};
