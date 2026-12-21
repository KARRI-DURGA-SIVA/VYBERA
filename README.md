# BEE-OAK Events & Tickets

BEE-OAK is a production event-discovery, ticket-booking and opportunity-staff platform. This repository contains the React website, Node/Express API, creator and staff tools, PayU payments, QR tickets, and Android wrapper.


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







