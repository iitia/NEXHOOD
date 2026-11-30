# NEXHOOD — Next Generation Neighborhood

**Tagline:** *Pehle Padosi, Phir Duniya.*  
**Brand Message:** *Connecting People. Building Communities.*

NEXHOOD is a local-first hyperlocal neighbourhood platform built with **React**, **TypeScript**, **Tailwind CSS**, **Dexie.js (IndexedDB)**, **Leaflet + OpenStreetMap**, **bcryptjs**, and a local rule-based **MITRA Demo Assistant**.

It runs completely in the browser with **zero environment variables, zero API keys, and zero external server or database credentials**.

---

## Architecture & Persistent Storage (Dexie.js / IndexedDB)

All application data is stored persistently in browser IndexedDB (`nexhood_local_db`) via `src/lib/db.ts` and routed through `src/lib/api.ts`:

- **Users & Sessions**: `users`, `sessions`, `verificationRequests` (demo roles: `Resident`, `Local Business`, `Service Provider`, `Society Administrator`, `Platform Administrator`)
- **Community & Societies**: `societies`, `societyMembers`, `societyAnnouncements`, `posts`, `likes`, `comments`, `reports`
- **Events, Services & Area**: `events`, `eventParticipants`, `serviceProviders`, `businesses`, `reviews`
- **Marketplace & Jobs**: `products`, `savedItems`, `jobs`, `jobApplications`
- **Care, Civic & Transit**: `helpRequests`, `emergencyContacts`, `polls`, `pollVotes`, `complaints`, `complaintUpdates`, `carpoolRides`, `rideRequests`, `pets`
- **NUKKAD, MITRA & Notifications**: `newsReports`, `notifications`, `conversations`, `auditLogs`

### Automatic Seeding & Reset
- Realistic neighbourhood demo data (residents, societies, posts, events, services, Bengaluru businesses with coordinates, products, jobs, polls, complaints, carpool rides, pets, NUKKAD reports, and notifications) is seeded automatically **only when IndexedDB is empty**.
- All edits persist across page refreshes. Users can reset demo data at any time from **Settings → Reset Demo Database**.

---

## Local Demo Modules (No External Credentials)

- **Local Demo Authentication (`bcryptjs`)**: Registration, login, logout, password reset, profile updates, and persistent browser sessions (`nexhood_demo_session_id`). Explicitly labeled as local demo authentication, not production-grade server auth.
- **Interactive Maps (`Leaflet.js` + `OpenStreetMap`)**: **New in Your Area** renders free OpenStreetMap tiles with custom NEXHOOD pins, interactive popups, and synchronised card selection without any Maps API key.
- **MITRA AI (Demo Mode)**: Local rule-based assistant querying IndexedDB posts, services, businesses, events, verified NUKKAD reports, local Kannada/Hindi phrasebook translations, and scam-forward checks.
- **Demo Role Switcher & Admin Dashboard**: Switch demo roles in Settings or log in as Demo Platform Administrator (`admin@nexhood.in`) to manage verification queues, local businesses, community posts, reports, complaints, analytics, and JSON backups.

---

## Development & Build

```bash
npm install
npm run dev      # Starts Vite dev server on port 3000
npm run lint     # Runs TypeScript type checking (tsc --noEmit)
npm run build    # Builds production bundle to dist/
npm start        # Serves production preview on port 3000
```
