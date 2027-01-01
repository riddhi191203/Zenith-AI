import { expect, signUp, test } from "./helpers.js";

test.use({ viewport: { width: 375, height: 700 }, extraHTTPHeaders: { "X-Forwarded-For": "10.9.9.3" } });

test("theme choice persists, and is applied before the app loads", async ({ page }) => {
  await signUp(page, "Hana");
  await page.goto("/ai/settings");
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  // With the app's scripts blocked, only the script in index.html can set the theme.
  await page.route(/\/src\//, (route) => route.abort());
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("no page is wider than a phone screen", async ({ page }) => {
  await signUp(page, "Gita");
  const pages = ["", "/content-studio", "/projects", "/projects/all", "/blog-titles", "/generate-images", "/remove-background", "/review-resume", "/prompt-lab", "/workflows", "/workflows/new", "/social", "/social/drafts", "/social/calendar", "/documents", "/presentations", "/brand", "/community", "/settings"];

  for (const path of ["/", ...pages.map((name) => `/ai${name}`)]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const tooWide = await page.evaluate(
      () =>
        [...document.querySelectorAll("body *")].filter(
          (element) => element.getBoundingClientRect().right > window.innerWidth + 1 && !element.closest("aside, pre, table, .sr-only")
        ).length
    );
    expect(tooWide, path).toBe(0);
  }
});

test("the phone menu takes focus, and Escape gives it back", async ({ page }) => {
  await signUp(page, "Iris");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.press("Enter");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Dashboard" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
});


test("the command menu finds pages, and the sidebar stays folded", async ({ page }) => {
  // The sidebar only folds on desktop.
  await page.setViewportSize({ width: 1280, height: 800 });
  await signUp(page, "Noor");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search pages, actions and your work" });
  await expect(search).toBeFocused();
  await search.fill("brand stu");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/ai\/brand$/);

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  // Folded links keep their names.
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Dashboard" })).toBeVisible();
});
