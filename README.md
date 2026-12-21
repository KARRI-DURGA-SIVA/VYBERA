# BEE-OAK Events & Tickets

BEE-OAK is a production event-discovery, ticket-booking and opportunity-staff platform. This repository contains the React website, Node/Express API, creator and staff tools, PayU payments, QR tickets, and Android wrapper.

## Live services

| Service | URL |
| --- | --- |
| Customer website | <https://www.bee-oak.com> |
| Production API | <https://bee-oak-com-api.vercel.app> |
| API health | <https://bee-oak-com-api.vercel.app/health> |
| PayU readiness | <https://bee-oak-com-api.vercel.app/payments/payu/readiness> |

## Architecture

```mermaid
flowchart LR
    Customer[Customer browser] --> Web[React + Vite website<br/>www.bee-oak.com]
    Android[Android Cordova app] --> WebCode[Bundled React web app]
    Creator[Creator portal] --> Web
    Staff[Opportunity staff] --> Web
    Web --> API[Express API<br/>bee-oak-com-api.vercel.app]
    WebCode --> API
    API --> DB[(Neon PostgreSQL)]
    API --> R2[Cloudflare R2<br/>media and documents]
    API --> PayU[PayU production gateway]
    API --> OTP[OTP provider]
    API --> Mail[SMTP email]
    Web --> Firebase[Firebase / Google sign-in]
    PayU -->|signed callback| API
    API -->|verified booking + QR ticket| Web
```

## User and payment flow

```mermaid
sequenceDiagram
    actor U as Customer
    participant W as BEE-OAK Web/App
    participant A as Express API
    participant D as PostgreSQL
    participant P as PayU
    U->>W: Sign in and select an event
    W->>A: Create a booking hold
    A->>D: Validate inventory and store amount
    D-->>A: Pending booking
    A-->>W: Booking ID and server-calculated total
    W->>A: Start payment
    A->>A: Generate server-side SHA-512 hash
    A-->>W: Signed PayU request
    W->>P: Open PayU checkout
    P-->>A: Signed payment callback
    A->>P: Verify transaction status
    A->>D: Confirm booking and consume inventory
    A-->>W: Issue QR ticket
```

Payment amounts come from the database. The PayU salt is backend-only and must never be included in frontend variables or mobile builds.

## Repository layout

| Path | Purpose |
| --- | --- |
| `server.js` | Express API, authentication, bookings, PayU callbacks and administration |
| `opportunity.js` | Staff hierarchy, booking holds, subscriptions and v2 payment APIs |
| `api/index.js` | Vercel serverless entry point for the Express API |
| `web/` | Current React/Vite customer, creator, staff and admin website |
| `android-app/` | Current Play Store Cordova wrapper built from `web/` |
| `beeoak-web/` | Secondary web workspace retained for compatibility and testing |
| `vybera-cordova/` | Legacy Cordova workspace |
| `assets/` | Legacy frontend assets |
| `vercel.json` | Backend Vercel routing configuration |
| `web/vercel.json` | Frontend Vercel build and SPA routing configuration |
| `.env.example` | Safe environment-variable template |

Dependencies, builds, APK/AAB files, uploads, signing keys and `.env` files are intentionally excluded from Git.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL
- JDK 21 and Android SDK only for Android builds

## Clone and run locally

```bash
git clone https://github.com/KARRI-DURGA-SIVA/VYBERA.git
cd VYBERA
npm ci
cp .env.example .env
```

Add local credentials to `.env`, then start the API:

```bash
npm start
```

The API runs at <http://localhost:3003>. Check <http://localhost:3003/health>.

In a second terminal, start the website:

```bash
cd web
npm ci
VITE_API_BASE=http://localhost:3003 VITE_WRITE_MODE=live npm run dev
```

## Environment variables

Copy `.env.example` and provide these backend values locally or in the backend Vercel project:

```text
DATABASE_URL
JWT_SECRET
PAYU_KEY
PAYU_SALT
PAYU_ENV
PAYU_CALLBACK_BASE
R2_ACCOUNT_ID
R2_ENDPOINT
R2_ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY
R2_BUCKET
TWILIO_ACCOUNT_SID
TWILIO_AUTH_TOKEN
TWILIO_VERIFY_SERVICE_SID
SMTP_USER
SMTP_PASS
```

Use `PAYU_ENV=production` only with a matching production key and salt. Store these values as backend secrets.

Public frontend configuration:

```text
VITE_API_BASE=https://bee-oak-com-api.vercel.app
VITE_PUBLIC_URL=https://www.bee-oak.com
VITE_WRITE_MODE=live
```

Only non-sensitive values may use `VITE_`, because Vite embeds them in browser code.

## Vercel deployment

The GitHub repository is connected to two Vercel projects.

### Backend

- Root directory: repository root (`./`)
- Framework: Other
- Install command: `npm ci`
- Domain: `bee-oak-com-api.vercel.app`
- Database, PayU, JWT, R2, OTP and SMTP credentials belong here

After deployment, `/health` must return `ok: true`; `/payments/payu/readiness` must report the intended PayU environment.

### Frontend

- Root directory: `web`
- Framework: Vite
- Install command: `npm ci`
- Build command: `npm run build`
- Output directory: `dist`
- Domain: `www.bee-oak.com`

Set the three public variables above. Redeploy after changing a `VITE_` value because it is compiled during the build.

## PayU production checklist

1. Website uses `VITE_WRITE_MODE=live` and shows no Sandbox badge.
2. Backend health reports the database and R2 as connected/configured.
3. PayU readiness reports `environment: production` and `credentials: configured`.
4. Success callback is `/payments/payu/success` on the backend domain.
5. Failure callback is `/payments/payu/failure` on the backend domain.
6. Test with a new transaction and a future live event after PayU activates the merchant account.
7. Confirm the transaction in PayU and verify the booking and QR ticket.

## Android build

The Android wrapper lives in `android-app/` and bundles the React site using hash routing.

```bash
cd android-app
./build-play.sh <versionName> <versionCode>
```

Example:

```bash
./build-play.sh 1.0.1 10040
```

Every Play upload needs a higher `versionCode`. Signing configuration stays outside Git and must be copied securely to a new computer.

## Verification

```bash
npm test
cd web
npm run build
```

## Security

- Never commit `.env`, PayU salts, database credentials, SMTP passwords, cloud-storage secrets or signing keys.
- Rotate credentials exposed in chats, logs, screenshots or public tickets.
- Generate and verify payment hashes only on the backend.
- Verify payments with PayU before issuing tickets.
- Keep production and test credentials separate.
