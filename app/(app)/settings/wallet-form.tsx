"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateWallet } from "./actions";

export function WalletForm({ initialWallet }: { initialWallet: string }) {
  const router = useRouter();
  const [wallet, setWallet] = useState(initialWallet);
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const res = await updateWallet(wallet);
      if (res.ok) {
        toast.success("Wallet saved — re-importing trades for the new address.");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to save wallet");
      }
    });
  }

  const changed = wallet.trim() !== initialWallet;

  return (
    <div className="space-y-2">
      <Label htmlFor="wallet">Wallet address</Label>
      <Input id="wallet" value={wallet} onChange={(e) => setWallet(e.target.value)} />
      <p className="text-caption text-muted-foreground">
        Changing your wallet clears the current trades and re-imports from the new address.
      </p>
      {changed ? (
        <div className="pt-1">
          <Button onClick={save} disabled={pending} size="sm">
            {pending ? "Saving…" : "Save wallet"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
