import { expect, signUp, test } from "./helpers.js";

// Its own address, so the sign-up limit isn't shared with the other tests.
test.use({ extraHTTPHeaders: { "X-Forwarded-For": "10.9.9.4" } });

test("all work: group items from different tools, filter them and delete the group", async ({ page }) => {
  await signUp(page, "Noor");
  await page.goto("/ai/presentations");
  await page.getByRole("button", { name: "Start blank" }).click();
  await expect(page.getByRole("textbox", { name: "Presentation title" })).toBeVisible();
  await page.goto("/ai/brand");
  await page.getByRole("button", { name: "Start blank" }).click();
  await expect(page.getByRole("heading", { name: "Untitled brand" })).toBeVisible();

  await page.goto("/ai/projects");
  await page.getByRole("link", { name: "All work" }).click();
  await page.getByRole("textbox", { name: "New project name" }).fill("Launch");
  await page.getByRole("button", { name: "Create" }).click();
  await page.getByRole("combobox", { name: "Project for Untitled presentation" }).selectOption({ label: "Launch" });
  await expect(page.getByRole("button", { name: "Launch (1)" })).toBeVisible();

  await page.getByRole("button", { name: "Launch (1)" }).click();
  await expect(page.getByRole("link", { name: /Untitled brand/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Rename" }).click();
  await page.getByRole("textbox", { name: "Project name", exact: true }).fill("Spring");
  await page.getByRole("button", { name: "Save" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Spring (1)" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("link", { name: /Untitled brand/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Untitled presentation/ })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search all work" }).fill("brand");
  await expect(page.getByRole("link", { name: /Untitled presentation/ })).toHaveCount(0);

  await page.goto("/ai");
  await page.getByRole("link", { name: /Untitled presentation.*Presentation/ }).click();
  await expect(page).toHaveURL(/\/ai\/presentations\/\d+$/);
});
