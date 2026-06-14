/**
 * ERC-8183 "AgenticCommerce" job board on Arc Testnet (chainId 5042002).
 *
 * Verified on-chain before wiring (eth_getCode / ArcScan verified source):
 *  - 0x0747…4583 is an ERC-1967 proxy -> impl 0xa316fd02…51a (ContractName "AgenticCommerce").
 *  - Job lifecycle + role guards taken from the verified source, not assumed:
 *      createJob(provider, evaluator, expiredAt, description, hook) -> jobId   (caller = client)
 *      setBudget(jobId, amount, optParams)   require msg.sender == job.provider, status Open
 *      fund(jobId, optParams)                require msg.sender == job.client, pulls `budget` USDC
 *      submit(jobId, deliverable, optParams) require msg.sender == job.provider, status Funded
 *      complete(jobId, reason, optParams)    require msg.sender == job.evaluator, status Submitted
 *  - complete pays: net = budget − platformFee − evaluatorFee. Live fees are both 0 BP today,
 *    so the provider currently receives the full budget.
 *  - paymentToken = 0x3600…0000 (USDC, 6 decimals) — budgets are parsed/formatted at 6 decimals.
 *    (This is the ERC-20 used for budgets; distinct from Arc's 18-decimal native gas USDC.)
 *
 * reject() and claimRefund() exist on-chain and are included in the ABI for easy future
 * wiring, but are intentionally NOT surfaced in this build's UI.
 */

import { keccak256, toBytes } from "viem";

/** The AgenticCommerce ERC-1967 proxy. Reads/writes target this address. */
export const AGENTIC_COMMERCE_ADDRESS =
  "0x0747EEf0706327138c69792bF28Cd525089e4583" as const;

/** ERC-20 payment token (USDC, 6 decimals) used for job budgets. */
export const PAYMENT_TOKEN_ADDRESS =
  "0x3600000000000000000000000000000000000000" as const;

/** Budget amounts are denominated in this many decimals on-chain. */
export const USDC_DECIMALS = 6;

/**
 * Minimal AgenticCommerce ABI — only the lifecycle/view items the dApp uses,
 * plus reject/claimRefund (unused here) so a later step can wire them without
 * touching this file. getJob's tuple components are named so viem returns a
 * struct-shaped object.
 */
export const agenticCommerceAbi = [
  {
    type: "function",
    name: "createJob",
    stateMutability: "nonpayable",
    inputs: [
      { name: "provider", type: "address" },
      { name: "evaluator", type: "address" },
      { name: "expiredAt", type: "uint256" },
      { name: "description", type: "string" },
      { name: "hook", type: "address" },
    ],
    outputs: [{ name: "jobId", type: "uint256" }],
  },
  {
    type: "function",
    name: "setBudget",
    stateMutability: "nonpayable",
    inputs: [
      { name: "jobId", type: "uint256" },
      { name: "amount", type: "uint256" },
      { name: "optParams", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "fund",
    stateMutability: "nonpayable",
    inputs: [
      { name: "jobId", type: "uint256" },
      { name: "optParams", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "submit",
    stateMutability: "nonpayable",
    inputs: [
      { name: "jobId", type: "uint256" },
      { name: "deliverable", type: "bytes32" },
      { name: "optParams", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "complete",
    stateMutability: "nonpayable",
    inputs: [
      { name: "jobId", type: "uint256" },
      { name: "reason", type: "bytes32" },
      { name: "optParams", type: "bytes" },
    ],
    outputs: [],
  },
  // Present for future wiring — not used by this build's UI.
  {
    type: "function",
    name: "reject",
    stateMutability: "nonpayable",
    inputs: [
      { name: "jobId", type: "uint256" },
      { name: "reason", type: "bytes32" },
      { name: "optParams", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "claimRefund",
    stateMutability: "nonpayable",
    inputs: [{ name: "jobId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "getJob",
    stateMutability: "view",
    inputs: [{ name: "jobId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "id", type: "uint256" },
          { name: "client", type: "address" },
          { name: "provider", type: "address" },
          { name: "evaluator", type: "address" },
          { name: "description", type: "string" },
          { name: "budget", type: "uint256" },
          { name: "expiredAt", type: "uint256" },
          { name: "status", type: "uint8" },
          { name: "hook", type: "address" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "jobCounter",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "event",
    name: "JobCreated",
    inputs: [
      { name: "jobId", type: "uint256", indexed: true },
      { name: "client", type: "address", indexed: true },
      { name: "provider", type: "address", indexed: true },
      { name: "evaluator", type: "address", indexed: false },
      { name: "expiredAt", type: "uint256", indexed: false },
      { name: "hook", type: "address", indexed: false },
    ],
    anonymous: false,
  },
] as const;

export const agenticCommerce = {
  address: AGENTIC_COMMERCE_ADDRESS,
  abi: agenticCommerceAbi,
} as const;

/**
 * The JobCreated event item, reused for getLogs filtering. Indexed directly
 * (not `.find()`) so viem keeps the precise literal type — it is the last
 * entry in agenticCommerceAbi.
 */
export const jobCreatedEvent = agenticCommerceAbi[9];

/** Job struct as returned by getJob. */
export interface Job {
  id: bigint;
  client: `0x${string}`;
  provider: `0x${string}`;
  evaluator: `0x${string}`;
  description: string;
  budget: bigint;
  expiredAt: bigint;
  status: number;
  hook: `0x${string}`;
}

/** JobStatus enum — order matches the verified Solidity source. */
export enum JobStatus {
  Open = 0,
  Funded = 1,
  Submitted = 2,
  Completed = 3,
  Rejected = 4,
  Expired = 5,
}

interface StatusMeta {
  label: string;
  /** Tailwind classes for a small badge, using the app's semantic tokens. */
  badgeClass: string;
}

const STATUS_META: Record<number, StatusMeta> = {
  [JobStatus.Open]: {
    label: "Open",
    badgeClass: "bg-accent/15 text-accent-bright",
  },
  [JobStatus.Funded]: {
    label: "Funded",
    badgeClass: "bg-warning/15 text-warning",
  },
  [JobStatus.Submitted]: {
    label: "Submitted",
    badgeClass: "bg-accent/20 text-accent-bright",
  },
  [JobStatus.Completed]: {
    label: "Completed",
    badgeClass: "bg-success/15 text-success",
  },
  [JobStatus.Rejected]: {
    label: "Rejected",
    badgeClass: "bg-danger/15 text-danger",
  },
  [JobStatus.Expired]: {
    label: "Expired",
    badgeClass: "bg-surface-2 text-faint",
  },
};

export function statusMeta(status: number): StatusMeta {
  return (
    STATUS_META[status] ?? {
      label: `Unknown (${status})`,
      badgeClass: "bg-surface-2 text-faint",
    }
  );
}

/**
 * Coerce free-text input into a bytes32 for `deliverable` / `reason`.
 * A 0x-prefixed 32-byte hex string is used as-is; anything else is hashed so
 * arbitrary-length text always yields a valid bytes32.
 */
export function toBytes32(input: string): `0x${string}` {
  const trimmed = input.trim();
  if (/^0x[0-9a-fA-F]{64}$/.test(trimmed)) return trimmed as `0x${string}`;
  return keccak256(toBytes(trimmed));
}
