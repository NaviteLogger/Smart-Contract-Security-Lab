import {NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {SiweMessage} from "siwe";
import {consumeNonce, recordSubmission} from "@/lib/poc-store";

export async function POST(request: Request) {
    let body: {slug?: string; message?: string; signature?: string};
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({error: "invalid JSON"}, {status: 400});
    }

    const {slug, message, signature} = body;
    if (!slug || typeof message !== "string" || typeof signature !== "string") {
        return NextResponse.json({error: "missing fields"}, {status: 400});
    }

    let msg: SiweMessage;
    try {
        msg = new SiweMessage(message);
    } catch (err) {
        return NextResponse.json(
            {error: `bad SIWE message: ${err instanceof Error ? err.message : err}`},
            {status: 400},
        );
    }

    const consumed = consumeNonce(msg.nonce, slug, msg.address.toLowerCase());
    if (!consumed) {
        return NextResponse.json({error: "unknown or expired nonce"}, {status: 400});
    }

    try {
        await msg.verify({signature, nonce: msg.nonce});
    } catch (err) {
        return NextResponse.json(
            {
                error: `verify failed: ${err instanceof Error ? err.message : String(err)}`,
            },
            {status: 400},
        );
    }

    const id = randomUUID();
    recordSubmission(id, slug, msg.address.toLowerCase());

    return NextResponse.json({
        id,
        slug,
        address: msg.address.toLowerCase(),
    });
}
