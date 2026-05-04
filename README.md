# IndoBlueSea Demo — Listing feed (React Native + Firestore)

Single-screen app: a **Firestore-backed listing feed** with filters, server count, and paged loads. Stack: **React Native 0.85**, **React Native Firebase** (`@react-native-firebase/app`, `@react-native-firebase/firestore`) for native Firestore access.

## Repository (GitHub)

**https://github.com/rushant11/IndoBlueSea_Demo**

Clone:

```bash
git clone https://github.com/rushant11/IndoBlueSea_Demo.git
cd IndoBlueSea_Demo
```

---

## What was built (spec checklist)

| Requirement | Implementation |
|---------------|----------------|
| Cards: title, category, area, posted date | `ListingCard` + `mapListingDoc` in `listingsFirestore.ts` |
| Filter by **category and area together** | `baseListingQuery`: optional `where('category'…)` and `where('area'…)` plus `orderBy('postedDate','desc')` |
| Newest first | `orderBy('postedDate', 'desc')` on every query shape |
| Count for current filters **without reading every doc** | Server-side **count aggregation**: `query.count().get()` on the same filter/order shape as the list (see below) |
| **6** per page + **Load more** | `LISTINGS_PAGE_SIZE = 6`; `limit(6)` + `startAfter(lastSnapshot)` |
| Filters change → list resets from start | `useListingsFeed`: `useEffect` on `[category, area]` calls `resetAndLoadFirstPage`; `generationRef` ignores stale async results |
| Loading + empty | Initial spinner, count pill states, empty copy, error + Retry |

---

## How Firestore is structured

- **Collection:** top-level `listings`.
- **Documents:** arbitrary IDs (seed uses auto-ids).
- **Fields (expected by the app):**

  | Field | Type | Notes |
  |-------|------|--------|
  | `title` | string | Shown on card |
  | `category` | string | Filter + chip |
  | `area` | string | Filter + chip |
  | `postedDate` | timestamp | Sort key; should exist on every doc used in the feed |

- **Queries** (all include `orderBy('postedDate', 'desc')`):

  1. No filters → order only.  
  2. Category only → `where('category', '==', …)`.  
  3. Area only → `where('area', '==', …)`.  
  4. Both → both equality filters + order.

- **Composite indexes:** Firestore requires composite indexes for combined `where` + `orderBy` on different fields. Create/deploy indexes for:

  - `category` ↑ + `postedDate` ↓  
  - `area` ↑ + `postedDate` ↓  
  - `category` ↑ + `area` ↑ + `postedDate` ↓  

  If an index is missing, the client error usually includes a **Console URL** to create it. You can also maintain them in `firestore.indexes.json` and deploy with Firebase CLI (`firestore:indexes`).

- **Seed data:** `yarn seed:listings` (Admin SDK) writes 52 sample docs. Requires a service account JSON (see **Scripts**).

---

## Why `getDocs` instead of `onSnapshot`

The product behavior is **pull-based**: load once, reload when filters change, append when the user taps **Load more**.

- **`getDocs`** fits that: each interaction is an explicit read; pagination uses a **cursor** (`startAfter` with the last `QueryDocumentSnapshot`); no listener lifecycle, reconnect merging, or duplicate suppression logic.
- **`onSnapshot`** is the right tool when the UI must **live-update** from remote changes without user action. That would mean extra complexity (listener per query shape, resubscribe on filter change, handling partial updates) and **ongoing read billing** for a screen that the spec models as discrete fetches.

So: **`getDocs` for the listing pages**; count uses a separate one-shot aggregation (below), not a full collection scan.

---

## How the count works without over-fetching

The UI needs a total like **“14 results”** for the **same filters** as the list, without downloading 14 full documents.

- The **list** uses `getDocs` on `query(baseQuery, …, limit(6))` (and `startAfter` + `limit(6)` for later pages), so each request returns at most **6 document payloads**.
- The **total** uses Firestore’s **count aggregation** on the **unlimited** filter query (same `where` / `orderBy` as the feed, **no** `limit`): in code this is `baseListingQuery(category, area).count().get()` (React Native Firebase’s API for a server-side count). The SDK talks to the backend aggregation path; you get a **count number**, not an array of docs.

So: **two parallel calls** on filter reset (`Promise.all` in `useListingsFeed`) — count aggregation + first page `getDocs` — same query shape, different execution (aggregate vs limited documents).

---

## Data layer layout (where to look)

| Path | Role |
|------|------|
| `src/features/listings/services/listingsFirestore.ts` | `baseListingQuery`, `fetchListingsCount`, `fetchListingsPage`, `mapListingDoc` |
| `src/features/listings/hooks/useListingsFeed.ts` | Filter state, pagination cursor, loading/error, reset-on-filter |
| `src/features/listings/constants.ts` | `LISTINGS_COLLECTION`, `LISTINGS_PAGE_SIZE`, filter option lists |
| `src/features/listings/types.ts` | `Listing`, `ListingFilterOption` |
| `src/config/firebaseApp.ts` | `isFirebaseConfigured()` from `google-services.json` (Android) |

UI wiring: `ListingsFeedScreen.tsx`, `FilterSelect.tsx`, `ListingCard.tsx` (minimal; logic stays in hook + service).

---

## Run locally

```bash
yarn install
yarn start
yarn android   # or yarn ios (add GoogleService-Info.plist for iOS)
```

Android uses **`android/app/google-services.json`**. This repo uses **manual Gradle linking** for React Native Firebase on Android (`react-native.config.js`, `android/settings.gradle`, `MainApplication.kt`). After native changes, prefer a clean reinstall: `yarn android:fresh` (uninstalls the app, Gradle clean, reinstall) or `yarn android:clean && yarn android`.

---

## Scripts

| Command | Purpose |
|---------|---------|
| `yarn seed:listings` | Seeds `listings` via **Firebase Admin**. Needs `scripts/seed-service-account.json` or `GOOGLE_APPLICATION_CREDENTIALS` / `FIREBASE_SERVICE_ACCOUNT_PATH`. |
| `yarn deploy:firestore` | Deploys Firestore rules/indexes if `firebase.json` / `.firebaserc` are configured for your project. |

---

## Tests

```bash
yarn test
```

`App.test.tsx` mocks the feed screen so Jest does not need native Firebase modules.
