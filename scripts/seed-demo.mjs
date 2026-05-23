// Demo data seed for landing-page screenshots (LOCAL ONLY).
// Emits scripts/seed-demo.sql: wipes the demo user's rows, then inserts a curated set of
// trades, notes, and tags chosen so the dashboard / journal / tag pages look good.
//
// Design: every closed round-trip uses its OWN mint, so FIFO realized P/L for each sell is
// exactly (proceedsUsd - costUsd) regardless of ordering. SOL legs are derived from the USD
// figure and the SOL price at the time, so the engine recomputes the same USD back.
//
// Run:  node scripts/seed-demo.mjs && sqlite3 "$DB" < scripts/seed-demo.sql
import { writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const rand58 = (n) =>
  Array.from({ length: n }, () => B58[Math.floor(Math.random() * B58.length)]).join("");
const sig = () => rand58(64); // tx signature-ish
const mint = () => rand58(44); // SPL mint-ish
const id = () => randomUUID();
const q = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const lamports = (sol) => BigInt(Math.round(sol * 1e9)).toString();
const tokRaw = (qty, dec) => BigInt(Math.round(qty * 10 ** dec)).toString();

const SOL_MINT = "So11111111111111111111111111111111111111112";
const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

// --- demo identity (fixed, so re-runs are idempotent) -----------------------------------
const USER_ID = "demo0001-0000-4000-8000-000000000001";
const WALLET = "DemoVi3wBcz7Ks9rJ2pN4mQ8tF1xH6gAa5sLwYdEeUu"; // not a real on-chain address
const EMAIL = "demo@solanajournal.app";

const DEX = ["pumpfun", "raydium", "jupiter", "orca"];
const dex = (i) => DEX[i % DEX.length];

// Week math: "now" anchored to 2026-05-23 (Fri). Week starts Mon 2026-05-18.
const D = (day, h, m = 0) => `2026-05-${String(day).padStart(2, "0")}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00.000Z`;

// SOL price drifts ~150-162 across the window.
const SOLP = { 11: 148, 12: 150, 13: 151, 14: 149, 15: 152, 18: 154, 19: 156, 20: 153, 21: 158, 22: 160, 23: 162 };

// --- system template field ids (from migrations/0010) -----------------------------------
const T_SNIPE = "sys_memecoin_snipe";
const T_SWING = "sys_swing_trade";
const T_NEWS = "sys_news_play";

// A round-trip: buy on buyDay then (optionally) sell on sellDay. Each has its own mint.
// costUsd / proceedsUsd drive the P/L. note/tags attach to the SELL (closed → counts in tag
// stats). preNote/preTags attach to the BUY when present.
const trips = [
  // ===== this-week #planned (mostly wins) =====
  {
    sym: "WIF", qty: 3.2, buyDay: 20, buyH: 10, sellDay: 22, sellH: 14, dex: 0,
    costUsd: 980, proceedsUsd: 2800, // +1820  — HERO trade
    template: T_SNIPE, tags: ["planned", "snipe"],
    pre: {
      source: "Caller group (Mad Apes) — 3rd alert this week that actually had volume behind it.",
      why_this_one: "LP burned, top-10 holders under 18%, clean 1m chart. The other two launches today had bundled supply, so I skipped both.",
      target_multiplier: 3, hard_stop_pct: 35, max_hold_time: "4 hours", conviction: "4",
    },
    post: { what_went_different: "Ran harder than expected once the CT thread hit. Took half at 2.2x, trailed the rest to ~3.4x. Plan held the whole way — this is the version of me I want to trade like." },
  },
  { sym: "POPCAT", qty: 1.1, buyDay: 19, buyH: 12, sellDay: 21, sellH: 9, dex: 1,
    costUsd: 720, proceedsUsd: 1360, template: T_SWING, tags: ["planned"],
    pre: { setup_type: "pullback", confluence: "Held the 4h trend line on the retest, volume came back in.", target_price: "+90%", stop_loss: "-25%", expected_hold: "few days", risk_reward: "1:3" },
    post: { followed_plan: "yes", lesson: "Patience on the retest paid. I almost chased the first bounce — waiting for the reclaim was the whole edge." } },
  { sym: "GIGA", qty: 0.8, buyDay: 18, buyH: 15, sellDay: 20, sellH: 16, dex: 2,
    costUsd: 540, proceedsUsd: 950, template: T_SWING, tags: ["planned", "signal"],
    pre: { setup_type: "breakout", confluence: "Broke the multi-day range on rising volume.", target_price: "range height projection", stop_loss: "back inside range", expected_hold: "few days", risk_reward: "1:2" },
    post: { followed_plan: "yes", lesson: "Sized correctly for once. Conviction and size finally matched." } },
  { sym: "MEW", qty: 6.0, buyDay: 19, buyH: 8, sellDay: 21, sellH: 18, dex: 3,
    costUsd: 610, proceedsUsd: 915, template: T_SNIPE, tags: ["planned"],
    pre: { source: "Dexscreener trending + a thread I trust.", why_this_one: "Volume profile looked organic, not wash.", target_multiplier: 2, hard_stop_pct: 30, max_hold_time: "1 day", conviction: "3" },
    post: { what_went_different: "Slower than I expected but the thesis was intact, so I held to target instead of bailing on boredom." } },
  { sym: "BONK", qty: 38, buyDay: 20, buyH: 11, sellDay: 22, sellH: 10, dex: 1,
    costUsd: 400, proceedsUsd: 495, template: T_SWING, tags: ["planned"],
    pre: { setup_type: "trend continuation", confluence: "Higher lows intact on the 1h.", target_price: "+30%", stop_loss: "-12%", expected_hold: "1 day", risk_reward: "1:2.5" },
    post: { followed_plan: "partial", lesson: "Took profit a touch early out of nerves. Small win is still a win, but the plan said hold." } },
  { sym: "FWOG", qty: 2.4, buyDay: 18, buyH: 9, sellDay: 19, sellH: 17, dex: 0,
    costUsd: 520, proceedsUsd: 340, template: T_SWING, tags: ["planned", "lesson"], // the 1 planned loss
    pre: { setup_type: "reversal", confluence: "Tried to call a bottom — thin confluence, mostly hope.", target_price: "+60%", stop_loss: "-20%", expected_hold: "few days", risk_reward: "1:3" },
    post: { followed_plan: "no", lesson: "I labelled this 'planned' but it was a reversal guess. Respecting the stop is the only reason it wasn't worse. Reversals need more than one reason." } },

  // ===== this-week #fomo (mostly losses) =====
  { sym: "MOODENG", qty: 1.5, buyDay: 21, buyH: 13, sellDay: 21, sellH: 19, dex: 0,
    costUsd: 900, proceedsUsd: 380, template: T_SNIPE, tags: ["fomo", "lesson"], // -520
    pre: { source: "Saw it 3x on my timeline in 10 minutes and aped.", why_this_one: "Honestly? Did not want to miss it.", target_multiplier: 5, hard_stop_pct: 40, max_hold_time: "1 hour", conviction: "2" },
    post: { what_went_different: "Bought the local top. No plan, no stop, pure FOMO. Sold into the dump out of panic. Textbook." } },
  { sym: "PNUT", qty: 2.0, buyDay: 22, buyH: 11, sellDay: 22, sellH: 15, dex: 2,
    costUsd: 740, proceedsUsd: 400, template: T_SNIPE, tags: ["fomo"], // -340
    pre: { source: "Trending tab.", why_this_one: "It was already up 40% and I wanted in.", target_multiplier: 3, hard_stop_pct: 30, max_hold_time: "2 hours", conviction: "2" },
    post: { what_went_different: "Chased green. Entry was the exit liquidity for everyone earlier than me." } },
  { sym: "SLERF", qty: 0.9, buyDay: 20, buyH: 20, sellDay: 21, sellH: 8, dex: 1,
    costUsd: 560, proceedsUsd: 350, template: T_SNIPE, tags: ["fomo", "revenge"], // -210
    pre: { source: "Right after the MOODENG loss.", why_this_one: "Wanted to win it back, same night.", target_multiplier: 3, hard_stop_pct: 35, max_hold_time: "2 hours", conviction: "2" },
    post: { what_went_different: "Revenge trade dressed up as a setup. The size was bigger than usual — that's the tell." } },
  { sym: "MICHI", qty: 4.5, buyDay: 22, buyH: 16, sellDay: 23, sellH: 9, dex: 3,
    costUsd: 815, proceedsUsd: 200, template: T_SNIPE, tags: ["fomo"], // -615
    pre: { source: "A KOL I do not even follow.", why_this_one: "FOMO, plain.", target_multiplier: 4, hard_stop_pct: 40, max_hold_time: "3 hours", conviction: "1" },
    post: { what_went_different: "Lowest conviction of the week and I sized it like my highest. Backwards." } },
  { sym: "PONKE", qty: 1.3, buyDay: 19, buyH: 14, sellDay: 20, sellH: 12, dex: 0,
    costUsd: 480, proceedsUsd: 600, template: T_SNIPE, tags: ["fomo"], // +120 (a fomo win)
    pre: { source: "Timeline hype.", why_this_one: "Momentum looked real.", target_multiplier: 2, hard_stop_pct: 30, max_hold_time: "2 hours", conviction: "3" },
    post: { what_went_different: "Got lucky — the momentum held. A win, but the process was still FOMO." } },
  { sym: "BILLY", qty: 5.5, buyDay: 18, buyH: 18, sellDay: 19, sellH: 11, dex: 2,
    costUsd: 520, proceedsUsd: 760, template: T_SNIPE, tags: ["fomo"], // +240 (a fomo win)
    pre: { source: "Group chat.", why_this_one: "Everyone was in.", target_multiplier: 3, hard_stop_pct: 35, max_hold_time: "3 hours", conviction: "3" },
    post: { what_went_different: "Worked out, but two FOMO wins do not make it a strategy." } },

  // ===== this-week other journaled (no fomo/planned) =====
  { sym: "MYRO", qty: 7.5, buyDay: 18, buyH: 13, sellDay: 20, sellH: 15, dex: 1,
    costUsd: 690, proceedsUsd: 1570, template: T_NEWS, tags: ["news", "signal"], // +880
    pre: { catalyst: "Exchange listing rumor picking up steam.", external_link_field: "x.com/...", why_reacts: "Listings = new liquidity + attention for a token like this.", edge_timing: "early", target_window: "until listing confirmed or denied", stop_if_disproven: "rumor killed" },
    post: { news_played_out: "Listing got semi-confirmed and I was already positioned. Being early to the rumor, not the news, was the edge." } },

  // ===== this-week unjournaled closed sells (needing reflection) =====
  { sym: "WEN", qty: 22, buyDay: 21, buyH: 10, sellDay: 23, sellH: 8, dex: 3, costUsd: 430, proceedsUsd: 860 }, // +430, no note
  { sym: "RETARDIO", qty: 0.6, buyDay: 22, buyH: 9, sellDay: 23, sellH: 11, dex: 0, costUsd: 350, proceedsUsd: 250 }, // -100, no note

  // ===== open positions this week (Position opened — needing reflection) =====
  { sym: "GOAT", qty: 1.8, buyDay: 23, buyH: 7, sellDay: null, dex: 1, costUsd: 600 },
  { sym: "CHILLGUY", qty: 9.0, buyDay: 22, buyH: 20, sellDay: null, dex: 2, costUsd: 540 },
  { sym: "HARAMBE", qty: 0.4, buyDay: 23, buyH: 10, sellDay: null, dex: 3, costUsd: 720 },

  // ===== last week (for the "vs last week" delta + journal depth) =====
  { sym: "GME", qty: 1.2, buyDay: 12, buyH: 11, sellDay: 14, sellH: 13, dex: 0, costUsd: 500, proceedsUsd: 760,
    template: T_SWING, tags: ["planned"], pre: { setup_type: "breakout", confluence: "Clean breakout.", expected_hold: "few days", risk_reward: "1:2" }, post: { followed_plan: "yes", lesson: "Good entry, good exit." } }, // +260
  { sym: "BODEN", qty: 3.0, buyDay: 13, buyH: 9, sellDay: 15, sellH: 16, dex: 1, costUsd: 450, proceedsUsd: 600 }, // +150
  { sym: "ANALOS", qty: 2.2, buyDay: 11, buyH: 14, sellDay: 12, sellH: 10, dex: 2, costUsd: 700, proceedsUsd: 400,
    template: T_SNIPE, tags: ["fomo"], pre: { source: "FOMO.", why_this_one: "Hype.", conviction: "2" }, post: { what_went_different: "Same mistake, different week." } }, // -300
  { sym: "SC", qty: 1.7, buyDay: 14, buyH: 12, sellDay: 15, sellH: 9, dex: 3, costUsd: 520, proceedsUsd: 700 }, // +180
];

// --- emit SQL ---------------------------------------------------------------------------
const lines = [];
const out = (s) => lines.push(s);
const DEC = 6;

out("-- AUTO-GENERATED by scripts/seed-demo.mjs — local demo data for screenshots.");
out("BEGIN TRANSACTION;");
// idempotent wipe of the demo user
out(`DELETE FROM trade_note_tags WHERE note_id IN (SELECT id FROM trade_notes WHERE user_id = ${q(USER_ID)});`);
out(`DELETE FROM trade_notes WHERE user_id = ${q(USER_ID)};`);
out(`DELETE FROM tags WHERE user_id = ${q(USER_ID)};`);
out(`DELETE FROM trades WHERE user_id = ${q(USER_ID)};`);
out(`DELETE FROM positions WHERE user_id = ${q(USER_ID)};`);
out(`DELETE FROM sessions WHERE user_id = ${q(USER_ID)};`);
out(`DELETE FROM sync_jobs WHERE wallet_address = ${q(WALLET)};`);
out(`DELETE FROM users WHERE id = ${q(USER_ID)};`);

// user (trial active, onboarding complete, memecoin sniper)
out(
  `INSERT INTO users (id, email, wallet_address, subscription_status, subscription_type, stripe_customer_id, trial_ends_at, subscription_ends_at, trading_style, onboarding_completed_at, created_at, updated_at) VALUES (${q(USER_ID)}, ${q(EMAIL)}, ${q(WALLET)}, 'trial', NULL, NULL, '2026-06-15T00:00:00.000Z', NULL, 'memecoin_sniper', '2026-05-10T12:00:00.000Z', '2026-05-10T12:00:00.000Z', '2026-05-23T12:00:00.000Z');`,
);
out(
  `INSERT INTO sync_jobs (id, wallet_address, last_signature, last_synced_at, status, window_days) VALUES (${q(id())}, ${q(WALLET)}, ${q(sig())}, '2026-05-23T12:05:00.000Z', 'completed', 30);`,
);

// tags (per-user). System-suggested flag for the canonical list.
const tagNames = ["planned", "fomo", "revenge", "snipe", "lesson", "news", "signal", "panic-sell", "diamond-hands", "dca"];
const suggested = new Set(["planned", "fomo", "revenge", "dca", "news", "signal", "panic-sell", "diamond-hands", "snipe", "lesson"]);
const tagId = {};
for (const name of tagNames) {
  tagId[name] = id();
  out(`INSERT INTO tags (id, user_id, name, color, is_system_suggested, created_at) VALUES (${q(tagId[name])}, ${q(USER_ID)}, ${q(name)}, NULL, ${suggested.has(name) ? 1 : 0}, '2026-05-10T12:00:00.000Z');`);
}

const insTrade = (t) => {
  out(
    `INSERT INTO trades (id, user_id, wallet_address, transaction_signature, block_time, dex, token_in_mint, token_in_symbol, token_in_amount, token_in_decimals, token_out_mint, token_out_symbol, token_out_amount, token_out_decimals, sol_price_usd_at_time, raw_data, note, created_at, note_id, template_id, has_note) VALUES (` +
      [q(t.id), q(USER_ID), q(WALLET), q(t.signature), q(t.block_time), q(t.dex), q(t.tin_m), q(t.tin_s), q(t.tin_a), t.tin_d, q(t.tout_m), q(t.tout_s), q(t.tout_a), t.tout_d, q(t.solp), "NULL", "NULL", q(t.block_time), q(t.note_id), q(t.template_id), t.has_note].join(", ") +
      ");",
  );
};
const insNote = (n) => {
  out(
    `INSERT INTO trade_notes (id, user_id, trade_id, template_id, pre_trade_data, post_trade_data, screenshot_url, external_link, created_at, updated_at) VALUES (` +
      [q(n.id), q(USER_ID), q(n.trade_id), q(n.template_id), q(JSON.stringify(n.pre)), q(JSON.stringify(n.post)), "NULL", "NULL", q(n.created_at), q(n.created_at)].join(", ") +
      ");",
  );
  for (const tg of n.tags) out(`INSERT INTO trade_note_tags (note_id, tag_id) VALUES (${q(n.id)}, ${q(tagId[tg])});`);
};

// build trades from trips + verify P/L
let pnlThisWeek = 0, pnlLastWeek = 0, tradesThisWeek = 0, journaledThisWeek = 0;
const tagAgg = {};
const isThisWeek = (day) => day >= 18;

for (const trip of trips) {
  const m = mint();
  const buyP = SOLP[trip.buyDay];
  const solIn = trip.costUsd / buyP;
  // BUY: SOL -> TOKEN
  const buy = {
    id: id(), signature: sig(), block_time: D(trip.buyDay, trip.buyH, trip.buyM ?? 0), dex: dex(trip.dex),
    tin_m: SOL_MINT, tin_s: "SOL", tin_a: lamports(solIn), tin_d: 9,
    tout_m: m, tout_s: trip.sym, tout_a: tokRaw(trip.qty, DEC), tout_d: DEC,
    solp: buyP.toFixed(2), note_id: null, template_id: null, has_note: 0,
  };
  // optional pre-note on the buy
  if (trip.preNote) {
    const nId = id();
    buy.note_id = nId; buy.template_id = trip.preTemplate; buy.has_note = 1;
    insTrade(buy);
    insNote({ id: nId, trade_id: buy.id, template_id: trip.preTemplate, pre: trip.preNote, post: {}, tags: trip.preTags ?? [], created_at: buy.block_time });
  } else {
    insTrade(buy);
  }
  if (isThisWeek(trip.buyDay)) { tradesThisWeek++; if (buy.has_note) journaledThisWeek++; }

  if (trip.sellDay) {
    const sellP = SOLP[trip.sellDay];
    const solOut = trip.proceedsUsd / sellP;
    const pnl = trip.proceedsUsd - trip.costUsd;
    const sell = {
      id: id(), signature: sig(), block_time: D(trip.sellDay, trip.sellH, trip.sellM ?? 0), dex: dex(trip.dex + 1),
      tin_m: m, tin_s: trip.sym, tin_a: tokRaw(trip.qty, DEC), tin_d: DEC,
      tout_m: SOL_MINT, tout_s: "SOL", tout_a: lamports(solOut), tout_d: 9,
      solp: sellP.toFixed(2), note_id: null, template_id: null, has_note: 0,
    };
    if (trip.template) {
      const nId = id();
      sell.note_id = nId; sell.template_id = trip.template; sell.has_note = 1;
      insTrade(sell);
      insNote({ id: nId, trade_id: sell.id, template_id: trip.template, pre: trip.pre ?? {}, post: trip.post ?? {}, tags: trip.tags ?? [], created_at: sell.block_time });
    } else {
      insTrade(sell);
    }
    // verification accounting
    if (isThisWeek(trip.sellDay)) { pnlThisWeek += pnl; tradesThisWeek++; if (sell.has_note) journaledThisWeek++; }
    else { pnlLastWeek += pnl; }
    for (const tg of trip.tags ?? []) {
      tagAgg[tg] ??= { closed: 0, wins: 0, pnl: 0 };
      tagAgg[tg].closed++; if (pnl > 0) tagAgg[tg].wins++; tagAgg[tg].pnl += pnl;
    }
  }
}

out("COMMIT;");
writeFileSync(new URL("./seed-demo.sql", import.meta.url), lines.join("\n") + "\n");

// --- verification summary ----------------------------------------------------------------
const closedAll = Object.values(tagAgg);
console.log("Seed written → scripts/seed-demo.sql");
console.log(`Demo user: ${EMAIL}  id=${USER_ID}`);
console.log(`This week:  P/L $${pnlThisWeek.toFixed(0)}  trades ${tradesThisWeek}  journaled ${journaledThisWeek}  rate ${Math.round((journaledThisWeek / tradesThisWeek) * 100)}%`);
console.log(`Last week:  P/L $${pnlLastWeek.toFixed(0)}   delta vs last $${(pnlThisWeek - pnlLastWeek).toFixed(0)}`);
console.log("Tag stats (closed/wins/pnl):");
for (const [k, v] of Object.entries(tagAgg))
  console.log(`  #${k.padEnd(14)} ${v.closed} closed  ${v.wins} wins  win ${Math.round((v.wins / v.closed) * 100)}%  $${v.pnl.toFixed(0)}`);
