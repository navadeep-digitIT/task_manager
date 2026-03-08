import { test, expect } from "@playwright/test";

test.describe("Authentication Flows", () => {
  test("Student should login and logout successfully", async ({ page }) => {
    // Navigate to login page
    await page.goto("/login");

    // Fill in credentials
    await page.locator("#email-address").fill("navadeep@digitit.tech");
    await page.locator("#password").fill("123456");

    // Click login
    await page.getByRole("button", { name: "Log in" }).click();

    // Verify redirect to dashboard
    await expect(page).toHaveURL("/dashboard");

    // Check if correct dashboard component is rendered (Student Space)
    await expect(page.locator("h2")).toContainText("Student Space");

    // Logout
    await page.getByRole("button", { name: "Log out" }).click();

    // Verify redirect to home or login page
    await expect(page).toHaveURL("/");
  });

  test("Teacher should login and logout successfully", async ({ page }) => {
    // Navigate to login page
    await page.goto("/login");

    // Fill in credentials
    await page.locator("#email-address").fill("teacher1@gmail.com");
    await page.locator("#password").fill("123456");

    // Click login
    await page.getByRole("button", { name: "Log in" }).click();

    // Verify redirect to dashboard
    await expect(page).toHaveURL("/dashboard");

    // Check if correct dashboard component is rendered (Teacher Hub)
    await expect(page.locator("h2")).toContainText("Teacher Hub");

    // Logout
    await page.getByRole("button", { name: "Log out" }).click();

    // Verify redirect
    await expect(page).toHaveURL("/");
  });

  test("Admin should login and logout successfully", async ({ page }) => {
    // Navigate to Admin login page
    await page.goto("/login/admin");

    // Fill in credentials
    await page.locator("#email-address").fill("admin@gmail.com");
    await page.locator("#password").fill("123456");

    // Click login
    await page.getByRole("button", { name: "Admin Log in" }).click();

    // Verify redirect to dashboard
    await expect(page).toHaveURL("/dashboard");

    // Check if correct dashboard component is rendered (Admin Dashboard)
    await expect(page.locator("aside")).toContainText("Admin Dashboard");

    // Logout
    await page.getByRole("button", { name: "Log out" }).click();

    // Verify redirect
    await expect(page).toHaveURL("/");
  });
});
