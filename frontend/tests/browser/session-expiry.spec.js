import { test, expect } from "@playwright/test";

for (const [role, dashboard, loginPath] of [
  ["UCI", "/dashboard/uci", "/login"],
  ["AIC", "/dashboard/aic", "/login"],
  ["FieldTeam", "/dashboard/team", "/team/login"]
]) {
  test(`${role} expired session reaches login once and can sign in again`, async ({ page }) => {
    let signedIn = false;
    let bootstrapRequests = 0;
    const user = { _id: "111111111111111111111111", role, uciName: "Test UCMO", aicName: "Test AIC", teamNo: "01", teamType: "Mobile" };
    await page.addInitScript(user => {
      if (!sessionStorage.getItem("session-test-seeded")) {
        sessionStorage.setItem("session-test-seeded", "1");
        localStorage.setItem("pcp-auth", JSON.stringify({ user, accessToken: "expired-token" }));
      }
    }, user);
    await page.route("**/api/v1/**", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (/\/auth\/(uci|aic|team)\/login$/.test(url.pathname)) {
        signedIn = true;
        return route.fulfill({ json: { success: true, data: { user, accessToken: "new-token" } } });
      }
      if (url.pathname.endsWith("/context/bootstrap")) bootstrapRequests++;
      if (!signedIn) return route.fulfill({ status: 401, json: { message: "Expired" } });
      return route.fulfill({ json: { success: true, data: url.pathname.endsWith("/context/bootstrap") ? { role, assignments: [] } : [] } });
    });
    await page.goto(dashboard);
    await expect(page).toHaveURL(new RegExp(`${loginPath.replaceAll("/", "\\/")}$`));
    await expect.poll(() => page.evaluate(() => localStorage.getItem("pcp-auth"))).toBeNull();
    await expect(page.locator('input[name="username"]')).toBeVisible();
    const beforeLogin = bootstrapRequests;
    await page.waitForTimeout(500);
    expect(bootstrapRequests).toBe(beforeLogin);
    if (role === "AIC") await page.locator('input[name="role"][value="AIC"]').check();
    await page.locator('input[name="username"]').fill("1234567890123");
    await page.locator('input[name="password"]').fill("password");
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(new RegExp(`${dashboard.replaceAll("/", "\\/")}(?:/.*)?$`));
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("pcp-auth"))?.accessToken)).toBe("new-token");
    await expect.poll(() => bootstrapRequests).toBeGreaterThan(beforeLogin);
    await expect(page).toHaveURL(new RegExp(`${dashboard.replaceAll("/", "\\/")}(?:/.*)?$`));
  });
}

test("incorrect Field Team credentials stay on the Field Team login page", async ({ page }) => {
  await page.route("**/api/v1/**", route => route.fulfill({ status: 401, json: { message: "Invalid credentials" } }));
  await page.goto("/team/login");
  await page.locator('input[name="username"]').fill("1234567890123");
  await page.locator('input[name="password"]').fill("incorrect");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByText("Invalid credentials")).toBeVisible();
  await expect(page).toHaveURL(/\/team\/login$/);
});
