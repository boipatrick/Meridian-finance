# Meridian Life — Personal Hub & Finance Tracker

**Meridian Life** is a personal operating system and Kenyan Shillings (`KSh` / `KES`) personal finance workspace built with React, TypeScript, Tailwind CSS, Express, Firebase (Auth + Firestore), and the Gemini API.

It brings together:
- **Life Hub Overview**: High-level summary cards across **Finance**, **Health**, **Nutrition**, **To-Do**, **Fitness**, **Learning**, and **Habits**.
- **Meridian Finance**: Pay-cycle tracking, M-Pesa & bank accounts, transaction history & CSV/SMS import, budgets, investments, debts, savings goals, Kenya PAYE/KRA tax & SHA tracking, and an AI-powered **Financial Freedom Advisor**.
- **To-Do & Life Pillars**: Interactive task queue and dedicated pages for tracking goals and routines across each life area.
- **Personal Profile**: Editable personal identity, greeting name, contact info, and north-star vision synced alongside your hub.
- **Offline-Ready PWA**: Installable Progressive Web App with local persistence and optional Google Sign-In cloud sync.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion
- **Backend / API Server**: Node.js, Express (`server.ts`), `@google/genai` (server-side proxy routes `/api/advisor/allocate` and `/api/advisor/ask`)
- **Database & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore with persistent local cache
- **PWA**: `vite-plugin-pwa` (Workbox offline caching + Web Share Target support)

---

## Prerequisites

- **Node.js** `20+` (and `npm` or `bun`)
- A **Gemini API key** (for the Financial Freedom Advisor routes in `server.ts`)
- A **Firebase project** with **Firestore** and **Google Authentication** enabled (for cloud sync)

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Fill in the variables in `.env`:

```env
# Required for server-side Financial Freedom Advisor routes (/api/advisor/*)
GEMINI_API_KEY="your_gemini_api_key_here"

# Hosted URL of the app (defaults to local dev if unused)
APP_URL="http://localhost:3000"

# Optional server port (defaults to 3000)
PORT=3000
```

> **Security note**: Never commit `.env` or expose `GEMINI_API_KEY` in client-side (`VITE_*`) variables. The Express server (`server.ts`) keeps the Gemini API key strictly on the server.

### 3. Configure Firebase (Auth & Firestore)

Client Firebase configuration is loaded by `src/firebase.ts` from `firebase-applet-config.json` in the project root:

```json
{
  "apiKey": "...",
  "authDomain": "...",
  "projectId": "...",
  "appId": "...",
  "firestoreDatabaseId": "(default)"
}
```

Make sure your Firebase project has:
1. **Authentication → Sign-in method**: **Google** provider enabled (add `localhost` and your hosted domain under authorized domains).
2. **Cloud Firestore**: Database created matching `firestoreDatabaseId`.
3. **Security Rules**: Deploy `firestore.rules` to your Firestore database. You can validate the rules locally with:

```bash
npx eslint firestore.rules
```

Even without signing in, Meridian works locally in the browser using `localStorage` persistence; signing in with Google enables cross-device Firestore sync.

### 4. Run in Development

Start the Express + Vite middleware development server on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

> Note: In `server.ts`, Vite runs in middleware mode with HMR disabled (`DISABLE_HMR=true`). Refresh the page manually after code edits if needed.

### 5. Type-Check, Build, and Run in Production

Verify TypeScript types:

```bash
npm run lint
```

Build the frontend bundle (`dist/`):

```bash
npm run build
```

Run the production Express server (`NODE_ENV=production` serves the built `dist/` bundle alongside `/api/*` routes):

```bash
NODE_ENV=production npm start
```

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Starts `server.ts` via `tsx` with Vite middleware in dev mode (port `3000`). |
| `npm run lint` | Runs `tsc --noEmit` to check TypeScript types. |
| `npm run build` | Builds the production Vite bundle and PWA assets into `dist/`. |
| `npm start` | Starts `server.ts` directly with Node.js (serves `dist/` when built). |
| `npm run preview` | Previews the Vite static build directly. |
| `npm run clean` | Removes `dist/` and `server.js`. |

---

## Project Structure

```text
├── server.ts                  # Express server, Gemini /api/advisor/* endpoints, Vite dev/prod serving
├── vite.config.ts             # Vite, Tailwind CSS, and PWA (vite-plugin-pwa) configuration
├── index.html                 # HTML shell and theme pre-hydration script
├── firebase-applet-config.json# Firebase web app & Firestore database config
├── firebase-blueprint.json    # Firestore data model blueprint
├── firestore.rules            # Firestore security rules
├── .env.example               # Environment variable template
└── src/
    ├── App.tsx                # Root navigation shell across Life Hub, To-Do, Finance, Pillars & Profile
    ├── firebase.ts            # Firebase Auth & Firestore initialization with offline persistence
    ├── context/
    │   ├── FinanceContext.tsx # Finance state, pay cycles, PIN lock, theme & Firestore sync
    │   └── LifeContext.tsx    # To-Do tasks, life pillar metrics & personal profile sync
    ├── pages/
    │   ├── LifeOverviewPage.tsx
    │   ├── TasksPage.tsx
    │   ├── LifePillarPage.tsx
    │   ├── ProfilePage.tsx
    │   └── ...                # Meridian Finance pages (Dashboard, History, Budget, Accounts, Tax, Advisor)
    ├── components/            # Top hub bar, finance sidebar, cards, modals, charts
    ├── data/                  # Default Kenyan finance presets & life hub initial state
    ├── types/                 # Shared TypeScript interfaces
    └── utils/                 # Formatting, calculations, CSV/SMS parsers & advisor snapshot helpers
```
