import { test, expect } from "@playwright/test";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";

function createPdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << >> /Contents 4 0 R >>",
    "<< /Length 0 >>\nstream\n\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = Buffer.byteLength(pdf);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 5\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}

function mockTempApi(page, { initialUser = null, initialSheets = [], failSave = false, invalidDownload = null } = {}) {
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
        return route.fulfill({
          status: 200,
          headers: {
            "access-control-allow-origin": "http://localhost:5173",
            "access-control-allow-credentials": "true",
            "content-type": invalidDownload === "excel" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf",
          },
          body: invalidDownload ? Buffer.from("PK-mock-xlsx") : createPdf(),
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

test('OMP combined household children survive day changes and support Urdu', async ({ page }) => {
  const { sheets } = await mockTempApi(page, { initialUser: { role: 'AIC', cnic: '3520212345671' } });
  await page.goto('http://localhost:5173/temp.html');
  await page.getByRole('button', { name: 'Make OMP' }).click();
  await page.getByRole('button', { name: /^3\./ }).click();
  await expect(page.getByText('0 to 5 years Household Children')).toBeVisible();
  await expect(page.locator('input[name="totalUnder1Year"], input[name="total1to5Years"]')).toHaveCount(0);
  await page.locator('input[name="totalHouseholdChildren05"]').fill('12');
  await page.locator('input[name="totalSchoolMadrasa"]').fill('3');
  await expect(page.getByText('Grand Total:').locator('..')).toContainText('15');
  await switchDay(page, 2);
  expect(sheets.get('sheet-1').data.days[0].totalHouseholdChildren05).toBe('12');
  await switchDay(page, 1);
  await page.getByRole('button', { name: /^3\./ }).click();
  await expect(page.locator('input[name="totalHouseholdChildren05"]')).toHaveValue('12');
  await page.getByRole('button', { name: 'اردو میں تبدیل کریں' }).click();
  await expect(page.getByText('گھرانوں کے صفر سے پانچ سال تک کے بچے')).toBeVisible();
});

test('Urdu translation files contain no corrupted question-mark sequences', async () => {
  for (const file of ['translation.json', 'aic.json', 'fieldDay.json']) {
    const content = await readFile(new URL(`../src/i18n/locales/ur/${file}`, import.meta.url), 'utf8');
    expect(content).not.toMatch(/\?{3,}/);
    expect(() => JSON.parse(content)).not.toThrow();
  }
});

for (const [role, type] of [['UCMO', 'UCMP'], ['AIC', 'AMP'], ['AIC', 'OMP']]) {
  for (const width of [320, 390, 768, 1280]) {
    test(`${type} portal and every editor step fit at ${width}px in both languages`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await mockTempApi(page, { initialUser: { role, cnic: '3520212345671' } });
      await page.goto('http://localhost:5173/temp.html');
      const noOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await noOverflow();
      await page.getByRole('button', { name: `Make ${type}` }).click();
      for (const language of ['en', 'ur']) {
        if (language === 'ur') await page.getByRole('button', { name: 'اردو میں تبدیل کریں' }).click();
        const navigation = page.getByRole('navigation', { name: language === 'ur' ? 'شیٹ کے مراحل' : 'Sheet steps' });
        for (let step = 1; step <= 4; step++) {
          await navigation.getByRole('button', { name: new RegExp(`^${step}\\.`) }).click();
          await noOverflow();
          await expect(page.locator('.temp-sheet-content')).not.toContainText(/\?{3,}/);
        }
      }
    });
  }
}

for (const [role, type] of [["UCMO", "UCMP"], ["AIC", "AMP"]]) {
  for (const value of ["true", "false"]) {
    test(`${type} saves and restores both-adults selection ${value}`, async ({ page }) => {
      const { sheets } = await mockTempApi(page, { initialUser: { role, cnic: "3520212345671" } });
      await page.goto("http://localhost:5173/temp.html");
      await page.getByRole("button", { name: `Make ${type}` }).click();
      await page.getByRole("button", { name: /^3\./ }).click();
      await page.locator('select[name="bothAdults"]').selectOption(value);
      await page.getByRole("button", { name: /^4\./ }).click();
      await page.getByRole("button", { name: "Save Draft", exact: true }).click();
      await expect.poll(() => sheets.get("sheet-1")?.data?.bothAdults).toBe(value === "true");
      await page.getByRole("button", { name: /^3\./ }).click();
      await expect(page.locator('select[name="bothAdults"]')).toHaveValue(value);
    });
  }
}

async function switchDay(page, day) {
  await page.getByRole("button", { name: new RegExp(`^Day ${day}`) }).click();
  await expect(page.getByRole("button", { name: new RegExp(`^Day ${day}`) })).toHaveAttribute("aria-pressed", "true");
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

      // Check the downloaded bytes as well as the file name.
      const downloadPromise = page.waitForEvent("download");
      await page
        .getByRole("button", { name: "Download", exact: true })
        .click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(new RegExp(`^${type.toUpperCase()}-\\d{4}\\.pdf$`));
      const bytes = await readFile(await download.path());
      expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
      expect(bytes.subarray(-1024).toString("latin1")).toContain("%%EOF");
      await expect(page.getByText("PDF file downloaded.")).toBeVisible();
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
  await expect(page.getByText("Your session has expired. Please enter your CNIC again.")).toHaveCount(0);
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

for (const invalidDownload of ["excel", "invalid-pdf"]) {
  test(`rejects ${invalidDownload} responses instead of downloading a broken PDF`, async ({ page }) => {
    await mockTempApi(page, {
      initialUser: { role: "UCMO", cnic: "3520212345671" },
      invalidDownload,
    });
    await page.goto("http://localhost:5173/temp.html");
    await page.getByRole("button", { name: "Make UCMP" }).click();
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect(page.getByText("Draft saved.")).toBeVisible();
    let downloads = 0;
    page.on("download", () => { downloads += 1; });
    await page.getByRole("button", { name: "Download", exact: true }).click();
    await expect(page.getByText("The server returned an invalid PDF. Please update or restart the campaign server and try again.")).toBeVisible();
    expect(downloads).toBe(0);
  });
}

test("returning user restores an existing session after reload", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await expect(page.getByRole("button", { name: "Make UCMP" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Make UCMP" })).toBeVisible();
  await expect(page.getByText("Your session has expired. Please enter your CNIC again.")).toHaveCount(0);
});

test("OMP day change saves automatically and shows remaining days", async ({ page }) => {
  const { sheets } = await mockTempApi(page, { initialUser: { role: "AIC", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make OMP" }).click();
  const toolbar = page.getByLabel("Sheet actions and status");
  await expect(toolbar).toContainText("Unsaved changes");
  await expect(toolbar.getByRole("button", { name: "Download" })).toBeVisible();
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await page.locator('input[name="villageName"]').fill("Saved from day one");
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await switchDay(page, 2);
  await expect(page.getByRole("navigation", { name: "Sheet steps" }).getByRole("button", { name: /^2\./ })).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(sheets.get("sheet-1").data.days[0].villageName).toBe("Saved from day one");
  await expect(toolbar).toContainText("Saved");
  await expect(page.locator('input[name="villageName"]')).toHaveValue("");
  await switchDay(page, 1);
  await expect(page.locator('input[name="villageName"]')).toHaveValue("Saved from day one");
  await page.locator('input[name="villageName"]').fill("Not saved yet");
  await switchDay(page, 2);
  await expect(toolbar).toContainText("Saved");
  await expect(page.getByText(/3 days still need fields filled/)).toBeVisible();
  await page.getByRole("button", { name: "Download", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Days 1, 2, 3");
  await page.getByRole("dialog").getByRole("button", { name: "Continue editing" }).click();
});

test("OMP stays on the current day when save and switch fails", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "AIC", cnic: "3520212345671" }, failSave: true });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make OMP" }).click();
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await page.locator('input[name="villageName"]').fill("Keep this entry");
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await page.getByRole("button", { name: /^Day 2/ }).click();
  await expect(page.getByText("Could not save the sheet.")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sheet steps" }).getByRole("button", { name: /^3\./ })).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Previous Step", exact: true }).click();
  await expect(page.locator('input[name="villageName"]')).toHaveValue("Keep this entry");
  await expect(page.getByRole("button", { name: /^Day 1/ })).toHaveAttribute("aria-pressed", "true");
});

for (const [role, type] of [["UCMO", "UCMP"], ["AIC", "AMP"], ["AIC", "OMP"]]) {
  for (const language of ["en", "ur"]) {
    test(`mobile ${type} keeps the active step fully visible in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await mockTempApi(page, { initialUser: { role, cnic: "3520212345671" } });
      await page.goto("http://localhost:5173/temp.html");
      if (language === "ur") await page.locator("header button").first().click();
      await page.getByRole("button", { name: new RegExp(type) }).first().click();
      const navigation = page.getByRole("navigation", { name: language === "ur" ? "شیٹ کے مراحل" : "Sheet steps" });
      const current = navigation.locator('[aria-current="step"]');
      const assertVisibleStep = async () => {
        await expect.poll(() => current.evaluate(button => {
          const item = button.getBoundingClientRect();
          const container = button.parentElement.getBoundingClientRect();
          return item.left >= container.left - 1 && item.right <= container.right + 1;
        })).toBe(true);
      };
      await assertVisibleStep();
      for (let step = 1; step < 4; step++) {
        await page.getByRole("button", { name: language === "ur" ? "اگلا مرحلہ" : "Next Step", exact: true }).click();
        await assertVisibleStep();
      }
      await page.getByRole("button", { name: language === "ur" ? "پچھلا مرحلہ" : "Previous Step", exact: true }).click();
      await assertVisibleStep();
    });
  }
}

test("OMP households field belongs to children population and switches to Urdu", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "AIC", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make OMP" }).click();
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await expect(page.locator('input[name="totalHouseholds"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await page.locator('input[name="totalHouseholds"]').fill("12");
  await page.locator("header").getByRole("button", { name: "اردو میں تبدیل کریں" }).click();
  await expect(page.getByText("گھرانوں کی کل تعداد", { exact: true })).toBeVisible();
  await expect(page.locator('input[name="totalHouseholds"]')).toHaveValue("12");
});

test("sign out requires confirmation", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Make UCMP" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByLabel(/CNIC Number/)).toBeVisible();
});

test("Urdu reminder glows in English and stops after language selection", async ({ page }) => {
  await page.clock.install();
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await expect(page.getByRole("button", { name: "Make UCMP" })).toBeVisible();
  await page.clock.fastForward(91000);
  await expect(page.getByText(/You can use this app in Urdu/)).toBeVisible();
  await expect(page.locator(".temp-language-glow")).toBeVisible();
  await page.locator("header").getByRole("button", { name: "اردو میں تبدیل کریں" }).click();
  await expect(page.locator(".temp-language-glow")).toHaveCount(0);
  await page.reload();
  await page.clock.fastForward(91000);
  await expect(page.locator(".temp-language-glow")).toHaveCount(0);
  await expect(page.getByText(/You can use this app in Urdu/)).toHaveCount(0);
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

test("UCMP section 6 totals only household, school, fixed and transit children", async ({ page }) => {
  await mockTempApi(page, { initialUser: { role: "UCMO", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await page.getByRole("button", { name: "Make UCMP" }).click();
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  for (const [name, value] of Object.entries({ totalBelow5Years: "100", totalHHChildren: "1", totalSchoolMadrasaChildren: "2", expectedFixedPointChildren: "3", expectedTransitPointChildren: "4" })) {
    await page.locator(`input[name="${name}"]`).fill(value);
  }
  await expect(page.getByText("h) Total (d+e+f+g):").locator("..")).toContainText("10");
  await page.locator('input[name="totalBelow5Years"]').fill("200");
  await expect(page.getByText("h) Total (d+e+f+g):").locator("..")).toContainText("10");
});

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

test("Urdu keyboard tip appears below the navigation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.clock.install();
  await mockTempApi(page, { initialUser: { role: "AIC", cnic: "3520212345671" } });
  await page.goto("http://localhost:5173/temp.html");
  await expect(page.getByRole("button", { name: "Make OMP" })).toBeVisible();
  await page.clock.fastForward(300001);
  const tip = page.getByText("You can also make microplans using an Urdu keyboard.");
  await expect(tip).toBeVisible();
  const header = await page.locator("header").boundingBox();
  const notification = await tip.boundingBox();
  expect(notification.y).toBeGreaterThanOrEqual(header.y + header.height);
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

