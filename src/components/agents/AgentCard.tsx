"use client";

import { useState } from "react";
import type { Agent } from "@/hooks/useAgents";
import { addressUrl, shorten } from "@/lib/arcscan";
import { ipfsToHttp } from "@/lib/ipfs";

interface AgentCardProps {
  agent: Agent;
}

export function AgentCard({ agent }: AgentCardProps) {
  const { tokenId, owner, tokenURI, metadata, reputation } = agent;
  const [imageFailed, setImageFailed] = useState(false);

  const imageUrl = metadata?.image ? ipfsToHttp(metadata.image) : null;
  const showImage = imageUrl !== null && !imageFailed;
  const title = metadata?.name ?? `Agent #${tokenId}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface/70 transition-colors hover:border-border-strong">
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mono text-3xl font-bold text-faint">
            #{tokenId.toString()}
          </div>
        )}
        <span className="absolute right-2 top-2 rounded-md bg-bg/80 px-2 py-1 font-mono text-xs text-muted backdrop-blur">
          #{tokenId.toString()}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="truncate text-base font-semibold text-text" title={title}>
            {title}
          </h3>
          {metadata?.role ? (
            <span className="mt-1 inline-block rounded-md bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent-bright">
              {metadata.role}
            </span>
          ) : null}
          {metadata?.description ? (
            <p className="mt-1 line-clamp-2 text-sm text-muted">
              {metadata.description}
            </p>
          ) : (
            <p className="mt-1 break-all font-mono text-xs text-faint" title={tokenURI}>
              {tokenURI || "no tokenURI"}
            </p>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs">
          <a
            href={addressUrl(owner)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-muted hover:text-accent-bright"
            title={owner}
          >
            {shorten(owner)}
          </a>
          <ReputationBadge reputation={reputation} />
        </div>
      </div>
    </article>
  );
}

function ReputationBadge({ reputation }: { reputation: Agent["reputation"] }) {
  if (!reputation || reputation.count === 0n) {
    return <span className="text-faint">No feedback yet</span>;
  }
  return (
    <span className="rounded-md bg-accent/15 px-2 py-1 font-mono text-accent-bright">
      ★ {reputation.value}{" "}
      <span className="text-muted">({reputation.count.toString()})</span>
    </span>
  );
}
