# SecureBank Project Summary

SecureBank is an educational banking simulation with a React/Vite frontend and an Express/Mongoose backend. It does not handle real funds.

## Features

- User registration and login with bcrypt-hashed passwords and expiring JWTs
- Protected frontend routes and API routes; logout/password changes revoke prior JWTs
- User profiles, multiple accounts, and generated unique account numbers
- Deposits, withdrawals, and atomic transfers with integer-cent balances
- Idempotency keys for financial write requests
- Owned transaction history with search, type/status/date filters, newest-first sorting, and CSV export
- Beneficiary creation, listing, editing, and deletion with account validation

## Architecture

- `src/`: existing React UI, contexts, and centralized Axios services
- `backend/config/`: database connection
- `backend/controllers/`: HTTP request handlers
- `backend/models/`: User, Account, Transaction, Beneficiary, and idempotency schemas
- `backend/routes/`: REST API routes
- `backend/services/`: auth, account, transaction, user, and beneficiary logic
- `backend/middleware/`: authentication, validation, and error handling
- `postman/`: importable API collection

The frontend appearance and existing banking pages are retained. Registration and beneficiary management were added to connect the newly implemented endpoints.

## Start locally

Configure `backend/.env` from `backend/.env.example` with an Atlas/local replica-set `MONGODB_URI` and a 32+ character `JWT_SECRET`; then run `npm install` and `npm run dev` from `backend/`. In another terminal at the repository root, set `VITE_API_BASE_URL=http://localhost:8080/api`, run `npm install` and `npm run dev`, and open `http://localhost:5173/BankingFrontend/login`.

MongoDB replica-set transaction support is required. Do not commit environment secrets. See [backend/README.md](./backend/README.md) for full instructions and API/Postman documentation.
