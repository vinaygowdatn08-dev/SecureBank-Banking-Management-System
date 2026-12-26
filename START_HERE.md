# Start SecureBank

SecureBank now includes a MongoDB-backed Express API. The old hard-coded demo logins have been removed.

## 1. Configure and start MongoDB API

```powershell
Set-Location .\backend
npm install
Copy-Item .env.example .env
```

Set `MONGODB_URI` (Atlas or a local replica set) and a 32+ character `JWT_SECRET` in `backend/.env`, then run:

```powershell
npm run dev
```

## 2. Start the React frontend

In another terminal at the repository root, set `VITE_API_BASE_URL=http://localhost:8080/api` in `.env`, then run:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173/BankingFrontend/login` and select **Create an account**. Create a second user to test a transfer.

This is a simulation only; no real funds or payment gateway are involved. MongoDB must support replica-set transactions. Read [backend/README.md](./backend/README.md) for setup, API reference, security notes, and Postman tests.
