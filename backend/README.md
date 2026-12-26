# SecureBank API

This is an educational banking simulation. It does not connect to payment networks or handle real funds. Transaction writes use MongoDB multi-document transactions, so MongoDB Atlas or a local replica set is required; a standalone MongoDB server is not sufficient.

## 1. Requirements and setup

- Node.js 20.19 or later
- A MongoDB Atlas cluster (recommended) or a local replica set

From the repository root, open a terminal:

```powershell
Set-Location .\backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env`:

```dotenv
NODE_ENV=development
PORT=8080
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/securebank?retryWrites=true&w=majority
JWT_SECRET=<at-least-32-random-characters>
JWT_EXPIRES_IN=8h
CORS_ORIGINS=http://localhost:5173
BCRYPT_ROUNDS=12
```

In Atlas, allow your development IP address and use a database user with access only to this database. Do not commit `.env`. For a local replica set, use a URI with a replica-set name, for example `mongodb://127.0.0.1:27017/securebank?replicaSet=rs0`.

Start the API:

```powershell
npm run dev
```

The API listens on `http://localhost:8080`; check `GET /api/health`.

## Administrator console

The admin console is separate from customer sign-in and is available at
`http://localhost:5173/BankingFrontend/admin/login`. There is no public admin
registration. The protected admin APIs are under `/api/admin`; administrator
JWTs use a distinct token type, expire after one hour by default, and are
revoked on logout or password change. Set `ADMIN_JWT_EXPIRES_IN` only if a
different short session lifetime is required.

Create the initial admin from a trusted local PowerShell terminal. Use a
MongoDB replica set or Atlas because the application uses MongoDB transactions.
Do not put the password in source control or a frontend environment file:

```powershell
Set-Location .\backend
$env:ADMIN_NAME = Read-Host "Administrator name"
$env:ADMIN_EMAIL = Read-Host "Administrator email"
$securePassword = Read-Host "Administrator password (12+ characters)" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $env:ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  npm run admin:create
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
  Remove-Variable securePassword, passwordPointer -ErrorAction SilentlyContinue
}
```

The script requires the existing `MONGODB_URI` and `JWT_SECRET` in
`backend/.env`, enforces a 12-character minimum and bcrypt-hashes the password.
It refuses to create another admin once any admin exists. If bootstrap fails,
check the MongoDB connection and run the script again; never enable public
administrator registration.

To reset the password of an existing administrator, use a trusted local
PowerShell terminal. This operation only updates the exact email supplied,
increments the administrator token version (revoking existing sessions), and
records an audit event. It does not create or delete administrators, and it
does not access customer or transaction records:

```powershell
Set-Location .\backend
$env:ADMIN_EMAIL = Read-Host "Existing administrator email"
$securePassword = Read-Host "New password (12+ characters)" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $env:ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  npm run admin:reset-password
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
  Remove-Variable securePassword, passwordPointer -ErrorAction SilentlyContinue
}
```

The script fails without changing data if the email does not match an existing
administrator. Password reset requires the MongoDB replica set/Atlas used by
the application so the password update and audit entry are atomic. Never send
the new password or store it in source control.

Administrator coverage includes customer and account status management,
read-only transaction monitoring and CSV export, beneficiary review, analytics,
reports, settings and audit events. Freezing an account uses the existing
`Frozen` status; no administrative balance-edit operation is provided.

Run the backend's database-independent authorization checks with:

```powershell
npm test
```

### Troubleshooting startup and registration

- `MONGODB_URI is required`: create `backend/.env` from `.env.example` and set a real Atlas or replica-set connection string.
- `MongoDB connection failed`: confirm the URI and database credentials are correct, URL-encode special characters in the password, and allow your current IP in Atlas Network Access.
- The API does not listen until MongoDB connects. Confirm `http://localhost:8080/api/health` returns `200` before submitting registration.
- For a browser `Network Error`, confirm the frontend uses `VITE_API_BASE_URL=http://localhost:8080/api` and `CORS_ORIGINS` includes the exact frontend origin, such as `http://localhost:5173`.
- Keep `backend/.env` local and private; do not paste database credentials into source files or commit them.

## 2. Start the frontend

In a second terminal at the repository root:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

The frontend `.env` uses `VITE_API_BASE_URL=http://localhost:8080/api`. Open `http://localhost:5173/BankingFrontend/login`. The Vite `BASE_URL` is already configured as `/BankingFrontend/`; the API itself runs at the root path `/api`.

Create a user with **Create an account**. Registration creates a zero-balance account and returns a generated customer ID and account number. Sign in with either the customer ID or email. Deposits in this demo only change simulated ledger balances.

## 3. API conventions

