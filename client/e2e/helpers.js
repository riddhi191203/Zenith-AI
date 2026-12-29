import { expect, test as base } from "@playwright/test";

// A one-pixel PNG, served wherever a stored image is shown.
export const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/res\.cloudinary\.com/, (route) => route.fulfill({ contentType: "image/png", body: pixel }));
    await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await use(context);
  },
});

export const password = "E2e-password1!";
let count = 0;

export const signUp = async (page, name) => {
  count += 1;
  const email = `${name.toLowerCase()}-${Date.now()}-${count}@example.com`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByPlaceholder("Full name").fill(name);
  await page.getByPlaceholder("Email address").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  // Lands on the dashboard, or the private page that asked for sign-in.
  await expect(page).toHaveURL(/\/ai(\/|$)/);
  return email;
};

export const signIn = async (page, email, secret = password) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email address").fill(email);
  await page.getByPlaceholder("Password").fill(secret);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
};

export { expect };
