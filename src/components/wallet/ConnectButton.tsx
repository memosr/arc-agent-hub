"use client";

import { useEffect, useRef, useState } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  type Connector,
  type CreateConnectorFn,
} from "wagmi";
import { addressUrl, shorten } from "@/lib/arcscan";

/**
 * Dependency-free wallet connect (wagmi connectors only, no RainbowKit).
 * Connected    -> address chip linking to ArcScan + disconnect.
 * Disconnected -> a single "Connect Wallet" button. With one detected wallet it
 * connects directly; with several it opens a small dropdown to pick one.
 */
export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending, variables } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-2">
        <a
          href={addressUrl(address)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-border bg-surface-2 px-3 py-2 font-mono text-sm text-text transition-colors hover:border-border-strong"
          title={address}
        >
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-success align-middle" />
          {shorten(address)}
        </a>
        <button
          type="button"
          onClick={() => disconnect()}
          className="rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:border-danger hover:text-danger"
        >
          Disconnect
        </button>
      </div>
    );
  }

  const injectedConnectors = connectors.filter((c) => c.type === "injected");
  const list =
    injectedConnectors.length > 0 ? injectedConnectors : [...connectors];

  if (list.length === 0) {
    return (
      <span className="text-sm text-muted">
        No browser wallet detected — install MetaMask.
      </span>
    );
  }

  return (
    <WalletPicker
      connectors={list}
      isPending={isPending}
      pendingConnector={variables?.connector}
      onConnect={(connector) => connect({ connector })}
    />
  );
}

interface WalletPickerProps {
  connectors: Connector[];
  isPending: boolean;
  pendingConnector: Connector | CreateConnectorFn | undefined;
  onConnect: (connector: Connector) => void;
}

function WalletPicker({
  connectors,
  isPending,
  pendingConnector,
  onConnect,
}: WalletPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasMultiple = connectors.length > 1;

  // Close the dropdown on outside click or Escape.
  useEffect(() => {
    if (!isOpen) return;

    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const handleClick = () => {
    // A single detected wallet skips the dropdown and connects directly.
    if (!hasMultiple) {
      onConnect(connectors[0]);
      return;
    }
    setIsOpen((open) => !open);
  };

  const handleSelect = (connector: Connector) => {
    setIsOpen(false);
    onConnect(connector);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-haspopup={hasMultiple ? "menu" : undefined}
        aria-expanded={hasMultiple ? isOpen : undefined}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Connecting…" : "Connect Wallet"}
      </button>

      {isOpen && hasMultiple ? (
        <div
          role="menu"
          className="absolute right-0 z-10 mt-2 min-w-[12rem] overflow-hidden rounded-lg border border-border bg-surface shadow-lg"
        >
          {connectors.map((connector) => {
            const isThisPending = isPending && pendingConnector === connector;
            return (
              <button
                key={connector.uid}
                type="button"
                role="menuitem"
                onClick={() => handleSelect(connector)}
                disabled={isPending}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm text-text transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{connector.name}</span>
                {isThisPending ? (
                  <span className="text-xs text-muted">Connecting…</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
