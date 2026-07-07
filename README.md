# SharpLine

**Autonomous Sports Market Intelligence** for the TxLINE Autonomous Agents track.

SharpLine ingests TxLINE World Cup scores and consensus odds, normalizes events, detects sharp market movement with deterministic rules, explains each signal with Groq when available, persists the full audit trail to Supabase, and measures whether signals were correct over time.

SharpLine is **not a betting app** and does not place wagers. It is a production-style market intelligence agent for analysts, trading desks, data vendors, and hackathon judges who need to see autonomous reasoning from live sports market data.

## Architecture

```text
TxLINE scores + odds streams
→ TypeScript worker
→ deterministic signal engine
→ Groq explanation layer (optional)
→ Supabase tables
→ Next.js SharpLine dashboard
→ signal history + accuracy tracking
```

## TxLINE ingestion

The worker connects to:

- `https://txline.txodds.com/api/scores/stream`
- `https://txline.txodds.com/api/odds/stream`

It also supports demo mode when live matches are unavailable for judging.

## Autonomous strategy rules

The AI never decides. These deterministic rules decide every signal:

- **ALERT**: odds move more than 12% in under 60 seconds with no score event.
- **FADE**: a heavy move reverses within three minutes.
- **FOLLOW**: odds move after a confirmed goal/card.
- **WATCH**: movement is small or noisy.
- Severe consensus shifts can become **FOLLOW** or **ALERT** based on magnitude and speed.

Each signal records signal type, fixture, match, market, previous/current odds, percent change, direction, severity, confidence, reason code, decision, timestamp, and explanation.

## Database schema

SQL lives in `apps/worker/supabase/sharpline-schema.sql` and creates:

- `matches`
- `odds_snapshots`
- `market_signals`
- `signal_resolutions`
- `agent_runs`

## Run locally

```bash
npm install
npm --prefix apps/worker install
npm --prefix apps/web install
cp .env.example .env
```

Run the autonomous worker:

```bash
npm run worker
```

Run the dashboard:

```bash
npm run web
```

Open `/sharpline` in the Next.js app.

## Demo mode

Demo mode is explicit and simulated. It does not pretend to be live.

```bash
npm run demo
```

The demo seeds realistic TxLINE-like odds and score events, triggers at least five signals, runs fallback/Groq explanations, stores local fallback data in `sharpline-demo-db.json`, resolves finished-match signals, and populates the dashboard.

## Environment variables

See `.env.example`.

Required for live mode:

- `TXLINE_API_TOKEN`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Optional:

- `GROQ_API_KEY`
- `GROQ_MODEL`

No OpenAI key is required or used by SharpLine.

## Production readiness

- Structured JSON logs
- Deterministic TypeScript signal engine
- Supabase schema checked into the repo
- Graceful Groq fallback explanations
- Local demo persistence when Supabase is absent
- Clear live/demo separation
- No hardcoded secrets

## Known limitations

- Exact TxLINE snapshot fallback endpoints may vary by competition setup; stream ingestion and demo fallback are implemented now.
- Demo accuracy resolution is heuristic for judging; production resolution should compare each decision against closing odds and final match context.
- This project keeps the existing TAKTIKA app and adds SharpLine at `/sharpline`.

## Hackathon demo script

1. Apply `apps/worker/supabase/sharpline-schema.sql` in Supabase.
2. Set `.env` values from `.env.example`.
3. Run `npm run demo` to guarantee signals during judging.
4. Start the dashboard with `npm run web`.
5. Visit `/sharpline`.
6. Show the pipeline: simulated TxLINE event → signal engine → explanation → persistence → dashboard → accuracy metrics.
