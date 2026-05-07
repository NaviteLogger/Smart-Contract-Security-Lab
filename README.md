# Smart Contract Security Lab

A curated set of intentionally-vulnerable Solidity contracts, each paired with
a Foundry exploit that **proves** the bug, a fixed version, a test that
**proves the fix closes it**, and committed Slither output. A Next.js dashboard
surfaces the catalog and accepts PoC attestations signed via SIWE.

A Sui Move module (`safe_vault.move`) sits beside the Solidity contracts as a
contrast piece: the same withdrawal logic, but where the linear-resource type
system makes the entire bug class structurally impossible.

## Vulnerability classes

| # | Class                                 | Severity  | Why it bites                                                                          |
| - | ------------------------------------- | --------- | ------------------------------------------------------------------------------------- |
| 1 | Reentrancy                            | critical  | External call before state update — attacker callback re-enters and drains.           |
| 2 | Signature replay                      | high      | Digest omits chain id / contract / nonce — same sig works forever.                    |
| 3 | Access control (modifier + tx.origin) | critical  | Missing `onlyOwner` + phishable `tx.origin` check.                                    |
| 4 | Unchecked math underflow              | high      | `unchecked` block re-introduces 0.7-era underflow → infinite balance.                 |
| 5 | Oracle manipulation                   | critical  | Single-block DEX spot price → flash-loan-funded reserve skew → 1000× redemption rate. |

Source for each lives at `contracts/src/<NN>-<slug>/{Vulnerable,Fixed}.sol`.
Tests at `contracts/test/<NN>-<slug>/*.t.sol`.

## What's verified

| Suite                                | Status                                              |
| ------------------------------------ | --------------------------------------------------- |
| `forge test` — `contracts/`          | **16/16 passing** (5 exploits + 5 fixes + fuzz)     |
| `sui move test` — `contracts-sui/`   | **2/2 passing** (round-trip + overdraft abort)      |
| `slither` — committed                | `contracts/findings/*.json`                         |
| `npm run build` — `dashboard/`       | green                                               |
| `npx playwright test` — `dashboard/` | **13/13 passing** UI + catalog API + SIWE PoC flow  |
| `redocly lint dashboard/openapi.yaml` | valid                                              |

## Repo layout

```
contracts/                          Foundry — vulnerable + fixed
  src/01-reentrancy/                Vulnerable.sol + Fixed.sol
  src/02-signature-replay/
  src/03-access-control/
  src/04-unchecked-math/
  test/<NN>-<slug>/<Class>.t.sol    exploit + fix tests
  findings/<NN>-<slug>.json         committed Slither output
  scripts/run-slither.sh            re-run Slither to refresh findings
  slither.config.json
contracts-sui/                      Sui Move resource-safety contrast
  sources/safe_vault.move
  tests/safe_vault_tests.move
dashboard/                          Next.js 14 + wagmi + RainbowKit
  app/page.tsx                      catalog
  app/vuln/[slug]/page.tsx          detail (source, Slither, PoC submit)
  app/api/vulnerabilities/...       catalog API
  app/api/poc/{challenge,submit}    SIWE-based PoC attestation
  components/PocSubmit.tsx
  lib/data.ts                       reads source + findings live from contracts/
  openapi.yaml                      hand-written
  tests/                            Playwright (catalog UI, API, SIWE PoC, wallet UI)
```

## Quickstart

```bash
git clone --recurse-submodules <repo-url>
git submodule update --init --recursive

# 1) Foundry contracts
( cd contracts && forge build && forge test -vv )

# 2) Sui Move contrast
( cd contracts-sui && sui move build && sui move test )

# 3) Refresh Slither findings (optional — they're committed)
( cd contracts && bash scripts/run-slither.sh )

# 4) Dashboard
( cd dashboard && cp .env.example .env.local && npm install && npm run dev )
# Browse http://localhost:3000

# 5) Dashboard E2E
( cd dashboard && npm run test:e2e:install && npm run test:e2e )
```

## PoC attestation flow

Each detail page has a "Sign PoC attestation" panel where a holder of the
exploit reproduction can attest, on-chain-style, that they ran it:

1. **Challenge** — `POST /api/poc/challenge { slug, address }` issues a
   single-use nonce bound to the slug + address (in-memory store).
2. **Sign** — browser builds an EIP-4361 SIWE message with that nonce and
   the user's wallet signs it.
3. **Submit** — `POST /api/poc/submit { slug, message, signature }` parses
   the SIWE message, calls `siwe`'s verifier (which recovers the signer),
   confirms the recovered address matches the address that requested the
   nonce, and records the submission with a UUID.

The Playwright suite drives this flow end-to-end with a real `viem` private
key — the same path a wallet would walk, just without RainbowKit on top.

## Why both sides?

Solidity gives you fast iteration, the largest tooling ecosystem, and the
biggest attack surface. Move gives you a smaller tooling ecosystem and an
attack surface where several Solidity bug classes (reentrancy, double-spend
of a value resource, integer underflow on built-in `Coin`) are
**structurally** impossible — the compiler refuses to typecheck the unsafe
program. The lab's `safe_vault.move` shows the same withdraw mechanic
where the resource model carries the safety guarantee that Solidity's
`nonReentrant` modifier is a runtime patch for.

## License

MIT.
