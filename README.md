# secureauction_frontend

Next.js 15 (App Router) + React 19 + TypeScript frontend for the Secure Online Auction &
Trust Management Platform. Visual design system: **Option E "Marketplace"** — see
`../docs/09-design-system.md`. Conventions follow `Flomiz_full/flomizfull_frontend`.

## Develop
```bash
cp .env.example .env.local
npm install
npm run dev            # http://localhost:3000  (backend expected on :3001)
```
Design tokens live in `src/app/globals.css` + `tailwind.config.ts`; DM Sans + Playfair
Display load via `next/font`. UI primitives are in `src/components/ui`
(`Button`, `Chip`, `Countdown`, `Icon`); the auction card is in `src/components/auction`.

`npm run api:types` will generate `src/types/api.d.ts` from the backend `openapi.json`
once that endpoint ships (ADR-0011).
