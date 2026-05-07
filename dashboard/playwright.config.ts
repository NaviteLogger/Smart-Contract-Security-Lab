import {defineConfig, devices} from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
    testDir: "./tests",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: 1,
    reporter: process.env.CI ? "github" : "list",
    use: {
        baseURL,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
    },
    projects: [
        {
            name: "chromium",
            use: {...devices["Desktop Chrome"]},
        },
    ],
    webServer: {
        command: "npm run dev -- -p 3100",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        stdout: "pipe",
        stderr: "pipe",
        timeout: 120_000,
        env: {
            NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: "demo",
            NEXT_PUBLIC_DEFAULT_CHAIN_ID: "11155111",
        },
    },
});
