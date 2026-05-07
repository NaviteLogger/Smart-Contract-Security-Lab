interface Pending {
    slug: string;
    address: string;
    createdAt: number;
}

interface Submission {
    id: string;
    slug: string;
    address: string;
    at: number;
}

const TTL_MS = 5 * 60_000;

const globalAny = globalThis as unknown as {
    __pocPending?: Map<string, Pending>;
    __pocSubmissions?: Map<string, Submission>;
};

const pending = (globalAny.__pocPending ??= new Map());
const submissions = (globalAny.__pocSubmissions ??= new Map());

export function issueNonce(nonce: string, slug: string, address: string): void {
    pending.set(nonce, {slug, address, createdAt: Date.now()});
}

export function consumeNonce(nonce: string, slug: string, address: string): boolean {
    const p = pending.get(nonce);
    if (!p) return false;
    if (Date.now() - p.createdAt > TTL_MS) {
        pending.delete(nonce);
        return false;
    }
    if (p.slug !== slug || p.address.toLowerCase() !== address.toLowerCase()) {
        return false;
    }
    pending.delete(nonce);
    return true;
}

export function recordSubmission(id: string, slug: string, address: string): void {
    submissions.set(id, {id, slug, address, at: Date.now()});
}

export function getSubmissions(): Submission[] {
    return Array.from(submissions.values()).sort((a, b) => b.at - a.at);
}
