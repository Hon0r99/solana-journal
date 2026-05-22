# Decisions

This file is a running log of non-obvious architectural and product decisions made while
building Solana Trading Journal. The goal is that anyone (including future-us) can
understand *why* the codebase is shaped the way it is, not just *what* it does.

**When to add an entry:** whenever you make a non-obvious choice — picking one approach
over a reasonable alternative, accepting a trade-off, working around a constraint, or
deferring something on purpose. Trivial or self-explanatory choices don't need an entry.

**Format:** newest entries at the top. Each entry:

```
## YYYY-MM-DD — Short title

**Context:** what problem or question prompted the decision.
**Decision:** what we chose.
**Why:** the reasoning and the alternatives we rejected.
**Consequences:** what this makes easier or harder later.
```

---

## 2026-05-23 — Cloudflare adapter: OpenNext (Workers), not next-on-pages

**Context:** the spec listed both `@opennextjs/cloudflare` (OpenNext) and
`@cloudflare/next-on-pages` as options for running Next.js on Cloudflare.
**Decision:** use OpenNext (`@opennextjs/cloudflare`), deploying to Cloudflare Workers
with Workers Static Assets. Build via `opennextjs-cloudflare build`.
**Why:** `@cloudflare/next-on-pages` is in maintenance mode (no new features) and
Cloudflare now officially recommends OpenNext for Next.js. OpenNext supports the Node.js
runtime and clean D1 bindings via `getCloudflareContext()`.
**Consequences:** hosting is Workers, not Pages — a small wording divergence from the spec.
`getCloudflareContext()` is the way to reach the `DB` binding and secrets. Local dev needs
`initOpenNextCloudflareForDev()` in `next.config.ts` and secrets in `.dev.vars`.

## 2026-05-23 — Store numeric amounts/prices as TEXT in D1

**Context:** token amounts, prices, and PnL are financial values; SQLite's only numeric
type is REAL (a 64-bit float), which loses precision.
**Decision:** store all amounts/prices/PnL as `TEXT` in D1; parse to a decimal type at the
edge where math happens. Timestamps are ISO-8601 `TEXT` (UTC).
**Why:** avoid silent float rounding errors in money math.
**Consequences:** code must parse/serialize these fields; row types in `lib/db/schema.ts`
type them as `string`.

## 2026-05-23 — Tailwind v4 + shadcn (zinc base), TypeScript pinned to 5.x

**Context:** scaffolding choices not pinned by the spec.
**Decision:** Tailwind CSS v4 (CSS-first config in `app/globals.css`, no JS config) with
shadcn "new-york" style and `zinc` base color, plus custom `--positive`/`--negative` PnL
tokens. Pin TypeScript to `^5.9` (not the freshly-released v6).
**Why:** Tailwind v4 + shadcn is the current default and matches the neutral/zinc branding.
TypeScript 6.0 shipped after Next 15.5 and broke CSS side-effect import typechecking; 5.x
is the version Next 15 officially supports.
**Consequences:** revisit the TS pin once Next has a release that officially supports v6.
