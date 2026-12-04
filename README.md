# DriveFlow

DriveFlow is a React placement-management frontend backed by an Express API and MongoDB.

## Requirements

- Node.js 20 or later
- A MongoDB Atlas cluster and database user (or a compatible MongoDB connection string)

## Configure MongoDB and secrets

From the project root, copy `backend/.env.example` to `backend/.env` and set:

- `MONGODB_URI`: the Atlas connection string for the `driveflow` database. URL-encode special characters in the database username/password.
- `JWT_SECRET`: a private, randomly generated secret. For example, in PowerShell:

  ```powershell
  $bytes = New-Object byte[] 48
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  [Convert]::ToBase64String($bytes)
  ```

- `OFFICER_REGISTRATION_CODE`: a private invite code required to register additional placement officers.
- `CLIENT_URL`: `http://localhost:5173` for the Vite development server.

In MongoDB Atlas, create a database user and allow the development machine's IP in Network Access. Keep `.env` private; only `.env.example` belongs in source control.

## Install and seed

Run these commands from the project root:

```powershell
npm install
Set-Location .\backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm install
npm run seed
```

The seed command is safe to rerun and creates:

- Student login: `ananya@mite.edu` / `StudentDemo123!` (the same password is used for all seeded students)
- Placement officer login: `meera@mite.edu` / `OfficerDemo123!`

## Start the application

Start the API in one terminal:

```powershell
Set-Location .\backend
npm run dev
```

Start the React frontend in a second terminal opened at the project root:

```powershell
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

## API and verification

The API uses bearer JWTs, returns JSON in `{ "success": true, "data": ... }` format, and reports errors as `{ "success": false, "message": ... }`. Officer registration requires the configured invite code. Student and officer access is enforced by middleware.

Run the integration suite from the backend directory:

```powershell
npm test
```

The tests use an ephemeral MongoDB instance and exercise authentication/roles, student profile updates, eligibility and duplicate-application checks, drive impact previews, application results and notifications, interview conflict previews/rescheduling, and persistence across a database reconnect. To check the configured Atlas connection directly, start the API with `backend/.env` populated and call `http://localhost:5000/api/health`. A healthy response includes `"database":"driveflow"`.
