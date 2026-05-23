// Live product previews for the landing page. These reuse the real product components
// (Card, Badge, StatCard) and replicate the trade-row / form markup with the seeded demo
// dataset, so the marketing visuals are the actual UI — not mockups, not raster screenshots.
// All inert (no links, no client JS): pure presentational server components.
import { ArrowUp, ArrowUpRight, ArrowDownLeft, ChevronDown, Lightbulb } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/dashboard/stat-card";
import { cn } from "@/lib/utils";

// --- shared row (mirrors components/journal/trade-row.tsx, made inert) -------------------
type Side = "Buy" | "Sell";
interface RowProps {
  time: string;
  side: Side;
  token: string;
  swap: string;
  dex: string;
  pnl?: string;
  pnlTone?: "pos" | "neg";
  positionOpened?: boolean;
  note?: string;
  tags?: string[];
  template?: string;
  needsReflection?: boolean;
}

function Row(p: RowProps) {
  const DirIcon = p.side === "Buy" ? ArrowDownLeft : ArrowUpRight;
  return (
    <div className="flex items-start gap-3 px-5 py-4">
      <span className="mt-1.5 flex h-2 w-2 shrink-0 items-center" aria-hidden>
        {p.needsReflection ? (
          <span className="h-2 w-2 rounded-full bg-warning" />
        ) : null}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-caption tabular-nums text-muted-foreground">
            {p.time}
          </span>
          <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
            <DirIcon
              className={cn(
                "h-3.5 w-3.5",
                p.side === "Buy" ? "text-positive" : "text-negative",
              )}
            />
            {p.side}
          </span>
          <span className="font-medium text-foreground">{p.token}</span>
        </div>
        <p className="truncate text-caption tabular-nums text-muted-foreground">
          {p.swap}
          <span className="text-muted-foreground/70"> · {p.dex}</span>
        </p>
        {p.note ? (
          <p className="line-clamp-2 max-w-prose text-body-sm italic text-foreground/80">
            {p.note}
          </p>
        ) : null}
        {p.tags?.length || p.template ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {p.tags?.map((t) => (
              <Badge key={t} variant="tag">
                #{t}
              </Badge>
            ))}
            {p.template ? (
              <span className="text-micro text-muted-foreground">{p.template}</span>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="shrink-0 pl-2 text-right">
        {p.positionOpened ? (
          <span className="text-caption text-muted-foreground">Position opened</span>
        ) : (
          <span
            className={cn(
              "text-h3 font-semibold tabular-nums",
              p.pnlTone === "pos" && "text-positive-strong",
              p.pnlTone === "neg" && "text-negative-strong",
            )}
          >
            {p.pnl}
          </span>
        )}
      </div>
    </div>
  );
}

// --- 1. Dashboard ------------------------------------------------------------------------
export function PreviewDashboard() {
  return (
    <div className="space-y-6 p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-h2 tracking-tight">This week</h3>
          <p className="mt-1 text-caption text-muted-foreground">May 18 – May 24</p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-caption text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-positive" />
          Synced 1h ago
        </span>
      </div>
      <Card className="p-6">
        <p className="text-caption text-muted-foreground">Realized P/L this week</p>
        <p className="mt-2 text-h1 tabular-nums text-positive @sm:text-display">+$2,975.00</p>
        <p className="mt-2 flex items-center gap-1 text-body-sm text-muted-foreground">
          <ArrowUp className="h-3.5 w-3.5" />
          +$2,685.00 vs last week
        </p>
      </Card>
      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Trades this week" value="33" sub="swaps" />
        <StatCard
          label="Journaling rate"
          value="39%"
          sub="13 of 33 journaled"
          accent
        />
      </div>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h4 className="text-h3">Trades needing reflection</h4>
          <Badge variant="warning">26</Badge>
        </div>
        <Card accent className="overflow-hidden p-0">
          <p className="px-5 pt-4 text-body-sm text-muted-foreground">
            Each takes ~30 seconds. Click a trade to start.
          </p>
          <div className="mt-1 divide-y divide-border">
            <Row
              time="11:00"
              side="Sell"
              token="RETARDIO"
              swap="0.6 → 1.5432 SOL"
              dex="raydium"
              pnl="-$100.00"
              pnlTone="neg"
              needsReflection
            />
            <Row
              time="10:00"
              side="Buy"
              token="HARAMBE"
              swap="4.4444 SOL → 0.4"
              dex="orca"
              positionOpened
              needsReflection
            />
            <Row
              time="08:00"
              side="Sell"
              token="WEN"
              swap="22 → 5.3086 SOL"
              dex="pumpfun"
              pnl="+$430.00"
              pnlTone="pos"
              needsReflection
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

// --- 2. Trade reflection (the central artifact) ------------------------------------------
function FieldBox({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-body-sm font-medium text-foreground">{label}</p>
      <div className="rounded-md border border-zinc-300 bg-white px-3 py-2.5 text-body text-foreground">
        {children}
      </div>
    </div>
  );
}

export function PreviewReflection() {
  return (
    <div className="space-y-6 p-5">
      <Card className="p-6">
        <div className="flex flex-col gap-2 @sm:flex-row @sm:items-start @sm:justify-between @sm:gap-3">
          <p className="text-body text-foreground">
            Fri, May 22
            <span className="text-muted-foreground"> · </span>
            <span className="font-mono tabular-nums">14:00 UTC</span>
          </p>
          <div className="@sm:text-right">
            <p className="text-h1 tabular-nums text-positive-strong">+$1,820.00</p>
            <p className="mt-1 text-body-sm tabular-nums text-muted-foreground">
              +11.095 SOL
            </p>
          </div>
        </div>
        <p className="mt-5 text-body text-foreground">
          Sold 3.2 WIF for 17.5 SOL on raydium.
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-body-sm text-muted-foreground">Template</span>
        <span className="inline-flex items-center gap-2 rounded-md border border-zinc-300 bg-white px-3 py-2 text-body-sm font-medium">
          Memecoin Snipe
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </span>
        <Badge variant="tag">#planned</Badge>
        <Badge variant="tag">#snipe</Badge>
      </div>

      <div className="space-y-4">
        <div>
          <h4 className="text-h3">Before the trade</h4>
          <p className="mt-1 text-caption text-muted-foreground">
            Reconstruct your thinking. Be honest.
          </p>
        </div>
        <FieldBox label="Where did you hear about it?">
          Caller group (Mad Apes) — 3rd alert this week that actually had volume.
        </FieldBox>
        <FieldBox label="Why this one (not other launches today)?">
          LP burned, top-10 holders under 18%, clean 1m chart. The other two launches today
          had bundled supply, so I skipped both.
        </FieldBox>
      </div>
    </div>
  );
}

// --- 3. Tag detail (#fomo — patterns) ----------------------------------------------------
function MiniStat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "neg" | "pos";
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-xl font-semibold tabular-nums",
          tone === "neg" && "text-negative",
          tone === "pos" && "text-positive",
        )}
      >
        {value}
      </p>
      {sub ? <p className="mt-1 text-micro text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export function PreviewTag() {
  return (
    <div className="space-y-5 p-5">
      <h3 className="text-h1">#fomo</h3>
      <div className="grid grid-cols-1 gap-3 @lg:grid-cols-3">
        <MiniStat label="Trades tagged" value="7" sub="7 closed" />
        <MiniStat label="Total P/L" value="-$1,625.00" tone="neg" />
        <MiniStat label="Win rate" value="29%" sub="2/7 closed" />
      </div>
      <Card accent className="flex items-start gap-3 p-5">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <p className="text-body-sm text-foreground/80">
          Your <span className="font-medium text-foreground">#fomo</span> trades win{" "}
          <span className="font-medium tabular-nums">29%</span> of the time vs your overall{" "}
          <span className="font-medium tabular-nums">63%</span>. Worth a closer look at this
          pattern.
        </p>
      </Card>
      <Card className="divide-y divide-border p-0">
        <Row
          time="09:00"
          side="Sell"
          token="MICHI"
          swap="4.5 → 1.2346 SOL"
          dex="pumpfun"
          pnl="-$615.00"
          pnlTone="neg"
          note="Lowest conviction of the week and I sized it like my highest. Backwards."
          tags={["fomo"]}
          template="Memecoin Snipe"
        />
        <Row
          time="08:00"
          side="Sell"
          token="SLERF"
          swap="0.9 → 2.2152 SOL"
          dex="jupiter"
          pnl="-$210.00"
          pnlTone="neg"
          note="Revenge trade dressed up as a setup. The size was bigger than usual — that's the tell."
          tags={["fomo", "revenge"]}
          template="Memecoin Snipe"
        />
      </Card>
    </div>
  );
}

// --- 4. Templates ------------------------------------------------------------------------
function TemplateCardMini({
  name,
  desc,
  meta,
}: {
  name: string;
  desc: string;
  meta: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-2">
        <h4 className="min-w-0 text-h3">{name}</h4>
        <Badge variant="neutral" className="shrink-0">
          System
        </Badge>
      </div>
      <p className="mt-2 text-body-sm text-muted-foreground">{desc}</p>
      <p className="mt-3 text-caption text-muted-foreground">{meta}</p>
    </Card>
  );
}

export function PreviewTemplates() {
  return (
    <div className="p-5">
      <h3 className="text-h2 tracking-tight">Templates</h3>
      <p className="mt-1 text-caption text-muted-foreground">Your reflection structures.</p>
      <div className="mt-5 grid grid-cols-1 gap-4 @md:grid-cols-2">
        <TemplateCardMini
          name="Memecoin Snipe"
          desc="For early-stage memecoin entries with conviction-based exits"
          meta="6 pre · 1 post · used by 9 trades"
        />
        <TemplateCardMini
          name="Swing Trade"
          desc="For multi-day positions with defined entry and exit zones"
          meta="6 pre · 2 post · used by 5 trades"
        />
        <TemplateCardMini
          name="DCA / Accumulator"
          desc="For dollar-cost averaging into long-term positions"
          meta="5 pre · 1 post"
        />
        <TemplateCardMini
          name="News Play"
          desc="For trading around catalysts, partnerships, or breaking news"
          meta="6 pre · 1 post · used by 1 trade"
        />
      </div>
    </div>
  );
}

// --- 5. Wallet input (connect) -----------------------------------------------------------
export function PreviewWallet() {
  return (
    <div className="p-6">
      <h3 className="text-h2 tracking-tight">Track your wallet</h3>
      <p className="mt-2 max-w-sm text-body-sm text-muted-foreground">
        Enter your email and Solana wallet address. We&apos;ll email you a magic link to sign
        in — no password needed.
      </p>
      <div className="mt-6 space-y-4">
        <div className="space-y-2">
          <p className="text-body-sm font-medium text-foreground">Email</p>
          <div className="flex h-10 items-center rounded-md border border-zinc-300 bg-white px-3 text-body text-muted-foreground">
            you@example.com
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-body-sm font-medium text-foreground">Solana wallet address</p>
          <div className="flex h-10 items-center rounded-md border border-zinc-300 bg-white px-3 font-mono text-body-sm text-muted-foreground">
            7gLd…AWWM
          </div>
        </div>
        <div className="flex h-10 items-center justify-center rounded-md bg-primary text-body-sm font-medium text-primary-foreground">
          Email me a sign-in link
        </div>
      </div>
      <p className="mt-4 text-caption text-muted-foreground">
        Read-only. We never get the keys to move your funds.
      </p>
    </div>
  );
}

// --- 6. Journal timeline -----------------------------------------------------------------
function DayHeaderMini({
  label,
  meta,
  pnl,
  pnlTone,
}: {
  label: string;
  meta: string;
  pnl: string;
  pnlTone: "pos" | "neg";
}) {
  return (
    <div className="flex items-baseline justify-between border-b border-border bg-zinc-50/95 px-5 py-3">
      <h4 className="text-h3">{label}</h4>
      <div className="flex items-center gap-4 text-caption text-muted-foreground">
        <span>{meta}</span>
        <span
          className={cn(
            "font-medium tabular-nums",
            pnlTone === "pos" ? "text-positive" : "text-negative",
          )}
        >
          {pnl}
        </span>
      </div>
    </div>
  );
}

export function PreviewTimeline() {
  return (
    <div className="space-y-4 p-5">
      <div className="flex items-center gap-2">
        <h3 className="text-h2 tracking-tight">Journal</h3>
      </div>
      <Card className="overflow-hidden p-0">
        <DayHeaderMini label="Today" meta="2/4 journaled" pnl="+$330.00" pnlTone="pos" />
        <div className="divide-y divide-border">
          <Row
            time="14:00"
            side="Sell"
            token="WIF"
            swap="3.2 → 17.5 SOL"
            dex="raydium"
            pnl="+$1,820.00"
            pnlTone="pos"
            note="Took half at 2.2x, trailed the rest to ~3.4x. Plan held the whole way."
            tags={["planned", "snipe"]}
            template="Memecoin Snipe"
          />
          <Row
            time="13:00"
            side="Sell"
            token="MOODENG"
            swap="1.5 → 2.4051 SOL"
            dex="raydium"
            pnl="-$520.00"
            pnlTone="neg"
            note="Bought the local top. No plan, no stop, pure FOMO. Textbook."
            tags={["fomo", "lesson"]}
            template="Memecoin Snipe"
          />
          <Row
            time="07:00"
            side="Buy"
            token="GOAT"
            swap="3.7037 SOL → 1.8"
            dex="raydium"
            positionOpened
            needsReflection
          />
        </div>
      </Card>
    </div>
  );
}
