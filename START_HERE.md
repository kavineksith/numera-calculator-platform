# Calculator Platform — Quick Start

This zip contains the complete source code of the Numera Calculator Platform (v1.0.0).

## Setup (3 commands)

```bash
bun install                     # Install dependencies (or: npm install)
cp .env.example .env            # Configure environment
bun run db:push                 # Initialize database (built-in themes seed automatically at server start)
```

## Run

```bash
bun run dev                     # Start dev server on port 3000
```

Open http://localhost:3000 in your browser.

## Verify

```bash
bun run test                    # 166 tests (engine + regression + API contracts — all should pass)
bun run typecheck               # 0 errors expected
bun run lint                    # 0 errors, 0 warnings expected
bun run build                   # Production build must succeed
node tests/security/run.js      # 49 security checks (run against a live instance; see TESTING.md)
curl http://localhost:3000/api/health    # Should return {"status":"ok","version":"1.0.0",...}
```

## What's Included

- 3 calculator modes: Standard, Scientific, Advanced
- Pure-TS math engine with Decimal.js + BigInt precision (166 tests passing)
- 10 built-in themes + custom theme editor (single source of truth, custom themes render)
- History panel with debounced search, filter, sort, star, export/import
- Recovery snapshots (SQLite + localStorage, memory included)
- Image upload with magic-byte validation and storage quota
- Settings (13 categories — every control persisted and consumed)
- Audio + TTS (Web Audio API + speechSynthesis)
- Offline support via service worker + reliable history sync queue
- Security: CSP, class-based rate limiting, Zod validation on every payload, Origin-based CSRF rejection, no eval()
- 49 security checks passing
- Prisma + SQLite with 5 models

## Documentation

See the .md files in this directory:
- README.md - overview
- INSTALLATION.md - full setup
- USER_GUIDE.md - feature walkthrough
- ARCHITECTURE.md - system design
- API_DOCUMENTATION.md - every endpoint
- DATABASE_SCHEMA.md - Prisma models
- SECURITY.md - OWASP controls
- TESTING.md - test coverage
- CONTRIBUTING.md - code style
- CHANGELOG.md - release notes
- V1.0_VERIFICATION_REPORT.md - pre-release audit + remediation evidence

## Tech Stack

Next.js 16 + React 19 + TypeScript 5 + Tailwind CSS 4 + shadcn/ui + Prisma 6 + SQLite + Decimal.js + Zod + Vitest
