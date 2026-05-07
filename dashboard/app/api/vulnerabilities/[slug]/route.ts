import {NextResponse} from "next/server";
import {readContractFile, readFindings, VULNERABILITIES} from "@/lib/data";

interface Params {
    params: {slug: string};
}

export async function GET(_req: Request, {params}: Params) {
    const vuln = VULNERABILITIES.find((v) => v.slug === params.slug);
    if (!vuln) {
        return NextResponse.json({error: "not found"}, {status: 404});
    }

    const [vulnerableSource, fixedSource, findings] = await Promise.all([
        readContractFile(vuln.vulnerableSource).catch(() => null),
        readContractFile(vuln.fixedSource).catch(() => null),
        readFindings(vuln.findingsFile),
    ]);

    return NextResponse.json({
        ...vuln,
        vulnerableSource,
        fixedSource,
        findings,
    });
}
