import Link from "next/link";
import {notFound} from "next/navigation";
import PocSubmit from "@/components/PocSubmit";
import {readContractFile, readFindings, VULNERABILITIES} from "@/lib/data";

interface VulnPageProps {
    params: {slug: string};
}

export default async function VulnPage({params}: VulnPageProps) {
    const vuln = VULNERABILITIES.find((v) => v.slug === params.slug);
    if (!vuln) notFound();

    const [vulnerableSource, fixedSource, findings] = await Promise.all([
        readContractFile(vuln.vulnerableSource).catch(
            () => "// could not load source — run forge build at the repo root",
        ),
        readContractFile(vuln.fixedSource).catch(() => "// could not load source"),
        readFindings(vuln.findingsFile),
    ]);

    return (
        <main className="min-h-screen px-6 py-10 max-w-5xl mx-auto space-y-6">
            <Link href="/" className="text-xs text-zinc-400 hover:text-zinc-200">
                &larr; Back to catalog
            </Link>

            <header>
                <h1 className="text-2xl font-semibold tracking-tight">{vuln.title}</h1>
                <p className="mt-2 text-sm text-zinc-400">{vuln.summary}</p>
            </header>

            <section data-testid="attack" className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-5">
                <h2 className="text-sm font-semibold mb-2 text-rose-300">Attack</h2>
                <p className="text-sm text-zinc-200">{vuln.attack}</p>
            </section>

            <section data-testid="fix" className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-5">
                <h2 className="text-sm font-semibold mb-2 text-emerald-300">Fix</h2>
                <p className="text-sm text-zinc-200">{vuln.fix}</p>
            </section>

            <section data-testid="vulnerable-source">
                <h2 className="text-sm font-semibold mb-2">{vuln.vulnerableSource}</h2>
                <pre className="code">{vulnerableSource}</pre>
            </section>

            <section data-testid="fixed-source">
                <h2 className="text-sm font-semibold mb-2">{vuln.fixedSource}</h2>
                <pre className="code">{fixedSource}</pre>
            </section>

            <section data-testid="findings" className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-5">
                <h2 className="text-sm font-semibold mb-2">Slither output</h2>
                {findings ? (
                    <pre className="code">{JSON.stringify(findings, null, 2).slice(0, 4000)}</pre>
                ) : (
                    <p className="text-xs text-zinc-500">
                        No findings file yet. Run{" "}
                        <span className="mono">contracts/scripts/run-slither.sh</span> from the repo root.
                    </p>
                )}
            </section>

            <PocSubmit slug={vuln.slug} />
        </main>
    );
}
