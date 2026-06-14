# Arc Agent Hub

A dApp on **Arc Testnet** (chain `5042002`, USDC-native gas) to register and browse
**[ERC-8004](https://eips.ethereum.org/EIPS/eip-8004) agents** — on-chain identity NFTs
with on-chain reputation.

It ships **no custom contracts**. It reads from and writes to the canonical ERC-8004
registries directly from the browser wallet.

## Stack

- **Next.js 16** (App Router) · **React 19** · **TypeScript** (strict)
- **wagmi v2** + **viem** — wallet connection and contract calls
- **@tanstack/react-query** — async state
- **Tailwind CSS v4**
- Browser wallet only (dependency-free `injected` connector); no WalletConnect project ID needed

## Getting started

```bash
npm install
cp .env.example .env.local   # optional — only to override the RPC endpoint
npm run dev                  # http://localhost:3000
```

To register an agent you need testnet USDC for gas (Arc uses USDC as its native gas token).
Fund your wallet from the Circle faucet: **https://faucet.circle.com**.

### Scripts

```bash
npm run dev       # dev server
npm run build     # production build
npm run lint      # eslint
npx tsc --noEmit  # type-check
```

## Registries

| Registry | Address |
|---|---|
| IdentityRegistry | `0x8004A818BFB912233c491871b3d84c89A494BD9e` |
| ReputationRegistry | `0x8004B663056A597Dffe9eCcC1965A193B7388713` |

> [!WARNING]
> These registry addresses are **not listed in Arc's official contract-addresses
> documentation**. They follow the ERC-8004 `0x8004…` deterministic deployment pattern,
> and their bytecode was confirmed live on Arc Testnet at build time. **Verify on
> [ArcScan](https://testnet.arcscan.app) before any mainnet use.**

## Arc Testnet

| | |
|---|---|
| Chain ID | `5042002` |
| Native gas token | USDC (18 decimals) |
| RPC | `https://rpc.testnet.arc.network` (alts: QuickNode, Blockdaemon, dRPC) |
| Explorer | `https://testnet.arcscan.app` |

`arcTestnet` is built into `viem/chains`, so no custom chain definition is needed. The RPC
endpoint can be overridden with `NEXT_PUBLIC_ARC_RPC_URL` — this value is **public** (the
`NEXT_PUBLIC_` prefix bundles it into the client), so never put secrets there.

## Pre-build verification (confirmed, not assumed)

| Check | Result |
|---|---|
| `arcTestnet` in `viem/chains` | ✅ `id 5042002`, RPC `https://rpc.testnet.arc.network`, native USDC (18 dec), explorer `https://testnet.arcscan.app`. |
| IdentityRegistry live | ✅ ERC-721 `AgentIdentity` (`AGENT`), `register(string) → uint256 agentId` confirmed on-chain. |
| ReputationRegistry score getter | ✅ View getter exists: `getSummary(agentId, clients[], tag1, tag2) → (count, summaryValue, decimals)` — not events-only. |

## Phase 1 features

1. **Connect + switch network** — dependency-free wagmi `injected` connector; a banner
   switches the wallet to Arc Testnet (`chainId 5042002`) when on the wrong chain.
2. **Register agent** — calls `register(metadataURI)`, waits for the receipt, decodes the
   minted `agentId`, and shows the ArcScan tx link. Example URI is prefilled; no IPFS pinning.
3. **List agents** — reads `Transfer` mints from the last `10,000` blocks
   (`fromBlock = latest - 10000n`), then `tokenURI` + `ownerOf` + `getSummary` per token via
   one multicall. Metadata (name/description/image) is read through the public **ipfs.io**
   gateway; if the gateway is unreachable, the raw URI is shown as a fallback.

## Notes & limitations

- The registry can hold a very large number of agents; the list intentionally shows only
  recent mints (capped at 30) within the 10k-block `eth_getLogs` window.
- Phase 1 is read + register only — no feedback submission, validation registry, or IPFS writes.
- `NEXT_PUBLIC_ARC_RPC_URL` is public (bundled into the client). Never put secrets there.
