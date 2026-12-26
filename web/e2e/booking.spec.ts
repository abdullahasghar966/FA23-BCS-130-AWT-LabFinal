import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, username: string) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill("pass1234");
  await page.getByRole("main").getByRole("button", { name: "Log in" }).click();
}

async function requestLoan(page: Page, equipment: RegExp, quantity: string, note = "") {
  const select = page.getByLabel("Equipment", { exact: true });
  await select.selectOption({ label: (await select.locator("option", { hasText: equipment }).textContent())! });
  await page.getByLabel("Quantity").fill(quantity);
  await page.getByLabel(/^Note/).fill(note);
  await page.getByRole("button", { name: "Request loan" }).click();
}

test("student1 logs in, creates a booking and sees it in the list", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
  await login(page, "student1");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("No loans yet")).toBeVisible();

  await requestLoan(page, /Arduino Uno/, "2", "IoT course project");

  await expect(page.getByText("Loan requested: Arduino Uno Starter Kit.")).toBeVisible();
  const loan = page.getByRole("list", { name: "My loans" }).getByRole("listitem").filter({ hasText: "IoT course project" });
  await expect(loan).toContainText("Arduino Uno Starter Kit");
  await expect(loan).toContainText("2 units");
  await expect(loan).toContainText("Pending");

  // It is saved, not only shown optimistically.
  await page.reload();
  await expect(loan).toContainText("Arduino Uno Starter Kit");
});

test("a 409 rolls back the optimistic booking and shows the API message", async ({ page }) => {
  await page.goto("/login");
  await login(page, "student2");
  await expect(page.getByText("No loans yet")).toBeVisible();

  // Slow the request down so that the optimistic row can be seen.
  await page.route("**/api/bookings", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await requestLoan(page, /Thermal Imaging Camera/, "3");

  await expect(page.getByText("Saving…")).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Not enough units left");
  await expect(page.getByText("Saving…")).toBeHidden();
  await expect(page.getByText("No loans yet")).toBeVisible();
});

test("only staff can open /staff and move a loan forward", async ({ page, request }) => {
  expect((await request.get("/api/staff/bookings")).status()).toBe(401);

  await page.goto("/login?callbackUrl=/staff");
  await login(page, "student1");
  await expect(page).toHaveURL(/\/forbidden$/);
  expect((await page.request.get("/api/staff/bookings")).status()).toBe(403);

  await page.getByRole("button", { name: "Log out" }).click();
  await page.getByRole("link", { name: "Log in" }).click();
  await login(page, "staff1");
  await expect(page).toHaveURL(/\/staff$/);

  const loan = page.getByRole("list", { name: "All loans" }).getByRole("listitem").first();
  await loan.getByRole("button", { name: /^Approve/ }).click();
  await expect(loan).toContainText("Approved");
  await loan.getByRole("button", { name: /^Check out/ }).click();
  await loan.getByRole("button", { name: /^Mark returned/ }).click();
  await expect(loan).toContainText("Closed");
});
