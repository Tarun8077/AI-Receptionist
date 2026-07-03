# AI Receptionist SaaS — Architecture

> Phase 1 deliverable. This is the source of truth for system design decisions.
> Product: AI voice receptionist for salons in India (multi-vertical later: cafes, clinics, gyms, restaurants).

## 1. System Overview

Three runtime services, one monorepo:

| Service | Role | Hosting |
|---|---|---|
| `apps/web` — Next.js | Salon owner dashboard, admin panel, marketing site | Vercel |
| `apps/api` — Express (TS) | REST API, auth, bookings, billing, webhooks | Railway/Render (always-on) |
| Voice Gateway (module inside `apps/api`) | WebSocket bridge: Twilio Media Streams ⇄ OpenAI Realtime | Railway/Render — **cannot be serverless** (persistent WS) |

Voice Gateway lives in the same Node process as the API initially (module-separated, splittable into its own deployment when call volume demands it).

### Data & infra
- **MongoDB Atlas** — primary store, shared collections with `salonId` tenant key
- **Redis (Upstash) + BullMQ** — delayed jobs for reminders, retries, notification queue
- **Twilio** — Voice (dev/demo number), WhatsApp, SMS. Exotel/Plivo planned for Indian production numbers
- **OpenAI Realtime API** — speech-to-speech AI, behind a `VoiceProvider` abstraction
- **Razorpay** — subscriptions (India: UPI/cards/netbanking; Stripe not viable)

## 2. Key Decisions

### D1 — Voice AI: OpenAI Realtime behind an abstraction
- Chosen for best latency (~500ms) and natural Hinglish; fastest path to a compelling demo.
- `VoiceProvider` interface keeps it swappable → future options: Deepgram+LLM+TTS pipeline (cheaper), Sarvam AI (best Hindi).
- Rejected: Vapi/Retell/ElevenLabs Agents — product would be a thin wrapper on someone else's platform.
- Cost awareness: Realtime ≈ ₹8–20/min → factors into subscription plan design (minute quotas per plan).

### D2 — Multi-tenancy: shared DB + `salonId` on every document
- Industry standard for SaaS at this scale. DB-per-tenant rejected (ops burden).
- Enforcement: Mongoose plugin auto-injects `salonId` from JWT context into every query — isolation by construction.
- Call routing: each salon has a dedicated phone number → webhook looks up number → resolves `salonId` → AI system prompt built from that salon's data.
- Future verticals: tenant model is `Business`-shaped with `type: 'salon' | 'clinic' | ...` + per-vertical config.

### D3 — India realities
- Twilio Indian numbers: regulatory friction → dev on US/intl number, integrate Exotel/Plivo for production Indian numbers.
- SMS requires DLT registration (TRAI) → **WhatsApp is the primary notification channel** (no DLT, India is WhatsApp-first). SMS added later as fallback.
- Payments: Razorpay Subscriptions (UPI support matters for salon owners).

### D4 — Reminders: BullMQ delayed jobs (not cron polling)
- Booking created/rescheduled/cancelled → reminder jobs created/updated/removed atomically.
- Persistent across restarts, retries with backoff, no double-sends across instances.

### D5 — TypeScript monorepo (npm workspaces)
- `packages/shared`: types + Zod schemas + constants shared by web and api → contracts can't drift.
- No Turborepo/Nx yet — added only if build times demand it.

### D6 — Availability engine is core IP
- Pure function: salon hours − staff schedules − existing appointments − service duration − buffers ⇒ slots.
- No DB calls inside; heavily unit-tested; single source of truth used by both dashboard and AI `check_availability` tool.
- Double-booking = lost salon trust = churn. This gets the most tests in the codebase.

## 3. Call Flow

1. Customer calls salon number → Twilio webhook `POST /voice/incoming`.
2. Lookup salon by called number → respond with TwiML opening a bidirectional Media Stream to Voice Gateway.
3. Gateway opens OpenAI Realtime session; system prompt = salon's live data (services, prices, hours, staff, offers, language) + tool definitions.
4. AI converses (English/Hinglish); emits function calls:
   `check_availability` · `book_appointment` · `reschedule_appointment` · `cancel_appointment` · `transfer_to_owner`
5. Tools execute against Core API (tenant-scoped). Booking → save appointment → queue WhatsApp confirmation → schedule reminder job.
6. Transcript + call metadata persisted → conversation history + analytics.
7. Fallback: `transfer_to_owner` → TwiML `<Dial>` to owner's mobile.

## 4. Security Baseline

- JWT: access 15min + refresh 7d (httpOnly cookie); bcrypt cost 12
- Tenant isolation at data layer (D2 plugin)
- Twilio webhook signature validation; Razorpay webhook HMAC verification
- Zod validation on all inputs; rate limiting; helmet; strict CORS
- Roles: `owner`, `staff` (tenant-level), `superadmin` (platform-level)

## 5. Roadmap

1. ✅ Architecture (this doc)
2. Monorepo scaffold — workspaces, tsconfig, lint, env handling
3. Database design — Mongoose schemas, tenant plugin, indexes
4. Auth & multi-tenancy — register/login/refresh, JWT middleware, RBAC
5. Core APIs — salons, services, staff, customers, appointments, availability engine
6. Dashboard frontend — auth, bookings calendar, customers, settings
7. AI voice integration — Twilio webhooks, Media Streams gateway, Realtime, tools
8. Notifications — WhatsApp confirmations, BullMQ reminders
9. Billing — Razorpay plans, quotas, webhooks
10. Admin panel + analytics
11. Deployment — Vercel + Railway + Atlas
12. Testing & production hardening