- JSON responses are `{ "success": true, ... }`; errors are `{ "success": false, "message": "..." }`.
- Send `Authorization: Bearer <token>` to protected endpoints.
- Financial mutation requests require a unique `Idempotency-Key` header (8–128 characters). Reusing the same key and payload returns the original response; reusing it with a different payload returns `409`.
- Monetary values in API requests/responses are decimal USD amounts with at most two fractional digits. The database stores integer cents.
- Account and transaction requests are scoped to the authenticated user. A transfer receiver must be an active SecureBank account.
- Transaction history is sorted newest first and capped at 250 records per request. `endDate` includes the selected day.

## 4. Endpoints

### Authentication

| Method | Path | Access | Body / behavior |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public, rate-limited | `{ name, email, phone, password, accountType? }`; creates the user and first account |
| POST | `/api/auth/login` | Public, rate-limited | `{ customerId, password }` or `{ email, password }` |
| POST | `/api/auth/logout` | Bearer token | Revokes all current JWTs for that user |
| GET | `/api/auth/me` | Bearer token | Current user and account summary |

### Accounts and profile

| Method | Path | Access | Body / behavior |
| --- | --- | --- | --- |
| POST | `/api/accounts` | Bearer token | `{ accountType: "Savings Account" \| "Current Account" }` |
| GET | `/api/accounts` | Bearer token | All accounts owned by the user |
| GET | `/api/accounts/:id` | Bearer token | Owned account details |
| GET | `/api/accounts/:id/balance` | Bearer token | Owned account balance |
| GET | `/api/accounts/balance?accountNumber=...` | Bearer token | Compatibility balance lookup, ownership checked |
| GET | `/api/users/profile` | Bearer token | Profile and account summary |
| PUT | `/api/users/profile` | Bearer token | `{ name, email, phone }` |
| PUT | `/api/users/change-password` | Bearer token | `{ currentPassword, newPassword }`; other sessions are revoked |

### Transactions

For each `POST` below, include `Idempotency-Key`. Deposits and withdrawals require an owned `accountNumber` or `accountId`. Transfers require the caller's `senderAccount` and an active recipient `beneficiaryAccount`.

| Method | Path | Body / query |
| --- | --- | --- |
| POST | `/api/transactions/deposit` | `{ accountNumber, amount, description? }` |
| POST | `/api/transactions/withdraw` | `{ accountNumber, amount, description? }` |
| POST | `/api/transactions/transfer` | `{ senderAccount, beneficiaryAccount, amount, remarks? }` |
| GET | `/api/transactions` | `accountNumber?`, `type?`, `status?`, `search?`, `startDate?`, `endDate?`, `limit?` |
| GET | `/api/transactions/:id` | Transaction number, e.g. `TXN0123456789AB` |
| GET | `/api/transactions/export.csv` | Same filters as history; returns CSV |

Types: `DEPOSIT`, `WITHDRAWAL`, `TRANSFER`. Status: `SUCCESS`. Transfers debit and credit accounts, and write both history entries in one MongoDB transaction.

### Beneficiaries

| Method | Path | Access | Body / behavior |
| --- | --- | --- | --- |
| POST | `/api/beneficiaries` | Bearer token | `{ accountNumber, nickname? }`; checks that an active, non-owned account exists |
| GET | `/api/beneficiaries` | Bearer token | Current user's saved beneficiaries |
| PUT | `/api/beneficiaries/:id` | Bearer token | `{ nickname? }` and/or a validated replacement `accountNumber` |
| DELETE | `/api/beneficiaries/:id` | Bearer token | Deletes an owned beneficiary |

## 5. Postman checks

Import `postman/SecureBank.postman_collection.json` and set collection variables:

- `baseUrl`: `http://localhost:8080/api`
- `email`: a unique email for registration
- `password`: a password of at least 8 characters
- `beneficiaryAccount`: account number of a separately registered user

Run **Register** once, then **Login**. The login request saves the bearer token and account details as collection variables. Run the accounts request, deposit, withdrawal, history and CSV requests. For transfer validation, create a second user in a separate Postman environment or register it manually and set `beneficiaryAccount` to that user's account number. The collection creates a fresh idempotency key for each financial request; to test replay protection, resend a request with the same key and same body, then reuse it with a changed amount and confirm it returns `409`.

Also verify an invalid password returns `401`, a protected request without a token returns `401`, a withdrawal above balance returns `400`, and a transfer to an unknown account is rejected without changing either balance.

## 6. Data and safety notes

`User.passwordHash` uses bcrypt and is excluded from normal queries. Accounts and transaction records reference their owners. Transaction amounts and balances are integer cents. MongoDB transactions guarantee a transfer either commits both ledger entries and balance updates or commits none. `IdempotencyRecord` holds request hashes and replay responses for 24 hours and has a TTL index.

This is educational software, not a production banking platform. It has no KYC, regulatory controls, external payment rails, production key management, or real-money settlement. Use test-only data and restrict the database/network credentials.
