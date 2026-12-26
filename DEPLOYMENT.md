# SecureBank Deployment Notes

SecureBank is an educational simulation, not a payment platform. Deploy the frontend and API separately. The backend requires MongoDB Atlas or another MongoDB replica set for atomic financial transactions.

## Backend

1. Deploy the `backend/` Node.js application to a Node.js 20+ host.
2. Configure `NODE_ENV=production`, `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`, and `CORS_ORIGINS` as host-managed environment variables. Do not commit `.env` or expose `MONGODB_URI`/`JWT_SECRET`.
3. Use an Atlas database user limited to the application database and restrict network access to the backend host.
4. Set `CORS_ORIGINS` to the exact frontend origin(s), comma-separated. Do not use `*` for a credentialed/private deployment.
5. Use HTTPS and validate `GET /api/health` after deployment.

## Frontend

Build from the repository root:

```powershell
npm install
$env:VITE_API_BASE_URL = "https://your-api-host.example/api"
npm run build
```

Vite writes the static output to `docs/` as configured in `vite.config.js`. `VITE_API_BASE_URL` is embedded at build time; set it to the deployed HTTPS API URL. Configure the static host to serve `index.html` for the `/BankingFrontend/*` SPA routes.

The API URL is public frontend configuration. Never place a MongoDB URI, JWT signing secret, or other private credential in a `VITE_*` variable.

## Local two-process setup

- Backend terminal: `cd backend`, copy `.env.example` to `.env`, configure Atlas/local replica-set URI and JWT secret, then `npm install` and `npm run dev`.
- Frontend terminal: root `.env` with `VITE_API_BASE_URL=http://localhost:8080/api`, then `npm install` and `npm run dev`.
- Open `http://localhost:5173/BankingFrontend/login` and register a test user.

See [backend/README.md](./backend/README.md) for the API reference, Postman collection, input formats, and local test instructions.
