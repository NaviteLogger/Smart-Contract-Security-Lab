import {test, expect} from "@playwright/test";
import {SiweMessage} from "siwe";
import {privateKeyToAccount} from "viem/accounts";

const SIGNER_PK =
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80" as const;

async function signSiwe(opts: {
    nonce: string;
    address: `0x${string}`;
    signMessageAsync: (message: string) => Promise<`0x${string}`>;
}) {
    const message = new SiweMessage({
        domain: "127.0.0.1:3100",
        address: opts.address,
        statement: "I attest that I reproduced PoC 01-reentrancy on the Security Lab.",
        uri: "http://127.0.0.1:3100",
        version: "1",
        chainId: 11155111,
        nonce: opts.nonce,
        issuedAt: new Date().toISOString(),
    }).prepareMessage();
    const signature = await opts.signMessageAsync(message);
    return {message, signature};
}

test.describe("PoC attestation flow", () => {
    test("happy path: challenge → sign → submit → submission id", async ({request}) => {
        const account = privateKeyToAccount(SIGNER_PK);

        const challenge = await request.post("/api/poc/challenge", {
            data: {slug: "01-reentrancy", address: account.address},
        });
        expect(challenge.ok()).toBeTruthy();
        const {nonce} = (await challenge.json()) as {nonce: string};
        expect(nonce.length).toBeGreaterThan(8);

        const {message, signature} = await signSiwe({
            nonce,
            address: account.address,
            signMessageAsync: (m) => account.signMessage({message: m}),
        });

        const submit = await request.post("/api/poc/submit", {
            data: {slug: "01-reentrancy", message, signature},
        });
        expect(submit.ok()).toBeTruthy();
        const body = (await submit.json()) as {id: string; address: string; slug: string};
        expect(body.slug).toBe("01-reentrancy");
        expect(body.address.toLowerCase()).toBe(account.address.toLowerCase());
        expect(body.id.length).toBeGreaterThan(8);
    });

    test("rejects challenge for an unknown slug", async ({request}) => {
        const res = await request.post("/api/poc/challenge", {
            data: {
                slug: "99-not-a-real-vuln",
                address: "0xabc0000000000000000000000000000000000001",
            },
        });
        expect(res.status()).toBe(400);
    });

    test("rejects challenge for a malformed address", async ({request}) => {
        const res = await request.post("/api/poc/challenge", {
            data: {slug: "01-reentrancy", address: "not-an-address"},
        });
        expect(res.status()).toBe(400);
    });

    test("rejects submit with an unknown nonce", async ({request}) => {
        const account = privateKeyToAccount(SIGNER_PK);
        const {message, signature} = await signSiwe({
            nonce: "abcdefghijklmnop",
            address: account.address,
            signMessageAsync: (m) => account.signMessage({message: m}),
        });
        const res = await request.post("/api/poc/submit", {
            data: {slug: "01-reentrancy", message, signature},
        });
        expect(res.status()).toBe(400);
    });

    test("nonce cannot be reused across two submits", async ({request}) => {
        const account = privateKeyToAccount(SIGNER_PK);

        const challenge = await request.post("/api/poc/challenge", {
            data: {slug: "02-signature-replay", address: account.address},
        });
        const {nonce} = (await challenge.json()) as {nonce: string};

        const buildAndSign = async () => {
            const m = new SiweMessage({
                domain: "127.0.0.1:3100",
                address: account.address,
                statement: "I attest that I reproduced PoC 02-signature-replay on the Security Lab.",
                uri: "http://127.0.0.1:3100",
                version: "1",
                chainId: 11155111,
                nonce,
                issuedAt: new Date().toISOString(),
            }).prepareMessage();
            const sig = await account.signMessage({message: m});
            return {m, sig};
        };

        const {m: m1, sig: s1} = await buildAndSign();
        const ok = await request.post("/api/poc/submit", {
            data: {slug: "02-signature-replay", message: m1, signature: s1},
        });
        expect(ok.ok()).toBeTruthy();

        const {m: m2, sig: s2} = await buildAndSign();
        const reuse = await request.post("/api/poc/submit", {
            data: {slug: "02-signature-replay", message: m2, signature: s2},
        });
        expect(reuse.status()).toBe(400);
    });
});
