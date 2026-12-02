# Temporary campaign

This application uses separate entry points and does not mount the production API routes. Use only the dedicated campaign database and a unique secret. No production data is needed.

In `backend/.env`, add `TEMP_MONGODB_URI` pointing to the separate campaign database and `TEMP_JWT_SECRET` with a long random secret distinct from production. Optionally set `TEMP_PORT` (default `8001`) and `TEMP_FRONTEND_ORIGIN` (default `http://localhost:5173`). Do not commit this file. In production set `NODE_ENV=production`, use HTTPS, and set `TEMP_FRONTEND_ORIGIN` to the exact frontend origin. The session cookie uses SameSite=Lax; deploy frontend and API on the same site.

Start the backend from PowerShell:

```powershell
cd D:\Microplans\backend
node temp-server.js
```

In a second terminal:

```powershell
cd D:\Microplans\frontend
npx vite --config vite.temp.config.js
```

Open `http://localhost:5173/temp.html`. For a production frontend build, set `VITE_TEMP_API_BASE_URL` to the temporary HTTPS API URL ending in `/api/temp`, then run `npx vite build --config vite.temp.config.js` and serve only `dist-temp`.

Temporary MongoDB collections store users, sheets, sheet counters, and exported snapshots. Indexes are created on startup. Verify backups, access restrictions, retention, and eventual removal of campaign data with the deployment owner. CNIC identifies a user but does not verify identity. Only use this application where that risk is accepted.

Sheets show Draft or Finalized status. Finalizing saves the current form; saving later edits as a draft returns the sheet to Draft. Export does not change its status. Existing Verified sheets appear as Finalized; other earlier statuses appear as Draft. Deleting a sheet hides it from its owner and prevents access through the temporary API; the database record and exported snapshots are retained for recovery. An internal revision remains to prevent conflicting edits and is not shown to users.
