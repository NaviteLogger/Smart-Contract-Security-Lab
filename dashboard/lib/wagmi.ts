import {getDefaultConfig} from "@rainbow-me/rainbowkit";
import {sepolia, mainnet} from "wagmi/chains";
import {http} from "wagmi";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo";

export const wagmiConfig = getDefaultConfig({
    appName: "Smart Contract Security Lab",
    projectId,
    chains: [sepolia, mainnet],
    transports: {
        [sepolia.id]: http(),
        [mainnet.id]: http(),
    },
    ssr: true,
});
