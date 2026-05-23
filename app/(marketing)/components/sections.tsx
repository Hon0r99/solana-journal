import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  LayoutDashboard,
  Minus,
  NotebookPen,
  Zap,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BrowserFrame } from "./browser-frame";
import {
  PreviewDashboard,
  PreviewReflection,
  PreviewTag,
  PreviewTemplates,
  PreviewTimeline,
  PreviewWallet,
} from "./previews";

// --- shared shells -----------------------------------------------------------------------
function Section({
  id,
  tone = "white",
  wide = false,
  className,
  children,
}: {
  id?: string;
  tone?: "white" | "zinc";
  wide?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-20 px-6 py-16 md:py-24",
        tone === "zinc" ? "bg-zinc-50" : "bg-white",
        className,
      )}
    >
      <div className={cn("mx-auto w-full", wide ? "max-w-6xl" : "max-w-5xl")}>
        {children}
      </div>
    </section>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-caption font-medium uppercase tracking-wide text-zinc-500">
      {children}
    </p>
  );
}

function PrimaryCta({
  href = "/start",
  children,
  size = "lg",
}: {
  href?: string;
  children: ReactNode;
  size?: "default" | "lg";
}) {
  return (
    <Link href={href} className={cn(buttonVariants({ size }))}>
      {children}
    </Link>
  );
}

// --- 1. Hero -----------------------------------------------------------------------------
export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-zinc-100 bg-gradient-to-b from-zinc-50 to-white">
      {/* faint dot grid — restrained presence behind the hero */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.4] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgb(228 228 231) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-6 py-16 md:py-24 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Eyebrow>The reflection-first trading journal for Solana</Eyebrow>
          <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl sm:leading-[1.05]">
            Every trade, a note. Every note, a lesson.
          </h1>
          <p className="mt-6 max-w-xl text-body text-zinc-600 sm:text-lg">
            Connect your wallet. We auto-import your swaps from Jupiter, Raydium, pump.fun and
            more. You add context — your thesis, your lessons, your tags. Find the patterns
            that cost you money. Get better, not just informed.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <PrimaryCta>Start journaling</PrimaryCta>
            <Link
              href="#pricing"
              className="inline-flex items-center gap-1 text-body-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
            >
              View pricing <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-5 text-caption text-zinc-500">
            7-day free trial · No credit card · $10/month or $99/year
          </p>
        </div>
        <div className="lg:col-span-2">
          <BrowserFrame url="app.solanajournal.com/trade" crop>
            <PreviewReflection />
          </BrowserFrame>
        </div>
      </div>
    </section>
  );
}

