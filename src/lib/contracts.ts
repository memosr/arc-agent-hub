/**
 * ERC-8004 registry addresses and ABIs on Arc Testnet (chainId 5042002).
 *
 * Verified on-chain before wiring:
 *  - IdentityRegistry  -> ERC-721 "AgentIdentity" (AGENT), register(string) => uint256 agentId
 *  - ReputationRegistry -> getSummary(...) view getter present (not events-only)
 *
 * Both are user-supplied addresses that are NOT listed in Arc's official
 * contract-addresses docs; their bytecode was confirmed live at build time.
 */

export const IDENTITY_REGISTRY_ADDRESS =
  "0x8004A818BFB912233c491871b3d84c89A494BD9e" as const;

export const REPUTATION_REGISTRY_ADDRESS =
  "0x8004B663056A597Dffe9eCcC1965A193B7388713" as const;

/**
 * Minimal IdentityRegistry ABI.
 * Only the single-argument `register(string)` overload is declared on purpose
 * (confirmed to exist on-chain), so viem never has to disambiguate overloads.
 */
export const identityRegistryAbi = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [{ name: "tokenURI", type: "string" }],
    outputs: [{ name: "agentId", type: "uint256" }],
  },
  {
    type: "function",
    name: "tokenURI",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "string" }],
  },
  {
    type: "function",
    name: "ownerOf",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "event",
    name: "Transfer",
    inputs: [
      { name: "from", type: "address", indexed: true },
      { name: "to", type: "address", indexed: true },
      { name: "tokenId", type: "uint256", indexed: true },
    ],
    anonymous: false,
  },
] as const;

/**
 * Minimal ReputationRegistry ABI — just the aggregate getter we read for cards.
 * `getSummary(agentId, [], "", "")` returns the all-client, all-tag summary.
 */
export const reputationRegistryAbi = [
  {
    type: "function",
    name: "getSummary",
    stateMutability: "view",
    inputs: [
      { name: "agentId", type: "uint256" },
      { name: "clientAddresses", type: "address[]" },
      { name: "tag1", type: "string" },
      { name: "tag2", type: "string" },
    ],
    outputs: [
      { name: "count", type: "uint64" },
      { name: "summaryValue", type: "int128" },
      { name: "summaryValueDecimals", type: "uint8" },
    ],
  },
] as const;

export const identityRegistry = {
  address: IDENTITY_REGISTRY_ADDRESS,
  abi: identityRegistryAbi,
} as const;

export const reputationRegistry = {
  address: REPUTATION_REGISTRY_ADDRESS,
  abi: reputationRegistryAbi,
} as const;

/** The single Transfer event item, reused for getLogs filtering. */
export const transferEvent = identityRegistryAbi[3];
