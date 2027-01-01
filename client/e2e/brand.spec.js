import fs from "node:fs";
import { expect, signUp, test } from "./helpers.js";

// Its own address, so the sign-up limit isn't shared with the other tests.
test.use({ extraHTTPHeaders: { "X-Forwarded-For": "10.9.9.5" } });

test("brand studio: create, choose, recolour, export and delete", async ({ page }) => {
  await signUp(page, "Bea");
  await page.goto("/ai/brand");
  await page.getByRole("textbox", { name: "What is the business?" }).fill("Rain barrels");
  await page.getByRole("button", { name: "Create brand kit" }).click();
  await expect(page.getByRole("heading", { name: "Rainkeep" })).toBeVisible();

  await page.getByRole("button", { name: "Dropwise" }).click();
  await page.getByRole("textbox", { name: "Tagline" }).fill("Rain, kept");
  await page.getByLabel("Main colour").fill("#0f766e");
  await page.getByRole("button", { name: "Wave" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Dropwise" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy primary #0f766e" })).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "ZIP" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Dropwise brand kit.zip");
  expect(fs.readFileSync(await file.path()).toString("latin1")).toContain("logo/lockup.svg");

  await page.evaluate(() => (window.print = () => (window.printed = document.querySelector(".print-only").innerText)));
  await page.getByRole("button", { name: "Guide PDF" }).click();
  await expect.poll(() => page.evaluate(() => window.printed)).toContain("Rain, kept");

  await page.getByRole("link", { name: "All brand kits" }).click();
  await page.getByRole("button", { name: "Delete brand kit: Dropwise" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No brand kits yet")).toBeVisible();
  // The deleted row took its button with it; the keyboard stays in the page.
  await expect(page.locator("#content")).toBeFocused();
});
