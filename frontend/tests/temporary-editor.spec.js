import { test, expect } from "@playwright/test";
import { Buffer } from "node:buffer";

function mockTempApi(page, { initialUser = null, initialSheets = [], failSave = false } = {}) {
  let currentUser = initialUser;
  const sheets = new Map(initialSheets.map((s) => [s._id, s]));
  let seq = initialSheets.length;
  const calls = { exportCount: 0, lastStatus: null };

  return page
    .route("**/api/temp/**", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname;
      const method = request.method();

      const fulfill = (status, body, extraHeaders = {}) =>
        route.fulfill({
          status,
          headers: {
            "access-control-allow-origin": "http://localhost:5173",
            "access-control-allow-credentials": "true",
            "content-type": "application/json",
            ...extraHeaders,
          },
          body: typeof body === "string" ? body : JSON.stringify(body),
        });

      if (path.endsWith("/session")) {
        return currentUser
          ? fulfill(200, { user: currentUser })
          : fulfill(401, { message: "Not signed in" });
      }

      if (path.endsWith("/auth/continue") && method === "POST") {
        const { cnic } = request.postDataJSON();
        if (cnic === "3520212345671") {
          currentUser = { role: "UCMO", cnic: "*********5671" };
          return fulfill(200, { exists: true, user: currentUser });
        }
        return fulfill(200, { exists: false });
      }

      if (path.endsWith("/auth/create") && method === "POST") {
        const { cnic, role } = request.postDataJSON();
        currentUser = { role, cnic: `*********${cnic.slice(-4)}` };
        return fulfill(200, { user: currentUser });
      }

      if (path.endsWith("/auth/logout") && method === "POST") {
        currentUser = null;
        return fulfill(204, "");
      }

      if (path.endsWith("/sheets") && method === "GET") {
        return fulfill(200, Array.from(sheets.values()));
      }

      if (path.endsWith("/sheets") && method === "POST") {
        const { type } = request.postDataJSON();
        seq += 1;
        const created = {
          _id: `sheet-${seq}`,
          type,
          number: seq,
          version: 1,
          status: "Draft",
          data: {},
        };
        sheets.set(created._id, created);
        return fulfill(200, created);
      }

      const exportMatch = path.match(/\/sheets\/([^/]+)\/export$/);
      if (exportMatch && method === "POST") {
        calls.exportCount += 1;
        const existing = sheets.get(exportMatch[1]);
        void existing;
        return route.fulfill({
          status: 200,
          headers: {
            "access-control-allow-origin": "http://localhost:5173",
            "access-control-allow-credentials": "true",
            "content-type":
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          },
          body: Buffer.from("PK-mock-xlsx"),
        });
      }

      const statusMatch = path.match(/\/sheets\/([^/]+)\/status$/);
      if (statusMatch && method === "PATCH") {
        const { status } = request.postDataJSON();
        calls.lastStatus = status;
        const existing = sheets.get(statusMatch[1]);
        const updated = { ...existing, status };
        sheets.set(updated._id, updated);
        return fulfill(200, updated);
      }

      const sheetMatch = path.match(/\/sheets\/([^/]+)$/);
      if (sheetMatch && method === "DELETE") {
        sheets.delete(sheetMatch[1]);
        return fulfill(204, "");
      }
      if (sheetMatch && method === "GET") {
        return fulfill(200, sheets.get(sheetMatch[1]) || {});
      }

      if (sheetMatch && method === "PUT") {
        if (failSave) return fulfill(500, { message: "Could not save the sheet." });
        const { data, status } = request.postDataJSON();
        const existing = sheets.get(sheetMatch[1]);
        const updated = {
          ...existing,
          version: (existing?.version || 1) + 1,
          status: status || "Draft",
          data,
        };
        sheets.set(updated._id, updated);
        return fulfill(200, updated);
      }

      return fulfill(200, {});
    })
    .then(() => ({ calls, sheets }));
}

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 },
];

