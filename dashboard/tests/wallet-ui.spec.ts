import {test, expect} from "@playwright/test";

test.describe("Wallet UI on detail page", () => {
    test("PoC submit panel shows Connect Wallet button when disconnected", async ({page}) => {
        await page.goto("/vuln/01-reentrancy");
        const panel = page.getByTestId("poc-submit");
        await expect(panel).toBeVisible();
        await expect(panel.getByRole("button", {name: /Connect Wallet/i})).toBeVisible();
    });

    test("Clicking Connect Wallet opens the RainbowKit modal", async ({page}) => {
        await page.goto("/vuln/01-reentrancy");
        const connect = page
            .getByTestId("poc-submit")
            .getByRole("button", {name: /Connect Wallet/i});
        await connect.click();
        const modalTitle = page.getByRole("heading", {name: /Connect a Wallet/i});
        await expect(modalTitle).toBeVisible({timeout: 10_000});
        await page.keyboard.press("Escape");
    });
});
