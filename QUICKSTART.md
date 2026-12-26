# SecureBank Quick Start

SecureBank is an educational banking simulation. It requires MongoDB Atlas or a local MongoDB replica set because financial operations use multi-document transactions. It does not handle actual funds.

## Start the backend

1. Use Node.js 20 or later.
2. In PowerShell:

   ```powershell
   Set-Location .\backend
   npm install
   Copy-Item .env.example .env
   ```

3. Edit `backend/.env` and set `MONGODB_URI` to your Atlas/local replica-set URI and `JWT_SECRET` to a random value of at least 32 characters. Keep `.env` private.
4. Start the API:

   ```powershell
   npm run dev
   ```

5. Verify `http://localhost:8080/api/health` returns `{"success":true,"status":"ok"}`.

## Start the frontend

Open a second terminal at the repository root:

```powershell
npm install
npm run dev
```

The root `.env` should contain:

```dotenv
VITE_API_BASE_URL=http://localhost:8080/api
```

Visit **http://localhost:5173/BankingFrontend/login**, choose **Create an account**, then sign in with the generated Customer ID or your email. Each new account starts at $0; deposits only update the educational ledger.

## Try the features

- View account details and current balance on Dashboard / My Account.
- Make a deposit, withdrawal, or transfer. Transfer to an account created by a second user.
- Add/edit/remove saved beneficiaries and select one on the transfer form.
- Search/filter transaction history or export the matching results as CSV.
- Update profile details or change password.

## API and Postman

Import [postman/SecureBank.postman_collection.json](./postman/SecureBank.postman_collection.json). Full environment variables, endpoint details, idempotency behavior, and test scenarios are in [backend/README.md](./backend/README.md).
