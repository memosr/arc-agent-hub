"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRegisterAgent } from "@/hooks/useRegisterAgent";
import { useIsArcNetwork } from "@/components/wallet/NetworkGuard";
import { txUrl } from "@/lib/arcscan";

const EXAMPLE_URI =
  "ipfs://bafkreibdi6623n3xpf7ymk62ckb4bo75o3qemwkpfvp5i25j66itxvsoei";

function isValidUri(uri: string): boolean {
  const v = uri.trim();
  return (
    v.startsWith("ipfs://") ||
    v.startsWith("https://") ||
    v.startsWith("http://")
  );
}

export function RegisterForm() {
  const [uri, setUri] = useState(EXAMPLE_URI);
  const queryClient = useQueryClient();
  const { isConnected, isArcNetwork } = useIsArcNetwork();

  const {
    register,
    reset,
    hash,
    agentId,
    isPending,
    isConfirming,
    isConfirmed,
    error,
  } = useRegisterAgent(() =>
    queryClient.invalidateQueries({ queryKey: ["agents"] }),
  );

  const trimmed = uri.trim();
  const uriValid = isValidUri(trimmed);
  const busy = isPending || isConfirming;
  const canSubmit = isConnected && isArcNetwork && uriValid && !busy;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    register(trimmed);
  };

  return (
    <section className="rounded-2xl border border-border bg-surface/80 p-6 backdrop-blur">
      <p className="eyebrow">Step 02</p>
      <h2 className="mt-1 text-xl font-semibold text-text">Register an agent</h2>
      <p className="mt-1 text-sm text-muted">
        Mints an ERC-8004 identity NFT via{" "}
        <code className="font-mono text-faint">register(metadataURI)</code>. Gas
        is paid in USDC.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <label htmlFor="uri" className="block text-sm font-medium text-muted">
          Metadata URI
        </label>
        <input
          id="uri"
          name="uri"
          value={uri}
          onChange={(e) => setUri(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text placeholder:text-faint focus:border-accent"
          placeholder="ipfs://…"
        />
        {!uriValid && trimmed.length > 0 ? (
          <p className="text-xs text-danger">
            Must start with ipfs:// or https://
          </p>
        ) : (
          <p className="text-xs text-faint">
            Example prefilled. No IPFS pinning — the URI is stored as-is on-chain.
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending
            ? "Confirm in wallet…"
            : isConfirming
              ? "Registering…"
              : "Register agent"}
        </button>
      </form>

      {!isConnected ? (
        <p className="mt-3 text-xs text-muted">Connect a wallet to register.</p>
      ) : !isArcNetwork ? (
        <p className="mt-3 text-xs text-warning">
          Switch to Arc Testnet to register.
        </p>
      ) : null}

      {hash ? (
        <div className="mt-4 rounded-lg border border-border bg-surface-2 p-3 text-sm">
          {isConfirmed ? (
            <p className="font-medium text-success">
              ✓ Registered{agentId !== undefined ? ` — agent #${agentId}` : ""}
            </p>
          ) : (
            <p className="text-muted">Waiting for confirmation…</p>
          )}
          <a
            href={txUrl(hash)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block break-all font-mono text-xs text-accent-bright hover:underline"
          >
            View on ArcScan ↗
          </a>
          {isConfirmed ? (
            <button
              type="button"
              onClick={reset}
              className="mt-2 block text-xs text-faint hover:text-muted"
            >
              Register another
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 break-words text-xs text-danger">
          {error.message.split("\n")[0]}
        </p>
      ) : null}
    </section>
  );
}
