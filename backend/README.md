n# Backend for Shop Vanguard

This is a minimal Express + MongoDB backend for the Shop Vanguard frontend.

Quick start:

1. Copy `.env.example` to `.env` and fill in `MONGODB_URI` and `PORT`.
2. Install dependencies:

```powershell
cd backend; npm install
```

3. Start the server:

```powershell
npm run start
```

Endpoints:
- GET /api/health — health check
- GET /api/products — list products
- POST /api/products — create a product (JSON body)
 - POST /api/orders — create an order (JSON: { items: [...], total: number })

Notes:
- This project uses Mongoose for MongoDB access.
- If you want hot reload during development, install `nodemon` globally or as a dev dependency and run `npm run dev`.
 
Running MongoDB locally
-----------------------

If you don't have a cloud MongoDB URI, run MongoDB locally and point `MONGODB_URI` to it.

Option A — local installation

1. Install MongoDB Community Server for your OS: https://www.mongodb.com/try/download/community
2. Start the `mongod` service (on Windows this can be the Windows service or run `mongod` from the installation folder).
3. Use a connection string like:

```text
MONGODB_URI=mongodb://localhost:27017/shop-vanguard
```

Option B — Docker (fast, ephemeral)

If you have Docker installed, run a local Mongo container:

```powershell
# run MongoDB in docker and map port 27017
docker run --name shop-vanguard-mongo -p 27017:27017 -d mongo:6.0
```

Then use the same local connection string shown above.

Setting environment variables in PowerShell (temporary for session)
----------------------------------------------------------------

You can export the Mongo URI and API key for the current PowerShell session (won't persist after you close the shell):

```powershell
cd C:\Users\vamsi\Downloads\shop-vanguard-mvp-main\backend
$env:MONGODB_URI = 'mongodb://localhost:27017/shop-vanguard'
$env:API_KEY = 'a-strong-random-api-key'
npm run start
```

Persisting a `.env` file (recommended for local development)
---------------------------------------------------------

1. Copy `.env.example` to `.env`:

```powershell
copy .env.example .env
notepad .env
```

2. Edit `.env` and replace the placeholders. Example:

```text
MONGODB_URI=mongodb://localhost:27017/shop-vanguard
PORT=3001
API_KEY=changeme
```

Security notes for `API_KEY` and `.env`
-------------------------------------

- Treat `.env` as a local-only file. Ensure your repository `.gitignore` contains `.env` so secrets are not committed.
- Use a strong, randomly generated string for `API_KEY` when protecting write operations. For example, in PowerShell you can generate one quickly:

```powershell
# generate a 32-byte base64 string
[System.Convert]::ToBase64String((New-Object System.Security.Cryptography.RNGCryptoServiceProvider).GetBytes(32))
```

- In production, store secrets in a secure secret manager (Azure Key Vault, AWS Secrets Manager, environment variables provided by your hosting provider, etc.) instead of a `.env` file.

Other notes
-----------
- If you get the error "The `uri` parameter to `openUri()` must be a string, got \"undefined\"", it means `MONGODB_URI` is not set in the environment that started the server. Use one of the methods above to provide it before running `npm run start`.

Security advisory
-----------------
If you shared or pasted a plain-text database password (for example `Lakshitha2021`) or a full connection string into chat or other public places, consider it compromised. I scanned the repository and did not find that password or the full connection string committed in the codebase, but you should rotate the password in your MongoDB Atlas console and update your `MONGODB_URI` with the new password.

Steps to rotate credentials in Atlas (high-level):
1. Login to MongoDB Atlas, go to Database Access, create a new database user with a strong password and least-privilege roles.
2. Update your `MONGODB_URI` to use the new username/password.
3. Remove or disable the old user.
4. Avoid posting connection strings or passwords in public chat or commits; use `.env` and secrets managers instead.

Detailed Atlas password rotation (step-by-step)
----------------------------------------------
1. Sign in to MongoDB Atlas and open your project.
2. In the left-hand menu, go to "Database Access".
3. Click "Add New Database User".
	- Choose a username (e.g., `app-user`).
	- Choose "Password" as the authentication method and enter a strong password (use a password manager or the key generator script we added).
	- Assign the minimum required roles (for most apps, "Read and write to any database" or more restrictive specific DB roles).
4. Click "Add User" and wait for the change to apply.
5. Update your `backend/.env` (or your hosting provider's environment variable) with the new `MONGODB_URI`. Use the connection string shown in Atlas and replace `<username>` and `<password>`.
	- Example:

```text
MONGODB_URI=mongodb+srv://app-user:STRONG_PASSWORD@cluster0.odwrdb.mongodb.net/shop-vanguard?retryWrites=true&w=majority
```

6. Restart your backend to pick up the new `.env` or environment variable.
	- In development:

```powershell
cd backend
npm run start
```

7. Verify your application works and that all DB reads/writes behave as expected.
8. After confirming the new user works, go back to "Database Access" and either delete the old user or rotate its password to a new value and disable it.

Important notes
- If your Atlas cluster uses IP access lists, ensure your server's IP or the developer machine's IP is allowed.
- For zero-downtime rotation in production, create the new user, update application instances to use the new credentials, and only remove the old user after all instances have been updated and tested.
- Use a secrets manager (or CI/CD environment secrets) to store production credentials instead of committing `.env` files.

Running behind a proxy / trust proxy setting
-------------------------------------------
If you deploy behind a proxy (nginx, Heroku, Vercel, etc.), the app needs to trust the proxy to correctly detect the original client IP and protocol. Set one of the following environment variables in production:

- `NODE_ENV=production` (the server automatically sets `trust proxy` when in production), or
- `TRUST_PROXY=true` to explicitly enable `app.set('trust proxy', true)`.

Ensure your proxy forwards the `x-forwarded-proto` header (for protocol) and `x-forwarded-for` (for client IP). Example nginx snippet:

```nginx
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header Host $host;
```

Alerting on repeated 426/429 responses
-------------------------------------
The server includes a simple in-process alerting mechanism for repeated 426 (upgrade required) and 429 (rate limited) responses. Configure the following env vars to enable and tune it:

- `ALERT_WEBHOOK` — an HTTPS endpoint to receive POST alerts (JSON payload). Optional.
- `ALERT_WINDOW_MS` — window in milliseconds to count repeated responses (default 60000 = 1 minute).
- `ALERT_THRESHOLD` — number of repeated 426/429 responses in the window that triggers an alert (default 5).

Example (PowerShell):

```powershell
# $env:ALERT_WEBHOOK = 'https://hooks.example.com/alerts'
# $env:ALERT_WINDOW_MS = '60000'
# $env:ALERT_THRESHOLD = '5'
npm run start
```

Notes:
- This is an in-memory counter intended as an early-warning; it's not suitable for multi-instance production setups where a centralized monitoring/alerting system (Datadog, Prometheus+Alertmanager, CloudWatch, etc.) should be used.
- The webhook receiver should verify requests originate from your app (e.g., via a secret header) and rate-limit itself to avoid amplification.