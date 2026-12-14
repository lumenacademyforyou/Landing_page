// The Scored motion layer (assets/js/ux-motion.js, assets/css/ux-motion.css), the same one the apps ship.
import { test, expect } from "@playwright/test";

const PAGES = ["/", "/about.html", "/architecture.html", "/contact.html", "/features.html", "/organization.html",
  "/pricing.html", "/services.html", "/why.html", "/404.html"];

test("every page loads the motion layer and asks Chrome to fetch the next page on hover", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("html"), path).toHaveClass(/ux-reveal-armed/);
    const rules = await page.locator('script[type="speculationrules"]').textContent();
    expect(JSON.parse(rules ?? "{}").prefetch?.[0]?.eagerness, path).toBe("moderate");
  }
});

test("a toggle pulses as it turns on", async ({ page }) => {
  await page.goto("/");
  const tour = page.locator("#autoplay");
  await tour.scrollIntoViewIfNeeded();
  await expect(tour).toHaveAttribute("aria-pressed", "false");
  await tour.click();
  await expect(tour).toHaveAttribute("aria-pressed", "true");
  await expect(tour).toHaveClass(/ux-pulse/);
});

test("the login dialog settles in over the blurred page", async ({ page }) => {
  await page.goto("/");
  await page.locator(".btn-login").first().click();
  const dialog = page.locator("dialog.scored-login-modal");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => getComputedStyle(el).animationName)).toBe("ux-stage-in");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the theme button's touch target is 44 px, though it is drawn smaller", async ({ page }) => {
    await page.goto("/");
    const button = page.locator(".theme-btn");
    await expect(button).toHaveAttribute("data-ux-hit", "");
    const target = await button.evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      const box = el.getBoundingClientRect();
      return { drawn: box.width, inset: parseFloat(after.top), content: after.content };
    });
    expect(target.content).toBe('""');
    expect(target.drawn - 2 * target.inset).toBeGreaterThanOrEqual(44);
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the tour starts paused and its toggle does not pulse", async ({ page }) => {
    await page.goto("/");
    const tour = page.locator("#autoplay");
    await tour.scrollIntoViewIfNeeded();
    await expect(tour).toHaveAttribute("aria-pressed", "true");
    await tour.click();
    await expect(tour).toHaveAttribute("aria-pressed", "false");
    await tour.click();
    await expect(tour).toHaveAttribute("aria-pressed", "true");
    expect(await tour.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});
