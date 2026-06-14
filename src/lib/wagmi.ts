import {
  cookieStorage,
  createConfig,
  createStorage,
  http,
} from "wagmi";
import { arcTestnet } from "viem/chains";
import { injected } from "wagmi/connectors";

/**
 * Arc Testnet RPC. Defaults to the primary endpoint verified in Arc docs;
 * override via NEXT_PUBLIC_ARC_RPC_URL (public — see security note in README).
 */
const ARC_RPC_URL =
  process.env.NEXT_PUBLIC_ARC_RPC_URL ?? "https://rpc.testnet.arc.network";

/**
 * wagmi v2 config. A function (not a singleton export) so the App Router can
 * call it both client-side and during SSR to compute cookie initial state.
 */
export function getConfig() {
  return createConfig({
    chains: [arcTestnet],
    connectors: [injected()],
    storage: createStorage({ storage: cookieStorage }),
    ssr: true,
    transports: {
      [arcTestnet.id]: http(ARC_RPC_URL),
    },
  });
}

export const ARC_CHAIN_ID = arcTestnet.id;

declare module "wagmi" {
  interface Register {
    config: ReturnType<typeof getConfig>;
  }
}
