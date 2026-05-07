import Link from "next/link";
import {VULNERABILITIES} from "@/lib/data";

const SEVERITY_BADGE: Record<string, string> = {
    critical: "bg-rose-900/40 text-rose-300 border border-rose-800",
    high: "bg-amber-900/40 text-amber-300 border border-amber-800",
    medium: "bg-yellow-900/40 text-yellow-200 border border-yellow-800",
    low: "bg-emerald-900/40 text-emerald-300 border border-emerald-800",
};

export default function Home() {
    return (
        <main className="min-h-screen px-6 py-10 max-w-5xl mx-auto space-y-8">
            <header>
                <h1 className="text-3xl font-semibold tracking-tight">
                    Smart Contract Security Lab
                </h1>
                <p className="mt-2 text-zinc-400">
                    Intentionally vulnerable Solidity contracts, side-by-side with the fix.
                    Foundry tests <span className="mono">prove</span> each exploit and prove
                    the fix closes it. Slither findings are committed in
                    <span className="mono"> contracts/findings/</span>.
                </p>
            </header>

            <ul
                data-testid="vuln-catalog"
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
                {VULNERABILITIES.map((v) => (
                    <li key={v.slug}>
                        <Link
                            href={`/vuln/${v.slug}`}
                            data-testid={`vuln-card-${v.slug}`}
                            className="block rounded-xl border border-zinc-800 bg-zinc-950/80 p-5 hover:border-zinc-700"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <h2 className="text-lg font-semibold">{v.title}</h2>
                                <span
                                    className={`text-xs px-2 py-0.5 rounded ${SEVERITY_BADGE[v.severity]}`}
                                >
                                    {v.severity}
                                </span>
                            </div>
                            <p className="text-sm text-zinc-400">{v.summary}</p>
                        </Link>
                    </li>
                ))}
            </ul>

            <footer className="text-xs text-zinc-500 space-y-1">
                <p>
                    Contracts: <span className="mono">contracts/src/</span>
                </p>
                <p>
                    Tests: <span className="mono">contracts/test/</span> (forge test)
                </p>
                <p>
                    Sui Move resource-safety contrast:{" "}
                    <span className="mono">contracts-sui/sources/safe_vault.move</span>
                </p>
                <p>
                    API spec: <span className="mono">dashboard/openapi.yaml</span>
                </p>
            </footer>
        </main>
    );
}
