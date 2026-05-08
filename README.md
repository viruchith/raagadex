# RaagaDex

Web app for Indian classical musicians (**Carnatic** and **film** repertoire): songs, media uploads, lookup tables (ragams, composers, movies, …), curated lists, and Firebase-based sharing. Built with **SvelteKit**, **Tailwind CSS**, and **Firebase** (Auth, Firestore, Storage).

**Current release:** `v0.1.3` (see `package.json`). The running build shows **`v{version}`** in the site footer (injected at build time).

## Navigation and pages

- **Public landing:** `/` (SEO-friendly marketing page with feature sections and auth-aware CTA)
- **Login:** `/login`
- **Authenticated app home:** `/dashboard`
- **Song library:** `/library` (tabbed **Carnatic** / **Film** views)
- **Song lists:** `/lists`, list detail `/lists/[listId]`, list-item editor `/lists/[listId]/edit-song/[itemKey]`
- **TODOs:** `/todos` (separate page from dashboard)
- **Lookups:** `/lookups` and `/lookups/[kind]`

Authenticated pages use a shared app chrome with:
- left navigation
- global breadcrumbs
- mobile drawer navigation

## Feature highlights

- **Library tabs:** Carnatic and Film shown separately; kind dropdown removed.
- **Library columns:**
  - Carnatic: Song title, Raagam, Composer
  - Film: Song title, Movie, Music director, Actor
- **Film decade options:** `Vintage`, `Retro`, `Latest`
- **Inline lookup creation:** Add lookup attributes directly from song forms via popup modal.
- **Lookups validation:** Name/Title required, Description optional.
- **Dashboard:** Add Carnatic/Film actions at top, pinned lists prioritized.
- **TODOs:** Dedicated page with table view sorted by newest first.
- **Lists:** Tabbed All/Carnatic/Film list songs; maintain category-specific ordering.
- **List item editing:** Dedicated route for editing a list item’s full attributes.

## Prerequisites

- **Node.js** 20+ (LTS recommended)
- **npm** 9+
- A **Firebase** project with **Firestore**, **Storage**, and **Authentication** (Google sign-in; optional email/password)

## Install

In this project directory (where `package.json` lives):

```bash
npm install
```

## Configuration

1. Copy the example environment file:

   **Windows (PowerShell or cmd):**

   ```bash
   copy .env.example .env
   ```

   **macOS / Linux:**

   ```bash
   cp .env.example .env
   ```

2. Edit **`.env`** and set your Firebase web app values (all `PUBLIC_*` variables). These are **not** secret server keys; they identify your Firebase project in the browser.

3. In the [Firebase Console](https://console.firebase.google.com/), enable **Firestore**, **Storage**, **Authentication** (Google provider), then deploy rules and indexes from this directory:

   ```bash
   firebase login
   firebase use <your-project-id>
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

   Composite indexes for lookup search (`ownerId` + name/title fields, etc.) live in **`firestore.indexes.json`**—deploy them so searchable dropdowns work.

   Hosting (after a build):

   ```bash
   npm run build
   firebase deploy --only hosting
   ```

   **`firebase.json`** points hosting at the static build output (`build/`).

## Start (development)

```bash
npm run dev
```

The dev server defaults to **http://localhost:5173** (Vite). Open that URL; sign in on `/login` once Firebase is configured.

## Build (production)

```bash
npm run build
```

Output is written to **`build/`** (SvelteKit static adapter). The UI footer reads **`package.json` → `version`** via Vite (`vite.config.ts`).

## Preview production build locally

```bash
npm run preview
```

Serves the contents of `build/` so you can verify routing and assets before deploying.

## Type check

```bash
npm run check
```

Watch mode:

```bash
npm run check:watch
```

## Data model (high level)

| Area | Collections / notes |
|------|---------------------|
| Songs | **`carnaticSongs`**, **`filmSongs`** — associations use Firestore **`DocumentReference`** fields into lookup collections |
| Lookups | **`ragams`**, **`thaalams`**, **`composers`**, **`songTypes`**, **`teachers`**, **`movies`**, **`musicDirectors`**, **`actors`**, **`moods`** — each has CRUD under **`/lookups`** and can be added inline from song forms |
| Lists | **`songLists`** — items store **`songKind`** (`carnatic` \| `film`) and **`songId`** |
| Sharing | **`carnaticSongGrants`** / **`filmSongGrants`** — recomputed from list visibility |

## Debug

### App not loading / “Firebase is not configured”

- Confirm **`.env`** exists and every `PUBLIC_FIREBASE_*` variable is set (no trailing spaces).
- Restart the dev server after changing `.env`.

### Auth or database permission errors

- Deploy **`firestore.rules`** and **`storage.rules`** to the same Firebase project as your `.env` keys.
- In the console, confirm **Authorized domains** includes `localhost` (and your production domain) under **Authentication → Settings**.
- If Firestore logs **`permission-denied`** on snapshot listeners, deploy this repo’s **`firestore.rules`** (`firebase deploy --only firestore:rules`). Rules must use **`resource.data`** for fields you filter on (e.g. `ownerId`); using **`get()` on the same collection/document you’re querying** often causes **collection queries** to be rejected even when individual reads would work.
- Also confirm indexes: `firebase deploy --only firestore:indexes` using the same Firebase project as **`PUBLIC_FIREBASE_*`** in `.env`.

### “Cross-Origin-Opener-Policy would block window.close” (Google sign-in)

- Google sign-in uses **`signInWithPopup`** first; Firebase closes the OAuth popup with **`window.close()`**.
- **Do not** send **`Cross-Origin-Opener-Policy`** from this app (including `same-origin-allow-popups`) — browsers still block that close in common cases. **`firebase.json`** and **Vite** intentionally omit COOP so the popup can finish.
- If the popup is blocked, the client falls back to **`signInWithRedirect`**.

### Lookup search errors / failed queries

- Deploy **`firestore.indexes.json`** (`firebase deploy --only firestore:indexes`).
- Current search/sort fields expected by lookups:
  - `ragams.name`, `thaalams.name`, `composers.name`, `teachers.name`, `musicDirectors.name`, `actors.name`
  - `songTypes.categoryName`, `moods.moodName`, `movies.title`

### Blank routes or 404 after refresh on deployed hosting

- SPA fallback is configured for static hosting (`firebase.json` rewrites). Deploy the latest **`build/`** output after `npm run build`.

### Breakpoints and stack traces

- Use **Chrome DevTools** (or Edge) → **Sources** for breakpoints; **Network** for failed Firebase requests.
- Check the **terminal** for Vite compile errors and HMR updates.

### Deeper Vite / Node debugging

```bash
node --inspect-brk node_modules/vite/bin/vite.js dev
```

Then attach your IDE’s debugger to the printed inspector URL.

## Project layout

| Path | Purpose |
|------|---------|
| `src/` | SvelteKit routes and components |
| `src/lib/models/schema.ts` | Firestore document shapes |
| `src/lib/appVersion.ts` | App version string from build (`package.json`) |
| `firestore.rules` / `firestore.indexes.json` | Firestore security and indexes |
| `storage.rules` | Cloud Storage security rules |
| `firebase.json` | Firebase Hosting / deploy config |
| `vite.config.ts` | Injects `__APP_VERSION__` from `package.json` |

## License

See `package.json`.
