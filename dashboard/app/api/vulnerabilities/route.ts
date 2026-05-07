import {NextResponse} from "next/server";
import {VULNERABILITIES} from "@/lib/data";

export async function GET() {
    return NextResponse.json(
        VULNERABILITIES.map(({slug, title, severity, summary}) => ({
            slug,
            title,
            severity,
            summary,
        })),
    );
}
