import Link from "next/link";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { NetworkBanner } from "@/components/wallet/NetworkGuard";
import { RegisterForm } from "@/components/agents/RegisterForm";
import { AgentList } from "@/components/agents/AgentList";
import {
  IDENTITY_REGISTRY_ADDRESS,
  REPUTATION_REGISTRY_ADDRESS,
} from "@/lib/contracts";
import { addressUrl, shorten } from "@/lib/arcscan";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <header className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow">Arc Testnet · chain 5042002 · USDC gas</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Arc Agent Hub
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Register and browse{" "}
            <span className="text-text">ERC-8004</span> agents — on-chain
            identity NFTs with on-chain reputation. Step 01: connect a wallet.
          </p>
          <p className="mt-3 text-sm">
            <Link
              href="/jobs"
              className="text-accent-bright hover:underline"
            >
              Open the ERC-8183 job board →
            </Link>
          </p>
        </div>
        <div className="shrink-0">
          <ConnectButton />
        </div>
      </header>

      <div className="mt-6">
        <NetworkBanner />
      </div>

      <main className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[360px_1fr]">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <RegisterForm />
          <RegistryFootnote />
        </div>
        <AgentList />
      </main>
    </div>
  );
}

function RegistryFootnote() {
  return (
    <dl className="mt-4 space-y-2 rounded-xl border border-border bg-surface/40 p-4 text-xs">
      <Row label="IdentityRegistry" address={IDENTITY_REGISTRY_ADDRESS} />
      <Row label="ReputationRegistry" address={REPUTATION_REGISTRY_ADDRESS} />
    </dl>
  );
}

function Row({ label, address }: { label: string; address: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-faint">{label}</dt>
      <dd>
        <a
          href={addressUrl(address)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-muted hover:text-accent-bright"
          title={address}
        >
          {shorten(address)}
        </a>
      </dd>
    </div>
  );
}