// --- 2. Problem --------------------------------------------------------------------------
function ProblemCol({
  icon,
  kicker,
  title,
  paras,
  highlight = false,
}: {
  icon: ReactNode;
  kicker: string;
  title: string;
  paras: string[];
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-6",
        highlight
          ? "border-brand/30 bg-brand/[0.03] ring-1 ring-brand/10"
          : "border-zinc-200 bg-white",
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg",
          highlight ? "bg-brand/10 text-brand" : "bg-zinc-100 text-zinc-500",
        )}
      >
        {icon}
      </div>
      <p
        className={cn(
          "mt-4 text-micro font-medium uppercase tracking-wide",
          highlight ? "text-brand" : "text-zinc-400",
        )}
      >
        {kicker}
      </p>
      <h3 className="mt-1 text-h3 text-zinc-900">{title}</h3>
      <div className="mt-3 space-y-2">
        {paras.map((p) => (
          <p key={p} className="text-body-sm text-zinc-600">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
}

export function Problem() {
  return (
    <Section tone="zinc" wide>
      <Eyebrow>The gap</Eyebrow>
      <h2 className="mt-3 max-w-3xl text-h1 text-zinc-900">
        You have a tracker. You don’t have a journal.
      </h2>
      <p className="mt-4 max-w-2xl text-body text-zinc-600">
        Solana traders are drowning in data. Every tool shows your PnL. None of them ask why.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
        <ProblemCol
          icon={<Zap className="h-5 w-5" />}
          kicker="Trading terminals"
          title="Axiom, Photon, GMGN"
          paras={[
            "Built for speed. You execute trades.",
            "Shows you PnL — only on what you traded through them.",
          ]}
        />
        <ProblemCol
          icon={<LayoutDashboard className="h-5 w-5" />}
          kicker="Portfolio dashboards"
          title="Step Finance, Zerion"
          paras={[
            "Built for snapshots. You see what you own.",
            "Shows you balances at a moment in time.",
          ]}
        />
        <ProblemCol
          highlight
          icon={<NotebookPen className="h-5 w-5" />}
          kicker="Solana Journal"
          title="A reflection-first journal"
          paras={[
            "Built for getting better. You learn from every trade.",
            "Notes, theses, lessons, tags. Per trade. Forever.",
          ]}
        />
      </div>
    </Section>
  );
}

// --- 3. How it works ---------------------------------------------------------------------
function Step({
  n,
  title,
  body,
  url,
  children,
}: {
  n: number;
  title: string;
  body: string;
  url: string;
  children: ReactNode;
}) {
  return (
    <div>
      <BrowserFrame url={url} crop className="shadow-sm">
        {children}
      </BrowserFrame>
      <div className="mt-5 flex items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-caption font-semibold text-white tabular-nums">
          {n}
        </span>
        <h3 className="text-h3 text-zinc-900">{title}</h3>
      </div>
      <p className="mt-3 text-body-sm text-zinc-600">{body}</p>
    </div>
  );
}

export function HowItWorks() {
  return (
    <Section wide>
      <Eyebrow>How it works</Eyebrow>
      <h2 className="mt-3 max-w-3xl text-h1 text-zinc-900">
        Three steps from chaos to clarity
      </h2>
      <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
        <Step
          n={1}
          title="Connect your wallet"
          body="Paste your Solana address. We pull your last 30 days of swaps from Jupiter, Raydium, Orca, pump.fun. No signatures, no permissions, read-only."
          url="app.solanajournal.com/start"
        >
          <PreviewWallet />
        </Step>
        <Step
          n={2}
          title="Pick a template"
          body="DCA, snipe, news play, swing — pre-built reflection templates match your style. Or build your own."
          url="app.solanajournal.com/templates"
        >
          <PreviewTemplates />
        </Step>
        <Step
          n={3}
          title="Reflect in 30 seconds"
          body="What was your thesis? What did you learn? Tag the pattern. Find your edge."
          url="app.solanajournal.com/trade"
        >
          <PreviewReflection />
        </Step>
      </div>
      <div className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-3">
        <PrimaryCta>Start journaling</PrimaryCta>
        <Link
          href="#pricing"
          className="inline-flex items-center gap-1 text-body-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
        >
          View pricing <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Section>
  );
}

// --- 4. Features -------------------------------------------------------------------------
function FeatureRow({
  eyebrow,
  title,
  body,
  url,
  reverse = false,
  children,
}: {
  eyebrow: string;
  title: string;
  body: string;
  url: string;
  reverse?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
      <div className={cn(reverse && "lg:order-2")}>
        <BrowserFrame url={url} crop>
          {children}
        </BrowserFrame>
      </div>
      <div className={cn(reverse && "lg:order-1")}>
        <p className="flex items-center gap-2 text-micro font-medium uppercase tracking-wide text-brand">
          {eyebrow}
        </p>
        <h3 className="mt-2 text-h2 text-zinc-900">{title}</h3>
        <p className="mt-4 text-body text-zinc-700">{body}</p>
      </div>
    </div>
  );
}

export function Features() {
  return (
    <Section tone="zinc" wide>
      <Eyebrow>Features</Eyebrow>
      <h2 className="mt-3 max-w-3xl text-h1 text-zinc-900">
        Built for traders who want to compound, not just gamble.
      </h2>
      <div className="mt-14 space-y-16 md:space-y-24">
        <FeatureRow
          eyebrow="Auto-import"
          title="Your real Solana PnL, finally"
          body="FIFO accounting across Jupiter, Raydium, Orca, pump.fun. Token-to-token, SOL pairs, stablecoins. The PnL number you actually want to see — not the one your trading terminal pretends to show."
          url="app.solanajournal.com/dashboard"
        >
          <PreviewDashboard />
        </FeatureRow>
        <FeatureRow
          reverse
          eyebrow="Templates"
          title="Four templates. Or build your own."
          body="Memecoin sniper, DCA accumulator, news play, swing trade. Each template asks the questions that matter for that style. Customize fields, add your own. The structure makes journaling fast — 30 seconds, not 5 minutes."
          url="app.solanajournal.com/templates"
        >
          <PreviewTemplates />
        </FeatureRow>
        <FeatureRow
          eyebrow="Tags & patterns"
          title="Find the trades that cost you money"
          body="Tag #fomo. Tag #revenge. Tag #planned. See your win rate by tag. Find the patterns text alone can’t reveal — and trade fewer of them."
          url="app.solanajournal.com/tags/fomo"
        >
          <PreviewTag />
        </FeatureRow>
        <FeatureRow
          reverse
          eyebrow="Wallet-native"
          title="Trade through any platform. Journal in one place."
          body="Axiom shows Axiom trades. Photon shows Photon trades. Your wallet shows everything. We sync from your wallet — so you see the whole picture, no matter where you click swap."
          url="app.solanajournal.com/journal"
        >
          <PreviewTimeline />
        </FeatureRow>
      </div>
      <div className="mt-16 flex justify-center">
        <PrimaryCta>Start journaling</PrimaryCta>
      </div>
    </Section>
  );
}

// --- 5. Who this is for ------------------------------------------------------------------
const forYou = [
  "You trade Solana actively — at least a few swaps per week",
  "You’ve made the same mistake twice and want to stop",
  "You believe edge comes from process, not luck",
  "You currently track trades in Notion, a spreadsheet, or your head",
  "You’re tired of trading terminals that show PnL but not patterns",
];
const notForYou = [
  "You only hold long-term — no swaps means no journal",
  "You want a portfolio tracker for balances and prices",
  "You trade across many chains — we’re Solana-only for now",
  "You want automated AI to tell you what to trade",
  "You hate writing things down",
];

export function Audience() {
  return (
    <Section>
      <Eyebrow>The fit</Eyebrow>
      <h2 className="mt-3 max-w-3xl text-h1 text-zinc-900">Honest about who this helps.</h2>
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-7">
          <h3 className="text-h3 text-zinc-900">This is for you if…</h3>
          <ul className="mt-5 space-y-3.5">
            {forYou.map((item) => (
              <li key={item} className="flex items-start gap-3 text-body-sm text-zinc-700">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-7">
          <h3 className="text-h3 text-zinc-900">This isn’t for you if…</h3>
          <ul className="mt-5 space-y-3.5">
            {notForYou.map((item) => (
              <li key={item} className="flex items-start gap-3 text-body-sm text-zinc-500">
                <Minus className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

// --- 6. Pricing --------------------------------------------------------------------------
const planFeatures = [
  "Unlimited journal entries",
  "All 4 system templates",
  "Custom templates",
  "Tags and pattern analysis",
  "Auto-sync from your wallet",
  "6 months of history",
  "JSON export",
];

function PriceCard({
  name,
  price,
  cadence,
  badge,
  save,
  recommended = false,
}: {
  name: string;
  price: string;
  cadence: string;
  badge?: string;
  save?: string;
  recommended?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-xl border bg-white p-7",
        recommended ? "border-brand/40 ring-1 ring-brand/20" : "border-zinc-200",
      )}
    >
      {badge ? (
        <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-micro font-medium text-white">
          {badge}
        </span>
      ) : null}
      <p className="text-body-sm font-medium text-zinc-500">{name}</p>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-display tabular-nums text-zinc-900">{price}</span>
        <span className="text-body-sm text-zinc-500">{cadence}</span>
      </div>
      {save ? (
        <p className="mt-1 text-caption font-medium text-positive">{save}</p>
      ) : (
        <p className="mt-1 text-caption text-transparent select-none">placeholder</p>
      )}
      <ul className="mt-6 space-y-3">
        {planFeatures.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-body-sm text-zinc-700">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            {f}
          </li>
        ))}
      </ul>
      <Link
        href="/start"
        className={cn(
          buttonVariants({ variant: recommended ? "default" : "outline" }),
          "mt-7 w-full",
        )}
      >
        Start 7-day free trial
      </Link>
    </div>
  );
}

export function Pricing() {
  return (
    <Section id="pricing" tone="zinc">
      <Eyebrow>Pricing</Eyebrow>
      <h2 className="mt-3 max-w-3xl text-h1 text-zinc-900">
        Simple pricing. Cancel anytime.
      </h2>
      <div className="mx-auto mt-12 grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-2">
        <PriceCard name="Monthly" price="$10" cadence="per month" />
        <PriceCard
          name="Annual"
          price="$99"
          cadence="per year"
          badge="Recommended"
          save="Save $21 vs monthly"
          recommended
        />
      </div>
      <p className="mt-6 text-center text-caption text-zinc-500">
        No credit card required for trial. Cancel from settings in one click.
      </p>
    </Section>
  );
}

// --- 7. FAQ ------------------------------------------------------------------------------
const faqs: { q: string; a: string }[] = [
  {
    q: "Do I need to connect my wallet with my private key?",
    a: "No. We only need your public wallet address. We use it to fetch your transaction history via Helius. We can’t sign transactions, move funds, or access your wallet in any way.",
  },
  {
    q: "How is this different from Axiom or Photon?",
    a: "Axiom and Photon are trading terminals — they show you PnL on trades you execute through them. We show you PnL across all your wallet activity, no matter where you swapped. We’re also a journal, not just a tracker — you reflect on each trade and find your patterns.",
  },
  {
    q: "How is this different from Step Finance or Zerion?",
    a: "Step Finance shut down in February 2026. Generic portfolio dashboards focus on balances and snapshots. Solana Journal focuses on per-trade reflection — every trade becomes a note with your thesis and lesson. Different mental model.",
  },
  {
    q: "How accurate is the PnL calculation?",
    a: "We use FIFO (first in, first out) accounting on SOL-paired and stablecoin-paired swaps. Token-to-token swaps are supported with USD valuation at the time of trade. This matches how most tax authorities calculate crypto PnL. Unrealized PnL on open positions is coming soon.",
  },
  {
    q: "What DEXes are supported?",
    a: "Jupiter (and anything routed through it), Raydium, Orca, pump.fun. If you use Phantom + Jupiter, you’re fully covered.",
  },
  {
    q: "Can I import older history?",
    a: "We sync the last 30 days by default. You can load up to 6 months from settings. Journaling is forward-looking — older trades are useful for context, not for active reflection.",
  },
  {
    q: "Will this support Ethereum, Base, or other chains?",
    a: "Not yet. We’re focused on making this the best journal for Solana traders first. Multi-chain may come later if it doesn’t dilute the product.",
  },
  {
    q: "What happens if I cancel?",
    a: "Your account stays active until the end of your billing period. You can export all your reflections as JSON anytime. We never lock your data behind a subscription.",
  },
  {
    q: "Is my data private?",
    a: "Your wallet address is public on-chain. Your journal notes are yours alone — they’re stored encrypted in our database and never shared. You can export and delete everything from settings.",
  },
  {
    q: "Is there a free version?",
    a: "7-day free trial — no credit card. After that, $10/month or $99/year. We don’t have a permanent free tier because reflection works only with consistent practice, and free users typically don’t form that habit.",
  },
];

export function Faq() {
  return (
    <Section>
      <Eyebrow>FAQ</Eyebrow>
      <h2 className="mt-3 text-h1 text-zinc-900">Questions</h2>
      <div className="mt-10 divide-y divide-zinc-200 border-y border-zinc-200">
        {faqs.map((f) => (
          <details key={f.q} className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-body font-medium text-zinc-900 [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown className="h-5 w-5 shrink-0 text-zinc-400 transition-transform group-open:rotate-180" />
            </summary>
            <p className="max-w-3xl pb-4 text-body-sm leading-relaxed text-zinc-600">
              {f.a}
            </p>
          </details>
        ))}
      </div>
    </Section>
  );
}

// --- 8. Final CTA ------------------------------------------------------------------------
export function FinalCta() {
  return (
    <Section tone="zinc" className="text-center">
      <h2 className="mx-auto max-w-2xl text-h1 text-zinc-900">
        Stop guessing. Start journaling.
      </h2>
      <p className="mx-auto mt-4 max-w-xl text-body text-zinc-600">
        Your real Solana PnL and the patterns behind it — in one place. Free for 7 days.
      </p>
      <div className="mt-9 flex justify-center">
        <PrimaryCta>Start free trial</PrimaryCta>
      </div>
      <p className="mt-5 text-caption text-zinc-500">
        $10/month or $99/year after trial. Cancel anytime.
      </p>
    </Section>
  );
}
