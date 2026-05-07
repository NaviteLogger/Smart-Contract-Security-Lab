"use client";

import {ConnectButton} from "@rainbow-me/rainbowkit";
import {useState} from "react";
import {useAccount, useChainId, useSignMessage} from "wagmi";
import {SiweMessage} from "siwe";

export default function PocSubmit({slug}: {slug: string}) {
    const {address, isConnected} = useAccount();
    const chainId = useChainId();
    const {signMessageAsync} = useSignMessage();

    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const [submissionId, setSubmissionId] = useState<string | null>(null);

    const submit = async () => {
        if (!address) return;
        setBusy(true);
        setStatus(null);
        try {
            const challengeRes = await fetch("/api/poc/challenge", {
                method: "POST",
                headers: {"content-type": "application/json"},
                body: JSON.stringify({slug, address}),
            });
            if (!challengeRes.ok) throw new Error(`challenge: ${challengeRes.status}`);
            const {nonce} = (await challengeRes.json()) as {nonce: string};

            const message = new SiweMessage({
                domain: window.location.host,
                address,
                statement: `I attest that I reproduced PoC ${slug} on the Security Lab.`,
                uri: window.location.origin,
                version: "1",
                chainId,
                nonce,
                issuedAt: new Date().toISOString(),
            }).prepareMessage();

            const signature = await signMessageAsync({message});

            setStatus("Submitting attestation…");
            const submitRes = await fetch("/api/poc/submit", {
                method: "POST",
                headers: {"content-type": "application/json"},
                body: JSON.stringify({slug, message, signature}),
            });
            if (!submitRes.ok) {
                const text = await submitRes.text();
                throw new Error(text);
            }
            const {id} = (await submitRes.json()) as {id: string};
            setSubmissionId(id);
            setStatus("Submission accepted ✓");
        } catch (err) {
            setStatus(`Submit failed: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
            setBusy(false);
        }
    };

    return (
        <section
            data-testid="poc-submit"
            className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-3"
        >
            <header className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Sign PoC attestation</h3>
                <ConnectButton chainStatus="icon" showBalance={false} />
            </header>
            {!isConnected && (
                <p className="text-xs text-zinc-400">
                    Connect a wallet to sign an EIP-4361 attestation that you reproduced this
                    exploit locally.
                </p>
            )}
            {isConnected && (
                <button
                    onClick={submit}
                    disabled={busy}
                    data-testid="poc-submit-btn"
                    className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400 px-4 py-2 text-sm font-medium"
                >
                    {busy ? "Signing…" : "Sign and submit"}
                </button>
            )}
            {status && (
                <p className="text-xs text-zinc-400" data-testid="poc-status">
                    {status}
                </p>
            )}
            {submissionId && (
                <p className="text-xs mono break-all" data-testid="poc-submission-id">
                    submission id: {submissionId}
                </p>
            )}
        </section>
    );
}
