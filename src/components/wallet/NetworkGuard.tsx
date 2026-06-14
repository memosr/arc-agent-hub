"use client";

import { useAccount, useSwitchChain } from "wagmi";
import { ARC_CHAIN_ID } from "@/lib/wagmi";

/** True when a wallet is connected and already on Arc Testnet. */
export function useIsArcNetwork(): {
  isConnected: boolean;
  isArcNetwork: boolean;
} {
  const { isConnected, chainId } = useAccount();
  return { isConnected, isArcNetwork: chainId === ARC_CHAIN_ID };
}

/**
 * Banner shown only when connected to the wrong chain. Offers a one-click
 * switch to Arc Testnet (wallet will prompt to add the chain if unknown).
 */
export function NetworkBanner() {
  const { isConnected, isArcNetwork } = useIsArcNetwork();
  const { switchChain, isPending, error } = useSwitchChain();

  if (!isConnected || isArcNetwork) return null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-warning" />
        <div>
          <p className="text-sm font-medium text-text">Wrong network</p>
          <p className="text-sm text-muted">
            Switch to Arc Testnet (chain {ARC_CHAIN_ID}) to register or read
            agents.
            {error ? (
              <span className="text-danger"> {error.message}</span>
            ) : null}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => switchChain({ chainId: ARC_CHAIN_ID })}
        disabled={isPending}
        className="shrink-0 rounded-lg bg-warning px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isPending ? "Switching…" : "Switch to Arc Testnet"}
      </button>
    </div>
  );
}
