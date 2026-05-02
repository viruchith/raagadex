# RaagaDex

Web app for Indian classical musicians (Carnatic-first, film included): songs, media, lists, and sharing—built with **SvelteKit**, **Tailwind CSS**, and **Firebase** (Auth, Firestore, Storage).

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

3. In the [Firebase Console](https://console.firebase.google.com/), enable **Firestore**, **Storage**, **Authentication** (Google provider), then deploy rules from this directory:

   ```bash
   firebase login
   firebase use <your-project-id>
   firebase deploy --only firestore,storage
   ```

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

Output is written to **`build/`** (SvelteKit static adapter).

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

## Debug

### App not loading / “Firebase is not configured”

- Confirm **`.env`** exists and every `PUBLIC_FIREBASE_*` variable is set (no trailing spaces).
- Restart the dev server after changing `.env`.

### Auth or database permission errors

- Deploy **`firestore.rules`** and **`storage.rules`** to the same Firebase project as your `.env` keys.
- In the console, confirm **Authorized domains** includes `localhost` for local dev.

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
| `firestore.rules` / `firestore.indexes.json` | Firestore security and indexes |
| `storage.rules` | Cloud Storage security rules |
| `firebase.json` | Firebase Hosting / deploy config |

## License

See `package.json`.
