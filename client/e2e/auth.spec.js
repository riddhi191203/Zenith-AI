import { expect, password, signIn, signUp, test } from "./helpers.js";

test("accounts: sign up, sign out, wrong password, change password", async ({ page }) => {
  await page.goto("/ai/projects");
  await expect(page).toHaveURL(/\/login$/);

  const email = await signUp(page, "Asha");
  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("button", { name: "Log out" }).click();
  await page.goto("/ai");
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, email, "not-the-password");
  await expect(page.getByText("Invalid email or password")).toBeVisible();
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/ai/settings");
  await page.getByLabel("Name").fill("Asha Rao");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();

  await page.getByLabel("Current password").fill(password);
  await page.getByLabel("New password").fill("Another-password1");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();

  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("button", { name: "Log out" }).click();
  await signIn(page, email, "Another-password1");
  // Signing in returns to the page that was open at logout.
  await expect(page).toHaveURL(/\/ai(\/settings)?$/);
});