async function switchDay(page, day) {
  await page.getByRole("button", { name: `Day ${day}` }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const keep = dialog.getByRole("button", { name: "Switch without saving" });
  if (await keep.isVisible()) await keep.click();
  else await dialog.getByRole("button", { name: "Switch day", exact: true }).click();
}

for (const vp of VIEWPORTS) {
  for (const [role, type] of [
    ["UCMO", "ucmp"],
    ["AIC", "amp"],
    ["AIC", "omp"],
  ]) {
    test(`${vp.name} (${vp.width}x${vp.height}): ${type.toUpperCase()} workflow, save, reopen, status, and export`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const { calls, sheets } = await mockTempApi(page, {
        initialUser: { role, cnic: "*********1234" },
      });

      await page.goto("http://localhost:5173/temp.html");

      // Role gating
      if (role === "UCMO") {
        await expect(
          page.getByRole("button", { name: "Make UCMP" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Make AMP" }),
        ).toHaveCount(0);
        await expect(
          page.getByRole("button", { name: "Make OMP" }),
        ).toHaveCount(0);
      } else {
        await expect(
          page.getByRole("button", { name: "Make AMP" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Make OMP" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Make UCMP" }),
        ).toHaveCount(0);
      }

      // Check no horizontal page overflow on dashboard
      const dashOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(dashOverflow).toBe(false);

      // Create sheet
      await page.getByRole("button", { name: `Make ${type.toUpperCase()}` }).click();
      await expect(page.getByRole("navigation", { name: "Sheet steps" }).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "25",
      );
      await page.getByRole("button", { name: "Download", exact: true }).click();
      await expect(page.getByText("Please save the draft before downloading.")).toBeVisible();
      expect(calls.exportCount).toBe(0);

      await page.locator('input[name="campaignName"]').fill("Campaign test");
      await expect(page.locator('input[name="sia"]')).toHaveCount(0);
      await expect(page.locator('input[name="ucNumber"]')).toHaveCount(0);
      if (type === "omp") {
        await expect(page.locator('input[name="routeNo"]')).toHaveCount(0);
        await expect(page.locator('input[name="teamNo"]')).toBeVisible();
      }
      await page.getByRole("button", { name: "Next Step", exact: true }).click();
      if (type === "ucmp") await expect(page.locator('input[name="totalUnder1Year"]')).toHaveCount(0);
      await expect(page.getByRole("navigation", { name: "Sheet steps" }).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "50",
      );

      // Direct step jump works on both desktop and mobile
      await page.getByRole("button", { name: /^3\./ }).click();
      await expect(page.getByRole("navigation", { name: "Sheet steps" }).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "75",
      );
      await page.getByRole("button", { name: /^2\./ }).click();
      await expect(page.getByRole("navigation", { name: "Sheet steps" }).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "50",
      );

      // OMP 3-day workflow
      if (type === "omp") {
        await page.locator('input[name="villageName"]').fill("First village");
        await switchDay(page, 2);
        await page.locator('input[name="villageName"]').fill("Second village");
        await switchDay(page, 3);
        await page.locator('input[name="villageName"]').fill("Third village");
        await switchDay(page, 1);
        await expect(page.locator('input[name="villageName"]')).toHaveValue(
          "First village",
        );
      }

      // Save draft
      await page.getByRole("button", { name: "Save Draft", exact: true }).click();
      await expect(page.getByText("Draft saved.")).toBeVisible();

      const saved = sheets.get("sheet-1")?.data;
      expect(
        type === "omp" ? saved.header.campaignName : saved.campaignName,
      ).toBe("Campaign test");
      if (type === "omp") {
        expect(saved.days[0].villageName).toBe("First village");
        expect(saved.days[1].villageName).toBe("Second village");
        expect(saved.days[2].villageName).toBe("Third village");
        await page.locator('input[name="villageName"]').fill("Updated village");
        await switchDay(page, 2);
        await page.getByRole("button", { name: "Download", exact: true }).click();
        expect(calls.exportCount).toBe(0);
      }

      // Finalize saves current values after confirmation.
      await page.getByRole("button", { name: "Finalize sheet", exact: true }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Finalize sheet", exact: true }).click();
      await expect(page.getByText("Sheet saved and finalized.")).toBeVisible();
      expect(sheets.get("sheet-1").status).toBe("Finalized");

      // Export to Excel
      await page
        .getByRole("button", { name: "Download", exact: true })
        .click();
      await expect(page.getByText("Excel file downloaded.")).toBeVisible();
      expect(calls.exportCount).toBe(1);

      // Check no horizontal page overflow in editor
      const editorOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(editorOverflow).toBe(false);

      // Back to dashboard and reopen saved sheet
      await page.getByRole("button", { name: /Dashboard/ }).click();
      await expect(
        page.getByRole("button", { name: new RegExp(`^${type.toUpperCase()}-0001`) }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: new RegExp(`^${type.toUpperCase()}-0001`) })
        .click();
      await expect(page.locator('input[name="campaignName"]')).toHaveValue(
        "Campaign test",
      );
      await page.getByRole("button", { name: /Dashboard/ }).click();
      await page.getByRole("button", { name: `Delete ${type.toUpperCase()}-0001` }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expect(page.getByText("Sheet deleted.")).toBeVisible();
      expect(sheets.has("sheet-1")).toBe(false);
    });
  }
}

test("CNIC onboarding, confirmation, Urdu RTL toggle, and sign out", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockTempApi(page);

  await page.goto("http://localhost:5173/temp.html");
  const expectCentered = async () => {
    const card = await page.locator("main > section").boundingBox();
    const header = await page.locator("header").boundingBox();
    expect(Math.abs(card.y + card.height / 2 - ((header.height + 844) / 2 - 24))).toBeLessThan(3);
  };
  await expectCentered();

  // Toggle Urdu and verify RTL
  await page.locator("header button").first().click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("button", { name: /Switch to English/ }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

  // New CNIC -> Role -> Confirm
  await page.getByLabel(/CNIC Number/).fill("3520299999999");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expectCentered();

  await page.getByRole("radio", { name: /AIC/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expectCentered();
  await expect(page.getByText("3520299999999")).toBeVisible();

  await page
    .getByRole("button", { name: "Confirm and continue", exact: true })
    .click();
  await expect(page.getByRole("button", { name: "Make AMP" })).toBeVisible();

  // Sign out
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByLabel(/CNIC Number/)).toBeVisible();
});

test("OMP day change can be cancelled or saved before switching", async ({ page }) => {
  const { sheets } = await mockTempApi(page, { initialUser: { role: "AIC", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make OMP" }).click();
  const toolbar = page.getByLabel("Sheet actions and status");
  await expect(toolbar).toContainText("Unsaved changes");
  await expect(toolbar.getByRole("button", { name: "Download" })).toBeVisible();
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await page.locator('input[name="villageName"]').fill("Saved from day one");
  await page.getByRole("button", { name: "Day 2" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator('input[name="villageName"]')).toHaveValue("Saved from day one");
  await page.getByRole("button", { name: "Day 2" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save draft and switch" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(sheets.get("sheet-1").data.days[0].villageName).toBe("Saved from day one");
  await expect(toolbar).toContainText("Saved");
  await expect(page.locator('input[name="villageName"]')).toHaveValue("");
  await page.getByRole("button", { name: "Day 1" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Switch day", exact: true }).click();
  await expect(page.locator('input[name="villageName"]')).toHaveValue("Saved from day one");
  await page.locator('input[name="villageName"]').fill("Not saved yet");
  await switchDay(page, 2);
  await expect(toolbar).toContainText("Unsaved changes");
});

test("OMP stays on the current day when save and switch fails", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "AIC", cnic: "3520212345671" }, failSave: true });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make OMP" }).click();
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await page.locator('input[name="villageName"]').fill("Keep this entry");
  await page.getByRole("button", { name: "Day 2" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save draft and switch" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator('input[name="villageName"]')).toHaveValue("Keep this entry");
  await expect(page.getByRole("button", { name: "Day 1" })).toHaveAttribute("aria-pressed", "true");
});

test("mobile back warns only for edited sheets and can save or leave unsaved", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheets } = await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make UCMP" }).click();
  await page.locator('input[name="campaignName"]').fill("Unsaved entry");
  await page.locator("header").getByRole("button", { name: "Dashboard" }).click();
  await expect(page.getByRole("dialog")).toContainText("Unsaved changes");
  const dialog = await page.getByRole("dialog").boundingBox();
  expect(Math.abs(dialog.y + dialog.height / 2 - 844 / 2)).toBeLessThan(3);
  await page.getByRole("dialog").getByRole("button", { name: "Leave without saving" }).click();
  await expect(page.getByText("Your changes were not saved.")).toBeVisible();
  expect(sheets.get("sheet-1").data.campaignName).toBeUndefined();
  await page.getByRole("button", { name: /^UCMP-0001/ }).click();
  await page.locator('input[name="campaignName"]').fill("Saved entry");
  await page.locator("header").getByRole("button", { name: "Dashboard" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save draft and leave" }).click();
  await expect(page.getByRole("button", { name: /^UCMP-0001/ })).toBeVisible();
  expect(sheets.get("sheet-1").data.campaignName).toBe("Saved entry");
});

test("sheet filters are collapsed and pagination works", async ({ page }) => {
  const initialSheets = Array.from({ length: 8 }, (_, index) => ({ _id: `sheet-${index + 1}`, type: "ucmp", number: index + 1, version: 2, status: index === 0 ? "Finalized" : "Draft", data: {} }));
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" }, initialSheets });
  await page.goto("http://localhost:5173/temp.html");
  const filters = page.getByRole("button", { name: "Filters" });
  await expect(filters).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await filters.click();
  await page.getByRole("button", { name: /Finalized Sheets/ }).click();
  await expect(page.getByText("Page 1 of 1")).toBeVisible();
  await expect(page.getByRole("button", { name: /^UCMP-0001/ })).toBeVisible();
});

test("changing sheet steps returns to the top", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make UCMP" }).click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

for (const [role, type, heading] of [["UCMO", "UCMP", "مہم اور انتظامیہ"], ["AIC", "AMP", "مہم اور علاقہ"], ["AIC", "OMP", "مہم اور ٹیم"]]) {
  test(`${type} editor supports Urdu navigation`, async ({ page }) => {
    await mockTempApi(page, { initialUser: { role, cnic: "3520212345671" } });
    await page.goto("http://localhost:5173/temp.html");
    await page.locator("header button").first().click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("button", { name: new RegExp(type) }).first().click();
    await expect(page.getByRole("navigation", { name: "شیٹ کے مراحل" })).toContainText(heading);
    await expect(page.getByRole("button", { name: "ڈاؤن لوڈ" })).toBeVisible();
    await page.getByRole("button", { name: "اگلا مرحلہ" }).click();
    await expect(page.getByRole("button", { name: "پچھلا مرحلہ" })).toBeVisible();
  });
}

test("UCMP sections and fields use Urdu labels throughout the form", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.locator("header button").first().click();
  await page.getByRole("button", { name: /UCMP/ }).first().click();
  await expect(page.getByRole("heading", { name: /سیکشن ۱:/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /سیکشن ۲:/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /سیکشن ۳:/ })).toBeVisible();
  await expect(page.getByText("یو سی سیکرٹری کا نام", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "اگلا مرحلہ" }).click();
  await expect(page.getByRole("heading", { name: "سیکشن ۷: ٹیمیں اور ویکسین کیریئرز" })).toBeVisible();
  await expect(page.getByText("درکار ویکسین کیریئرز", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "اگلا مرحلہ" }).click();
  await expect(page.getByRole("heading", { name: /سیکشن ۸:/ })).toBeVisible();
  await page.getByRole("button", { name: "اگلا مرحلہ" }).click();
  await expect(page.getByRole("heading", { name: /سیکشن ۱۲:/ })).toBeVisible();
});

test("success and error notifications use themed colors and can be dismissed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make UCMP" }).click();
  const success = page.locator(".Toastify__toast--success");
  await expect(success).toBeVisible();
  await expect(success).toHaveCSS("background-color", "rgb(240, 253, 244)");
  await success.getByRole("button", { name: "Close notification" }).click();
  await expect(success).toHaveCount(0);
  await page.getByRole("button", { name: "Download", exact: true }).click();
  const error = page.locator(".Toastify__toast--error");
  await expect(error).toBeVisible();
  await expect(error).toHaveCSS("background-color", "rgb(254, 242, 242)");
  await expect.poll(() => error.evaluate(element => getComputedStyle(element).animationName)).toBe("none");
  const box = await error.boundingBox();
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(error).toHaveCount(0);
  await page.getByRole("button", { name: "Download", exact: true }).click();
  await expect(error).toBeVisible();
  await expect.poll(() => error.evaluate(element => getComputedStyle(element).animationName)).toBe("none");
  const secondBox = await error.boundingBox();
  await page.mouse.move(secondBox.x + secondBox.width * 0.2, secondBox.y + secondBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(secondBox.x + secondBox.width * 0.9, secondBox.y + secondBox.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(error).toHaveCount(0);
});

