import type { Metadata } from "next";
import {
  Hero,
  Problem,
  HowItWorks,
  Features,
  Audience,
  Pricing,
  Faq,
  FinalCta,
} from "./components/sections";

export const metadata: Metadata = {
  title: "Solana Journal — The reflection-first trading journal for Solana",
  description:
    "Auto-import your Solana swaps, turn every trade into a note, and find the patterns that cost you money. Every trade, a note. Every note, a lesson.",
  openGraph: {
    title: "Solana Journal — Every trade, a note. Every note, a lesson.",
    description:
      "The reflection-first trading journal for Solana. Auto-import your swaps, reflect on every trade, find your edge.",
    type: "website",
  },
};

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Problem />
      <HowItWorks />
      <Features />
      <Audience />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  );
}
