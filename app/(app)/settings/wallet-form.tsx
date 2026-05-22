"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateWallet } from "./actions";

export function WalletForm({ initialWallet }: { initialWallet: string }) {
  const router = useRouter();
  const [wallet, setWallet] = useState(initialWallet);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setStatus(null);
    startTransition(async () => {
      const res = await updateWallet(wallet);
      if (res.ok) {
        setStatus("Saved — re-importing trades for the new wallet.");
        router.refresh();
      } else {
        setStatus(res.error ?? "Failed to save");
      }
    });
  }

  const changed = wallet.trim() !== initialWallet;

  return (
    <div className="space-y-2">
      <Label htmlFor="wallet">Wallet address</Label>
      <Input id="wallet" value={wallet} onChange={(e) => setWallet(e.target.value)} />
      <p className="text-xs text-muted-foreground">
        Changing your wallet clears the current trades and re-imports from the new address.
      </p>
      <div className="flex items-center gap-3 pt-1">
        <Button onClick={save} disabled={pending || !changed} size="sm">
          {pending ? "Saving…" : "Save wallet"}
        </Button>
        {status ? <span className="text-sm text-muted-foreground">{status}</span> : null}
      </div>
    </div>
  );
}
