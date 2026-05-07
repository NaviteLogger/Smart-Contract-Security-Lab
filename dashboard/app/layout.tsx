import type {Metadata} from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
    title: "Smart Contract Security Lab",
    description:
        "Curated vulnerable Solidity contracts, Slither findings, and reproducible PoC transactions.",
};

export default function RootLayout({children}: {children: React.ReactNode}) {
    return (
        <html lang="en">
            <body>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
