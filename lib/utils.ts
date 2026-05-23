import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our Tailwind v4 @theme defines a custom type scale (text-h1…text-micro) and semantic color
// tokens (text-positive, …). tailwind-merge doesn't know these custom utilities, so by default
// it lumped e.g. `text-h3` and `text-negative` into one "text-*" conflict group and dropped the
// size — making PnL render at the base 16px/400 instead of 18px/600. Registering the custom
// tokens in the right class-groups keeps size + color independent. See docs/decisions.md.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["display", "h1", "h2", "h3", "body", "body-sm", "caption", "micro"] },
      ],
      "text-color": [
        {
          text: ["positive", "negative", "positive-strong", "negative-strong", "warning", "brand"],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
