# AI Receptionist SaaS — TODO

> Protocol: read this file at the start of every session; update after every phase. Build one phase at a time, stop after each.

## Phases

- [x] **Phase 1 — Architecture** (2026-07-03) → see `ARCHITECTURE.md`
- [x] **Phase 2 — Monorepo scaffold** (2026-07-03) — npm workspaces, TS strict configs, ESLint 9 flat + Prettier, Zod env validation, pino logging, ApiError/envelope pattern, health endpoint, Next 15 + Tailwind shell. Verified: typecheck ✓, api dev+prod boot ✓, web prod build ✓. Git initialized (no commits yet).
- [x] **Phase 3 — Database design** (2026-07-03) — 9 Mongoose models, fail-closed tenant-scope plugin (AsyncLocalStorage context, `withoutTenantScope()` escape hatch), per-tenant unique indexes, `connectDb` wired into boot. Verified: typecheck ✓, lint ✓, smoke test (in-memory Mongo, 8 isolation checks) ✓.
- [ ] **Phase 4 — Auth & multi-tenancy** — register/login/refresh/logout, JWT middleware, RBAC (owner/staff/superadmin), tenant context
- [ ] **Phase 5 — Core APIs** — CRUD for services/staff/customers/appointments + availability engine (pure, unit-tested)
- [ ] **Phase 6 — Dashboard frontend** — Next.js app: auth pages, dashboard home, bookings calendar, customers, salon settings
- [ ] **Phase 7 — AI voice integration** — Twilio incoming-call webhook, Media Streams WS gateway, OpenAI Realtime session, tool calling (check/book/reschedule/cancel/transfer), transcripts
- [ ] **Phase 8 — Notifications** — WhatsApp confirmations (primary channel for India), BullMQ reminder jobs, cancellation notices
- [ ] **Phase 9 — Billing** — Razorpay subscription plans, minute quotas, webhooks, plan gating
- [ ] **Phase 10 — Admin panel + analytics** — superadmin views, call/booking analytics per salon
- [ ] **Phase 11 — Deployment** — Vercel (web), Railway (api), Atlas, env/docs
- [ ] **Phase 12 — Testing & hardening** — unit/integration tests, load considerations, monitoring, error tracking

## Key decisions (summary — details in ARCHITECTURE.md)

- Voice: OpenAI Realtime behind `VoiceProvider` abstraction (swappable → Sarvam/Deepgram later)
- Multi-tenant: shared DB, `salonId` auto-injected via Mongoose plugin
- Notifications: WhatsApp primary (SMS needs DLT registration in India — later)
- Payments: Razorpay (UPI), not Stripe
- Telephony: Twilio for dev; Exotel/Plivo for Indian numbers in production
- Reminders: BullMQ delayed jobs on Redis (Upstash)
- Tenant model named `Business` with `type` field → future verticals (cafe/clinic/gym/restaurant)

## Session log

- 2026-07-03: Phase 1 complete. Architecture doc written. Next: Phase 2 scaffold.
- 2026-07-03: Phase 2 complete. Monorepo scaffolded + verified end to end. Convention: extensionless relative imports + Bundler moduleResolution everywhere (shared is bundled by consumers; `.js` extensions break Next/webpack). Next: Phase 3 database design.
- 2026-07-03: Phase 3 complete. Smoke run surfaced two fixes: (1) plugin now `$and`s a caller-supplied conflicting `salonId` with the context id (`where()` overwrites same-key conditions — spoofed id now yields empty set as documented); (2) queries must be `.exec()`ed inside `runWithTenant()` (unexecuted Query awaited outside loses the ALS store — plugin fails closed, by design); also `await Model.init()` before relying on unique indexes in tests. Next: Phase 4 auth & multi-tenancy.
