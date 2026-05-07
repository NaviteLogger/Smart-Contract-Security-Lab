import {readFile} from "node:fs/promises";
import path from "node:path";

const CONTRACTS_DIR = path.resolve(process.cwd(), "..", "contracts");

export interface Vulnerability {
    slug: string;
    title: string;
    severity: "critical" | "high" | "medium" | "low";
    summary: string;
    attack: string;
    fix: string;
    vulnerableSource: string;
    fixedSource: string;
    testFile: string;
    findingsFile: string;
}

export const VULNERABILITIES: Vulnerability[] = [
    {
        slug: "01-reentrancy",
        title: "Reentrancy",
        severity: "critical",
        summary:
            "External call before state update lets a callback re-enter and drain a vault.",
        attack:
            "Attacker.attack() deposits 1 ether and calls withdraw(). The vault's call to msg.sender triggers Attacker.receive(), which re-enters withdraw() while balance is still credited. Loops until the vault is empty.",
        fix: "Apply Checks-Effects-Interactions: update state before the external call. Add OpenZeppelin's nonReentrant guard for defence-in-depth.",
        vulnerableSource: "src/01-reentrancy/Vulnerable.sol",
        fixedSource: "src/01-reentrancy/Fixed.sol",
        testFile: "test/01-reentrancy/Reentrancy.t.sol",
        findingsFile: "findings/01-reentrancy.json",
    },
    {
        slug: "02-signature-replay",
        title: "Signature replay",
        severity: "high",
        summary:
            "Digest omits chain id, contract address, and nonce, so a single signature pays out forever and works on any redeployment.",
        attack:
            "Backend signs keccak256(to, amount). Attacker submits the signature to claim() three times in a row, then to a fork or redeployed contract — every call succeeds.",
        fix: "Bind the digest to (to, amount, nonce, block.chainid, address(this)). Track per-recipient nonces in a mapping and increment on use.",
        vulnerableSource: "src/02-signature-replay/Vulnerable.sol",
        fixedSource: "src/02-signature-replay/Fixed.sol",
        testFile: "test/02-signature-replay/SignatureReplay.t.sol",
        findingsFile: "findings/02-signature-replay.json",
    },
    {
        slug: "03-access-control",
        title: "Access control (missing modifier + tx.origin)",
        severity: "critical",
        summary:
            "setAdmin has no auth guard at all, and withdraw uses tx.origin so a phishing contract can drain when the admin clicks 'sign'.",
        attack:
            "Anyone calls setAdmin(self) to take over. Separately, a malicious dApp invoked by the admin's wallet calls treasury.withdraw — tx.origin is still the admin, so the require passes.",
        fix: "Use OpenZeppelin Ownable2Step (transfer is two-step) and gate functions with onlyOwner, which compares against msg.sender — the immediate caller, not the original EOA.",
        vulnerableSource: "src/03-access-control/Vulnerable.sol",
        fixedSource: "src/03-access-control/Fixed.sol",
        testFile: "test/03-access-control/AccessControl.t.sol",
        findingsFile: "findings/03-access-control.json",
    },
    {
        slug: "04-unchecked-math",
        title: "Unchecked math underflow",
        severity: "high",
        summary:
            "An `unchecked` block re-introduces the 0.7-era underflow: withdraw(1 wei) with zero balance wraps balance to 2**256-1.",
        attack:
            "Attacker calls withdraw(1) with no deposit. Inside `unchecked`, balances[attacker] underflows to type(uint256).max, then a follow-up withdraw drains the vault.",
        fix: "Drop the `unchecked` block. Solidity 0.8+ checked subtraction reverts on underflow.",
        vulnerableSource: "src/04-unchecked-math/Vulnerable.sol",
        fixedSource: "src/04-unchecked-math/Fixed.sol",
        testFile: "test/04-unchecked-math/UncheckedMath.t.sol",
        findingsFile: "findings/04-unchecked-math.json",
    },
    {
        slug: "05-oracle-manipulation",
        title: "Oracle manipulation (single-block spot price)",
        severity: "critical",
        summary:
            "Valuation reads single-block spot price from one DEX feed; an attacker who can move reserves for one tx (flash loan) controls the price.",
        attack:
            "Attacker funds a flash loan, swaps into the DEX to skew reserves 1000x, calls redeem at the inflated spot price, drains the treasury, repays the loan.",
        fix: "Bound the spot price against an anchor (Chainlink feed, multi-block TWAP) and revert when the deviation exceeds a tolerance. Anchor + spot must move together within the same block to attack — orders of magnitude harder.",
        vulnerableSource: "src/05-oracle-manipulation/Vulnerable.sol",
        fixedSource: "src/05-oracle-manipulation/Fixed.sol",
        testFile: "test/05-oracle-manipulation/OracleManipulation.t.sol",
        findingsFile: "findings/05-oracle-manipulation.json",
    },
];

export async function readContractFile(rel: string): Promise<string> {
    const abs = path.join(CONTRACTS_DIR, rel);
    return readFile(abs, "utf8");
}

export async function readFindings(rel: string): Promise<unknown> {
    try {
        const abs = path.join(CONTRACTS_DIR, rel);
        const raw = await readFile(abs, "utf8");
        return JSON.parse(raw);
    } catch {
        return null;
    }
}
