# Separate creator and staff deployments

Both Vercel projects use the same source folder: `beeoak-web`. The build target
decides which login and routes are included. This keeps fixes shared without
maintaining two copies of the React app.

## Creator Vercel project

- Root Directory: `beeoak-web`
- Framework Preset: Vite
- Build Command: `npm run build:creator`
- Output Directory: `dist-creator`
- Install Command: `npm install`

Environment variables:

```text
VITE_API_BASE=https://YOUR-API-DOMAIN
VITE_WRITE_MODE=live
VITE_STAFF_PORTAL_URL=https://YOUR-STAFF-PROJECT.vercel.app
```

## Staff Vercel project

- Root Directory: `beeoak-web`
- Framework Preset: Vite
- Build Command: `npm run build:staff`
- Output Directory: `dist-staff`
- Install Command: `npm install`

Environment variables:

```text
VITE_API_BASE=https://YOUR-API-DOMAIN
VITE_WRITE_MODE=live
VITE_CREATOR_PORTAL_URL=https://YOUR-CREATOR-PROJECT.vercel.app
```

Add the variables to Production, Preview, and Development if all three should
behave alike. After both projects have their final domains, update the two
cross-portal URL variables and redeploy.

The included `vercel.json` sends deep links such as `/creator/events` and
`/staff/m/123` to the React app instead of returning a Vercel 404.
