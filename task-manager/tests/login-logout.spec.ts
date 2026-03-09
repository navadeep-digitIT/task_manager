/**
 * @file tests/login-logout.spec.ts
 * @description E2E tests for the authentication lifecycle.
 * Verifies that all three roles (Student, Teacher, Admin) can login,
 * access their respective dashboards, and safely logout.
 */

import { test, expect } from "@playwright/test";

test.describe("Authentication Flows", () => {
  /**
   * Scenario: Student Login Lifecycle
   */
  test("Student should login and logout successfully", async ({ page }) => {
    await page.goto("/login");

    // UI Interaction: Authentication
    await page.locator("#email-address").fill("navadeep@digitit.tech");
    await page.locator("#password").fill("123456");
    await page.getByRole("button", { name: "Log in" }).click();

    // Assertions: Verify access and content visibility
    await expect(page).toHaveURL("/dashboard");
    await expect(page.locator("h2")).toContainText("Student Space");

    // Cleanup: Session Termination
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/");
  });

  /**
   * Scenario: Teacher Login Lifecycle
   */
  test("Teacher should login and logout successfully", async ({ page }) => {
    await page.goto("/login");

    await page.locator("#email-address").fill("teacher1@gmail.com");
    await page.locator("#password").fill("123456");
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(page).toHaveURL("/dashboard");
    await expect(page.locator("h2")).toContainText("Teacher Hub");

    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/");
  });

  /**
   * Scenario: Admin Login Lifecycle
   */
  test("Admin should login and logout successfully", async ({ page }) => {
    // Admin uses a separate restricted login path
    await page.goto("/login/admin");

    await page.locator("#email-address").fill("admin@gmail.com");
    await page.locator("#password").fill("123456");
    await page.getByRole("button", { name: "Admin Log in" }).click();

    await expect(page).toHaveURL("/dashboard");
    // Admin dashboard layout differs (uses sidebar/aside)
    await expect(page.locator("aside")).toContainText("Admin Dashboard");

    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/");
  });
});
