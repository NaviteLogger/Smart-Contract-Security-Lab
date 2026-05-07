import {NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {VULNERABILITIES} from "@/lib/data";
import {issueNonce} from "@/lib/poc-store";

export async function POST(request: Request) {
    let body: {slug?: string; address?: string};
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({error: "invalid JSON"}, {status: 400});
    }

    const {slug, address} = body;
    if (!slug || !VULNERABILITIES.some((v) => v.slug === slug)) {
        return NextResponse.json({error: "unknown slug"}, {status: 400});
    }
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
        return NextResponse.json({error: "invalid address"}, {status: 400});
    }

    const nonce = randomUUID().replaceAll("-", "");
    issueNonce(nonce, slug, address.toLowerCase());

    return NextResponse.json({nonce});
}
