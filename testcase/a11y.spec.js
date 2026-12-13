import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Every page, in both themes, against WCAG 2.2 A and AA. Before this pass the dark theme's buttons were white on
// #3f7ee6 (3.9:1), several teal and amber labels were under 4.5:1, and the ROI slider had no label.
const pages = ["/", "/about.html", "/architecture.html", "/contact.html", "/features.html", "/organization.html", "/pricing.html", "/services.html", "/why.html", "/404.html"];

for (const theme of ["light", "dark"]) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("scored-theme", t), theme);
    });
    for (const path of pages) {
      test(`${path} has no WCAG A or AA violations`, async ({ page }) => {
        await page.goto(path, { waitUntil: "networkidle" });
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
  });
}
