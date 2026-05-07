import {test, expect} from "@playwright/test";

const SLUGS = [
    "01-reentrancy",
    "02-signature-replay",
    "03-access-control",
    "04-unchecked-math",
    "05-oracle-manipulation",
];

test.describe("Catalog UI + API", () => {
    test("home page lists all vulnerability classes", async ({page}) => {
        await page.goto("/");
        await expect(page.getByRole("heading", {name: /Smart Contract Security Lab/})).toBeVisible();
        for (const slug of SLUGS) {
            await expect(page.getByTestId(`vuln-card-${slug}`)).toBeVisible();
        }
    });

    test("clicking a card opens the detail page", async ({page}) => {
        await page.goto("/");
        await page.getByTestId("vuln-card-01-reentrancy").click();
        await page.waitForURL(/\/vuln\/01-reentrancy$/, {timeout: 30_000});
        await expect(page.getByRole("heading", {name: /^Reentrancy$/})).toBeVisible();
        await expect(page.getByTestId("attack")).toContainText(/re-enter/i);
        await expect(page.getByTestId("fix")).toContainText(/Checks-Effects-Interactions/i);
    });

    test("detail page renders both source files inline", async ({page}) => {
        await page.goto("/vuln/02-signature-replay");
        await expect(page.getByTestId("vulnerable-source")).toContainText(
            /VulnerableTokenGift/,
        );
        await expect(page.getByTestId("fixed-source")).toContainText(/FixedTokenGift/);
    });

    test("detail page exposes the Slither JSON output", async ({page}) => {
        await page.goto("/vuln/01-reentrancy");
        await expect(page.getByTestId("findings")).toBeVisible();
        await expect(page.getByTestId("findings")).toContainText(/reentrancy-eth|reentrancy/i);
    });

    test("/api/vulnerabilities returns all classes", async ({request}) => {
        const res = await request.get("/api/vulnerabilities");
        expect(res.ok()).toBeTruthy();
        const body = (await res.json()) as Array<{slug: string}>;
        expect(body.map((v) => v.slug).sort()).toEqual(SLUGS.slice().sort());
    });

    test("/api/vulnerabilities/{slug} 404s for unknown slug", async ({request}) => {
        const res = await request.get("/api/vulnerabilities/99-nope");
        expect(res.status()).toBe(404);
    });
});
