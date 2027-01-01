import { expect, test } from "@playwright/test";

test("signup and onboarding", async ({ page }) => {
  const email = `user-${Date.now()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Casey");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("Password123");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByRole("heading", { name: "Your profile" })).toBeVisible();
  await page.getByLabel("Name").fill("Casey");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "First monitor" })).toBeVisible();
  await page.getByPlaceholder("Payments API").fill("Health");
  await page.getByPlaceholder("https://api.example.com/health").fill("https://example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Alert preferences" })).toBeVisible();
  await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("monitor create", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("demo@apitracker.app");
  await page.getByLabel("Password").fill("Demo@1234");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.goto("/monitors/new");
  await page.getByLabel("Name").fill("Example Health");
  await page.getByLabel("URL").fill("https://example.com");
  await page.getByRole("button", { name: "Save monitor" }).click();
  await expect(page.getByRole("heading", { name: "Example Health" })).toBeVisible();
});

test("demo dashboard", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("demo@apitracker.app");
  await page.getByLabel("Password").fill("Demo@1234");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Overall uptime")).toBeVisible();
  await expect(page.getByText("p95 latency")).toBeVisible();
  await expect(page.getByText("Payments API", { exact: true })).toBeVisible();
});

test("public status page", async ({ page }) => {
  await page.goto("/status/demo");
  await expect(page.getByRole("heading", { name: "ApiTracker Demo" })).toBeVisible();
  await expect(page.getByText("Payments API", { exact: true })).toBeVisible();
  await expect(page.getByText("Recent incidents")).toBeVisible();
});
