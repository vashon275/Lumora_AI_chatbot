# Lumora AI

A hybrid AI chatbot combining deterministic NLP matching, optional Google Gemini reasoning, browser voice I/O, Firebase Authentication, and Firestore analytics.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=fff)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=fff)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=fff)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-DD2C00?logo=firebase&logoColor=fff)
![Gemini](https://img.shields.io/badge/Google-Gemini%20API-4285F4?logo=googlegemini&logoColor=fff)
![Vercel](https://img.shields.io/badge/Vercel-Serverless-000000?logo=vercel&logoColor=fff)
![Tests](https://img.shields.io/badge/tests-20%20passing-brightgreen)
![License](https://img.shields.io/badge/license-unspecified-lightgrey)

## Live Demo

[![Live on Vercel](https://img.shields.io/badge/Live_on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://YOUR-APP.vercel.app)

**[🚀 Try Lumora AI live](https://YOUR-APP.vercel.app)**

![Lumora AI demo](docs/demo/lumora-demo.gif)

### Try these questions

| What to try | Example message | What it shows |
| :--- | :--- | :--- |
| Normal KB question | `What is Machine Learning?` | Instant predefined answer (`1.0` confidence) with zero external API latency |
| Typo tolerance | `machin lerning` | Levenshtein fuzzy matching (`<= 2` edits on 4+ letter words) recovers the ML entry |
| Unclear query chips | `machin` | Falls below confidence `40` and surfaces `"Did you mean"` suggestion chips |
| Off-topic fallback | `How do I bake sourdough bread at home?` | Routes to Gemini (`gemini-4-hydrogen`) or structured local fallback if unconfigured |
| Voice input & Listen | Dictate `What is Cloud Computing?`, click **Listen** | Hands-free `SpeechRecognition` input and `speechSynthesis` playback |
| Rate limit protection | Send 21 messages within 60 seconds | Triggers HTTP `429` with `Retry-After` and a friendly wait notice in the UI |

### Demo flow

1. **[Open Lumora AI](https://YOUR-APP.vercel.app)** in a desktop or mobile browser.
2. Continue automatically as an anonymous guest, or click **Sign in** in the header for Google sign-in.
3. Click a starter prompt on the welcome screen or send your own question by typing or using the microphone.
4. Rate any assistant reply with **thumbs up** or **thumbs down** (one immutable vote per message).
5. Click **Listen** (or **Stop**) to toggle read-aloud playback, or **Copy** to copy the response.

> **Note:** The demo runs on free hosting (Vercel Hobby + Firebase Spark), so the initial cold load may take a few seconds. The `/stats` view is admin-only and shows **Access denied** unless signed in with an authorized admin UID.

### Screenshots

<details>
<summary>View UI screenshots (Welcome, Typo Tolerance, Suggestions, and /stats)</summary>

| Welcome Screen | Chat with Typo Tolerance |
| :---: | :---: |
| ![Welcome screen](docs/screenshots/welcome-screen.png) | ![Chat with typo tolerance](docs/screenshots/chat-typo-tolerance.png) |

| "Did You Mean" Chips | Admin `/stats` Dashboard |
| :---: | :---: |
| ![Did you mean chips](docs/screenshots/did-you-mean-chips.png) | ![Stats dashboard](docs/screenshots/stats-dashboard.png) |

</details>

## Table of Contents

- [About](#about)
- [Features](#features)
- [How It Works](#how-it-works)
- [Authentication and Security](#authentication-and-security)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Firebase and Vercel Deployment](#firebase-and-vercel-deployment)
- [Knowledge Base Guide](#knowledge-base-guide)
- [Database Schema](#database-schema)
- [Testing](#testing)
- [Limitations and Roadmap](#limitations-and-roadmap)
- [What I Learned](#what-i-learned)
- [Changelog](#changelog)
- [Author and License](#author-and-license)

## About

Standard LLM-only chatbots incur network latency and API costs even on repetitive foundational questions, while rule-based bots fail on typos or out-of-scope prompts. Lumora AI solves both problems with a hybrid 3-tier architecture: it answers common questions on Greetings, Artificial Intelligence, Programming, Technology, and General Knowledge deterministically using local NLP preprocessing and Levenshtein fuzzy matching, then delegates low-confidence queries to Google Gemini (`gemini-4-hydrogen`) or a structured offline fallback. Every API request is authenticated with Firebase Auth ID tokens, validated and rate-limited server-side, and paired with optional Firestore feedback and analytics.

## Features

- **NLP Engine:** 32 curated Q&A entries across 5 domains, lowercase/punctuation normalization, `STOP_WORDS` filtering, plural stemming (`-ies` to `-y`, trailing `-s`), Levenshtein typo tolerance (`<= 2` edits on 4+ letter words), confidence threshold (`40`), and top-3 `"Did you mean"` suggestion chips.
- **Voice:** Browser Web Speech API dictation (`SpeechRecognition` / `webkitSpeechRecognition`) via `useSpeechRecognition`, plus read-aloud **Listen / Stop** toggle via `window.speechSynthesis`.
- **Feedback & Analytics:** Per-message thumbs up/down voting (`feedback`), anonymous session chat logging (`chat_logs`), aggregated `unanswered_questions` counters, and an admin-only `/stats` dashboard (`StatsView`).
- **Security:** Automatic guest auth (`signInAnonymously`) + Google sign-in, `firebase-admin` ID token verification on `/api/chat` and `/api/me`, admin-only `/stats`, dual UID + IP rate limiting, prompt-injection system guard, sanitized React markdown rendering, strict Firestore rules, and HTTP security headers in `vercel.json`.
- **Resilience:** 3-tier response pipeline (`predefined -> gemini -> fallback`), 8 s Gemini timeout (`GEMINI_TIMEOUT_MS`), 12 s client fetch abort timeout, offline client-side NLP fallback when `/api/chat` is unreachable, and safe no-op degradation when optional keys are absent.

## How It Works

1. **Authenticate & Rate Limit:** Client sends a Firebase ID token in `Authorization: Bearer`; the server verifies it with `firebase-admin` (`401` on failure) and checks sliding-window limits of 20 req/min per UID and per IP (`429` + `Retry-After` on overflow).
2. **Validate Input:** Rejects non-string, empty, or `> 500`-char messages and `history` arrays exceeding 8 turns or 500 chars per turn (`400`).
3. **Preprocess Text:** `preprocessText()` lowercases input, strips punctuation (`[^\w\s]`), tokenizes on spaces, removes `STOP_WORDS`, and stems common plurals.
4. **Score Knowledge Base:** `matchPredefinedResponse()` scores exact sample questions (`100`), multi-word/single phrases, exact keywords, and Levenshtein fuzzy keyword matches (only 4+ letter tokens, distance `<= 2`, weighted below exact matches).
5. **Route & Respond:** Scores `>= 40` return the predefined answer immediately; scores `< 40` generate top-3 `"Did you mean"` suggestions and call Gemini (`gemini-4-hydrogen`, `max_output_tokens: 512`, 8 s timeout), falling back to `getFallbackResponse()` if Gemini is unconfigured or unavailable.
6. **Persist Telemetry (Optional):** Client logs `chat_logs` (question capped at 300 chars), increments `unanswered_questions` for non-KB replies, and saves `feedback` votes to Firestore.

```mermaid
flowchart TD
    A["User Message + Firebase Bearer Token"] --> B{"Verify ID Token"}
    B -->|Missing or Invalid| C["HTTP 401 Unauthorized"]
    B -->|Valid UID| D{"UID & IP Rate Limit <= 20/min"}
    D -->|Exceeded| E["HTTP 429 + Retry-After"]
    D -->|Allowed| F{"Valid message <= 500 & history <= 8?"}
    F -->|Invalid| G["HTTP 400 Bad Request"]
    F -->|Valid| H["Preprocess: lowercase, strip, tokenize, stop-words, stem"]
    H --> I["Score KB: exact + Levenshtein fuzzy match"]
    I -->|"Score >= 40"| J["Return Predefined Answer"]
    I -->|"Score < 40"| K["Compute Top 3 'Did You Mean' Suggestions"]
    K --> L{"GEMINI_API_KEY valid & < 8s?"}
    L -->|Yes| M["Return Gemini Reply + Suggestions"]
    L -->|No or Timeout| N["Return Local Fallback + Suggestions"]
    J --> O["Optional Firestore chat_logs"]
    M --> O
    N --> O
    M --> P["Increment unanswered_questions"]
    N --> P
```

## Authentication and Security

- **Firebase Auth (Google + Guest):** First-time visitors auto-sign-in via `signInAnonymously` (`src/lib/firebase.ts`). Users can upgrade to Google (`signInWithPopup`) or sign out via `Header`, which displays `displayName` when signed in.
- **Admin-Only `/stats`:** `api/me.ts` and `useAuth.ts` check UIDs against `ADMIN_UIDS` (and `VITE_ADMIN_UIDS` for local Vite dev). Non-admins see **Access denied** in `StatsView.tsx`, and `firestore.rules` blocks non-admin reads (`isAdmin()` checks custom claim `admin == true` or `/admins/{uid}`).
- **Token-Verified `/api/chat`:** `api/chat.ts` and `server.ts` enforce `verifyRequestAuth()` using `firebase-admin` (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`), returning `401` if missing or invalid.
- **Dual Rate Limiting & Input Validation:** `createDualRateLimiter()` enforces 20 req/min per UID and per IP (`429` + `Retry-After`). `validateChatRequestBody()` enforces trimmed `1–500` char `message` and `<= 8` `history` turns (`1–500` chars each, role `user` or `assistant`).
- **Firestore Rules (`firestore.rules`):** All writes require `request.auth != null`; `chat_logs` and `feedback` are create-only with `userId == request.auth.uid`, strict field allowlists, `question <= 300` chars, and no update/delete; `unanswered_questions` enforces monotonic `count == existing().count + 1` updates; reading logs/feedback/unanswered lists requires `isAdmin()`.
- **HTTP Security Headers (`vercel.json`):** Configures `Content-Security-Policy` (self + Google/Firebase domains, `frame-ancestors 'none'`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: microphone=(self), camera=(), geolocation=()`, and `X-Frame-Options: DENY`.
- **Prompt-Injection Guard, Sanitization & Privacy:** Gemini `SYSTEM_INSTRUCTION` treats all user messages and history strictly as untrusted data, caps `max_output_tokens: 512`, keeps an 8 s timeout, and never exposes raw errors or stack traces. `ChatMessageBubble.tsx` strips control chars, HTML tags, and scriptable URL schemes without `dangerouslySetInnerHTML`. Full messages and PII are never logged; `.env*` is gitignored (only `.env.example` is tracked).

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| Frontend | React 19, TypeScript 7, Vite 8 | SPA UI, chat state, `/stats` view, fast bundling |
| Styling & Icons | Tailwind CSS v4, Lucide React | Frosted glass theme, animations, accessible UI icons |
| Voice I/O | Web Speech API (`SpeechRecognition`, `speechSynthesis`) | Browser voice dictation and read-aloud playback |
| Backend API | Vercel Functions (`api/`), Express 4 (`server.ts`) | `/api/chat`, `/api/me`, `/api/health`, local dev middleware |
| Generative AI | `@google/genai` (`gemini-4-hydrogen`) | Server-side fallback responses with 8 s timeout |
| Auth & Database | Firebase Auth, Cloud Firestore, `firebase-admin` | Guest/Google auth, ID token verification, analytics storage |
| Testing & Lint | `node:test`, `tsx`, `tsc --noEmit`, ESLint | Unit tests (20 cases), type checking, Firestore rule linting |

## Project Structure

<details>
<summary>Expand full repository file tree</summary>

```text
.
├── api/
│   ├── chat.ts                       # POST /api/chat (Firebase Bearer token auth, rate limit, validation, NLP/Gemini)
│   ├── health.ts                     # GET /api/health (Gemini & Firebase Admin config status)
│   └── me.ts                         # GET /api/me (returns authenticated uid and ADMIN_UIDS check)
├── docs/
│   ├── demo/.gitkeep                 # Directory for demo GIF asset
│   └── screenshots/.gitkeep          # Directory for UI screenshot assets
├── public/assets/aistudio/           # Static image assets
├── src/
│   ├── components/
│   │   ├── AmbientBackdrop.tsx       # Animated crystalline studio canvas background
│   │   ├── ChatInput.tsx             # Auto-resizing composer (500 char cap) with mic toggle
│   │   ├── ChatMessageBubble.tsx     # Sanitized markdown rendering, Copy, Listen/Stop TTS, voting, chips
│   │   ├── Header.tsx                # Navigation bar, Google Sign in / Sign out, user display name, Stats link
│   │   ├── LumoraLogo.tsx            # Vector crystal brand mark
│   │   ├── StatsView.tsx             # Admin-only /stats KPI cards and top 10 unanswered questions table
│   │   ├── TypingIndicator.tsx       # Animated thinking indicator
│   │   └── WelcomeScreen.tsx         # Hero landing screen and starter prompt cards
│   ├── hooks/
│   │   ├── useAuth.ts                # Auth state subscription, guest auto-sign-in, admin check
│   │   └── useSpeechRecognition.ts   # Web Speech API microphone hook
│   ├── lib/
│   │   ├── db.ts                     # Authenticated Firestore logging, feedback, unanswered questions, stats queries
│   │   ├── firebase.ts               # Firebase Web SDK initialization, Google & anonymous auth helpers
│   │   ├── knowledgeBase.ts          # 32 curated Q&A entries across 5 categories
│   │   ├── nlp.ts                    # Text preprocessing, Levenshtein fuzzy matching, fallback & suggestions
│   │   ├── nlp.test.ts               # NLP preprocessing, fuzzy scoring, fallback, and suggestion tests
│   │   ├── rateLimit.ts              # Sliding-window per-UID and per-IP rate limiter
│   │   ├── rateLimit.test.ts         # Single and dual rate-limiter unit tests
│   │   ├── speech.ts                 # Speech transcript merging and error formatting helpers
│   │   └── speech.test.ts            # Speech helper unit tests
│   ├── server/
│   │   ├── auth.ts                   # Bearer token parser, firebase-admin verifier, ADMIN_UIDS helpers
│   │   ├── auth.test.ts              # Auth middleware and admin UID unit tests
│   │   ├── chatService.ts            # Shared chat pipeline, prompt-injection guard, Gemini timeout & error safety
│   │   ├── validation.ts             # Request body validator (1-500 chars, max 8 history turns)
│   │   └── validation.test.ts        # Input validation unit tests
│   ├── types/chat.ts                 # Shared TypeScript types for messages, NLP analysis, and API payloads
│   ├── App.tsx                       # Root SPA shell, /stats routing, token refresh retry, offline fallback
│   ├── index.css                     # Tailwind CSS v4 theme tokens and animations
│   └── main.tsx                      # React root entry point
├── .env.example                      # Environment variable template
├── .gitignore                        # Excludes node_modules, dist, .vercel, and .env* files
├── eslint.config.mjs                 # ESLint flat config with @firebase/eslint-plugin-security-rules
├── firebase-applet-config.json       # Web app Firebase project metadata
├── firebase-blueprint.json           # JSON Schema definitions for Firestore collections
├── firestore.rules                   # Hardened Firestore security rules
├── index.html                        # HTML shell and fonts
├── metadata.json                     # App capability metadata
├── package.json                      # NPM scripts and dependencies
├── server.ts                         # Local Express + Vite dev/prod server
├── tsconfig.json                     # TypeScript compiler configuration
├── vercel.json                       # Security headers and SPA rewrite configuration
└── vite.config.ts                    # Vite + React + Tailwind configuration
```

</details>

## Getting Started

**Prerequisites:** Node.js `22+` (tested on `v24.14.1`) and `npm`.

```bash
git clone https://github.com/vashon275/Lumora_AI_chatbot.git
cd Lumora_AI_chatbot
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000` (local fallback NLP works immediately without keys; server-verified `/api/chat` and Firestore require Firebase credentials).

### Environment Variables (`.env.example`)

<details>
<summary>View all 13 environment variables</summary>

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional | Google Gemini API key for server-side generative answers on unmatched queries |
| `FIREBASE_PROJECT_ID` | Required (Server) | Firebase project ID used by `firebase-admin` to verify ID tokens |
| `FIREBASE_CLIENT_EMAIL` | Required (Server) | Firebase service account client email for `firebase-admin` |
| `FIREBASE_PRIVATE_KEY` | Required (Server) | Firebase service account private key (`\n`-escaped in `.env`/Vercel) |
| `ADMIN_UIDS` | Optional | Comma-separated Firebase Auth UIDs permitted to view `/stats` via `/api/me` |
| `VITE_ADMIN_UIDS` | Optional | Client-side mirror of `ADMIN_UIDS` for local Vite dev |
| `VITE_FIREBASE_API_KEY` | Optional | Firebase Web SDK API key (falls back to `firebase-applet-config.json`) |
| `VITE_FIREBASE_AUTH_DOMAIN` | Optional | Firebase Web SDK auth domain for Google popup sign-in |
| `VITE_FIREBASE_PROJECT_ID` | Optional | Firebase Web SDK project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Optional | Firebase Web SDK storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Optional | Firebase Web SDK messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Optional | Firebase Web SDK app ID |
| `VITE_FIREBASE_DATABASE_ID` | Optional | Named Cloud Firestore database ID (uses `(default)` if omitted) |

</details>

## Firebase and Vercel Deployment

<details>
<summary>Step-by-step Firebase setup and Vercel deployment guide</summary>

### Firebase Setup

1. Create or open your project in the Firebase Console and enable **Authentication -> Sign-in method -> Anonymous** and **Google**.
2. Add your local (`localhost`) and production Vercel domain to **Authentication -> Settings -> Authorized domains**.
3. Deploy `firestore.rules` to your Firestore database:
   ```bash
   firebase deploy --only firestore:rules
   ```
4. Grant admin access to `/stats` by adding your Firebase user UID to `ADMIN_UIDS` and creating an `/admins/{uid}` document in Firestore (or setting a custom claim `admin: true`).
5. Generate a Firebase Admin SDK service account key to populate `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.

### Deploy to Vercel

1. Install and authenticate the Vercel CLI (`npm i -g vercel && vercel login`), or import the GitHub repository in the Vercel Dashboard.
2. Link the project (`vercel link`) — Vercel auto-detects Vite (`vite build`, output `dist/`) alongside serverless routes in `api/` and headers/rewrites in `vercel.json`.
3. Add `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `ADMIN_UIDS`, and optional `GEMINI_API_KEY` / `VITE_FIREBASE_*` variables in **Project Settings -> Environment Variables**.
4. Deploy to production:
   ```bash
   vercel deploy --prod --yes
   ```

</details>

## Knowledge Base Guide

<details>
<summary>How to add a Q&A entry in src/lib/knowledgeBase.ts</summary>

Add a `KnowledgeEntry` object to `KNOWLEDGE_BASE` in `src/lib/knowledgeBase.ts`:

```ts
{
  id: 'prog-docker',
  category: 'Programming',
  title: 'Docker & Containers',
  sampleQuestions: ['What is Docker?', 'How do containers work?'],
  phrases: ['what is docker', 'docker container', 'containerization'],
  keywords: ['docker', 'container', 'containers', 'image', 'dockerfile'],
  minKeywordMatches: 1,
  answer:
    '**Docker** packages an application and its dependencies into portable **containers** so software runs consistently across environments.',
}
```

</details>

## Database Schema

<details>
<summary>Firestore collections (firestore.rules & firebase-blueprint.json)</summary>

#### `chat_logs/{logId}` (create-only by owner, admin-only reads)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `userId` | `string` | Must equal `request.auth.uid` |
| `sessionId` | `string` | `1–128` chars matching `^[a-zA-Z0-9_\-]+$` |
| `question` | `string` | `1–300` chars (trimmed & capped client-side) |
| `answer` | `string` | `1–8000` chars |
| `source` | `string` | `'knowledge_base' \| 'gemini' \| 'fallback'` |
| `timestamp` | `string` | ISO-8601 string (`10–40` chars) |

#### `feedback/{feedbackId}` (create-only by owner, admin-only reads)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `userId` | `string` | Must equal `request.auth.uid` |
| `messageId` | `string` | Must match document ID `feedbackId` (`1–128` chars) |
| `question` | `string` | `1–300` chars |
| `answer` | `string` | `1–8000` chars |
| `vote` | `string` | `'up' \| 'down'` |
| `timestamp` | `string` | ISO-8601 string (`10–40` chars) |

#### `unanswered_questions/{questionId}` (monotonic increment, admin-only list)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `question` | `string` | `1–300` chars (immutable after creation) |
| `count` | `integer` | Starts at `1`; updates allow only `existing().count + 1` |
| `lastAsked` | `string` | ISO-8601 string (`10–40` chars) |

> `admins/{adminUid}` allows single-document `get` only by the matching signed-in UID; `test/connection` allows `get` when signed in.

</details>

## Testing

```bash
npm test            # Runs 20 unit tests via tsx --test (node:test + node:assert/strict)
npx tsc --noEmit    # Type checks frontend, shared libraries, and serverless handlers
npx eslint .        # Runs ESLint including @firebase/eslint-plugin-security-rules
npm run build       # Builds the production Vite bundle into dist/
```

| Test Suite | Covered Behavior |
| :--- | :--- |
| `src/lib/nlp.test.ts` | Preprocessing, stop-word removal, exact/fuzzy scoring, 4+ letter typo rules, suggestions, fallback |
| `src/lib/speech.test.ts` | Transcript merging, final vs interim extraction, error formatting, Web Speech constructor lookup |
| `src/lib/rateLimit.test.ts` | 20 req/min sliding window per IP and independent per-UID + per-IP dual rate limiting |
| `src/server/validation.test.ts` | Trimming, `1–500` char message enforcement, `<= 8` turn / `<= 500` char history validation |
| `src/server/auth.test.ts` | Bearer header extraction, mocked `401` / valid UID middleware verification, `ADMIN_UIDS` parsing |

## Limitations and Roadmap

- [x] Deterministic 32-entry NLP engine with Levenshtein typo tolerance and `"Did you mean"` chips
- [x] Optional Google Gemini fallback with prompt-injection guard, `max_output_tokens`, and 8 s timeout
- [x] Firebase Auth (guest + Google), Bearer token verification, dual UID/IP rate limits, and admin-only `/stats`
- [x] Hardened Firestore rules, HTTP security headers (`vercel.json`), and XSS-safe markdown rendering
- [ ] Distributed rate limiting (e.g., Redis) shared across serverless function instances
- [ ] Vector embeddings / semantic search for paraphrases beyond keyword & edit-distance matching
- [ ] Persistent cross-device chat history tied to signed-in Google accounts (currently uses `sessionStorage`)
- [ ] Multi-language stop-words, stemmer, and translated knowledge base entries

## What I Learned

Combining deterministic NLP rules with an LLM fallback keeps routine educational answers instant and zero-cost while preserving open-ended flexibility. Bounding Levenshtein fuzzy matching to words of 4+ characters prevents short technical acronyms from colliding with everyday words, and securing the serverless boundary with Firebase ID tokens, dual UID/IP rate limits, strict schema allowlists, and untrusted-data prompt framing ensures resilience against abuse and prompt injection.

## Changelog

- **17 December 2026:** Added Firebase Authentication (anonymous guest auto-sign-in + Google sign-in), `firebase-admin` Bearer token verification on `/api/chat` and `/api/me`, admin-only `/stats` guard, `1–500` char / `8`-turn input validation, dual UID + IP rate limiting, Gemini prompt-injection & `max_output_tokens` hardening, updated `firestore.rules`, CSP/HSTS/permissions headers in `vercel.json`, and 7 new unit tests (20 total passing).
- **17 December 2026:** Initialized Lumora AI full-stack hybrid chatbot with React 19, Vite 8, Express, 32-entry NLP engine, Web Speech API voice I/O, optional Gemini API fallback, and Firestore analytics.

## Author and License

Built by **[@vashon275](https://github.com/vashon275)**.

No license file is currently specified in this repository.
