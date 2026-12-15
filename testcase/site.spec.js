import { expect, test } from "@playwright/test";

const pages = [
  { path: "/index.html", heading: /smarter institutional management|future of institutional governance/i },
  { path: "/about.html", heading: /writing the future history of educational technology/i },
  { path: "/features.html", heading: /engineered for institutional scale/i },
  { path: "/pricing.html", heading: /predictable institutional subscriptions/i },
  { path: "/services.html", heading: /enterprise onboarding/i },
  { path: "/why.html", heading: /why/i },
  { path: "/organization.html", heading: /organization|leadership/i },
  { path: "/architecture.html", heading: /technical architecture|security framework/i },
  { path: "/404.html", heading: /^404$/ }
];

test.describe("Scored static website", () => {
  for (const sitePage of pages) {
    test(`${sitePage.path} loads with a visible page heading`, async ({ page }) => {
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));

      const response = await page.goto(sitePage.path);

      expect(response?.ok(), `${sitePage.path} should return a successful response`).toBeTruthy();
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator("main h1")).toContainText(sitePage.heading);
      expect(pageErrors).toEqual([]);
    });
  }

  test("home CTAs lead to the live evaluations showcase", async ({ page }) => {
    await page.goto("/index.html");

    const simulationLink = page.getByRole("link", { name: "Explore Live Simulation" }).first();
    await expect(simulationLink).toHaveAttribute("href", "#evaluations-showcase");
    await simulationLink.click();

    await expect(page).toHaveURL(/#evaluations-showcase$/);
    await expect(page.locator("#evaluations-showcase")).toBeVisible();
  });

  test("404 page exposes an accessible mobile navigation menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/404.html");

    const menuButton = page.getByRole("button", { name: "Open menu" });
    const mobileMenu = page.locator("#mobile-menu");

    await expect(menuButton).toBeVisible();
    await expect(mobileMenu).toBeHidden();
    await menuButton.click();

    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(mobileMenu).toBeVisible();
    await expect(mobileMenu.getByRole("button", { name: "Features" }).or(mobileMenu.getByRole("link", { name: "Features" }))).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(mobileMenu).toBeHidden();
  });

  test("organization CTA keeps its copy legible against the blue background", async ({ page }) => {
    await page.goto("/organization.html");

    const cta = page.locator(".org-bottom-cta");
    const title = page.locator(".org-bottom-cta-title");
    const description = page.locator(".org-bottom-cta-copy");

    await expect(cta).toBeVisible();
    await expect(title).toBeVisible();
    await expect(description).toBeVisible();
    await expect(title).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(description).toHaveCSS("color", "rgb(255, 255, 255)");
  });

  test("internal links and fragments on the home page resolve", async ({ page, request }) => {
    await page.goto("/index.html");

    const hrefs = await page.locator('a[href]').evaluateAll((links) =>
      [...new Set(links.map((link) => link.getAttribute("href")))]
    );

    for (const href of hrefs) {
      if (!href || /^(?:https?:|mailto:|tel:|javascript:|data:)/i.test(href)) continue;

      const [pathname, fragment] = href.split("#");
      const targetPath = pathname || "/index.html";
      const response = await request.get(targetPath);
      expect(response.ok(), `${href} should resolve`).toBeTruthy();

      if (fragment) {
        const targetHtml = await response.text();
        const idPattern = new RegExp(`(?:id|name)=["']${fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`, "i");
        expect(targetHtml, `${href} should target an existing element`).toMatch(idPattern);
      }
    }
  });

  test("header Log In button opens institutional login modal dialog", async ({ page }) => {
    await page.goto("/index.html");

    const loginBtn = page.getByRole("button", { name: "Log In" }).first();
    await expect(loginBtn).toBeVisible();
    await loginBtn.click();

    const dialog = page.locator("#institutional-login-modal");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Institutional Login" })).toBeVisible();

    // Close with Escape or close button
    const closeBtn = dialog.locator(".login-modal-close");
    await closeBtn.click();
    await expect(dialog).toBeHidden();
  });

  test("home page trust row states only figures the site backs up elsewhere", async ({ page }) => {
    // It once read "50+ modules", "100% secure" and "100+ boards" while the features page counts twelve modules.
    await page.goto("/index.html");
    const trustBar = page.locator(".hero-trust-bar");
    await expect(trustBar).toBeVisible();
    const row = (await trustBar.innerText()).replace(/\s+/g, " ");
    expect(row).toContain("12 Integrated modules");
    expect(row).toContain("6 CBT question types");
    expect(row).toContain("9 User roles");
    expect(row).toContain("5+ Boards supported");
    const counts = (await page.locator(".count").allInnerTexts()).join(" ").replace(/\s+/g, " ");
    for (const fact of ["6 Question types", "5 + Boards supported", "9 User roles"]) expect(counts).toContain(fact);
  });

  test("no page names an institution as a customer, inflates a count or quotes an unmeasured speed", async ({ page }) => {
    for (const path of ["/index.html", "/about.html", "/organization.html", "/architecture.html", "/features.html"]) {
      await page.goto(path);
      const text = (await page.locator("body").textContent()) ?? "";
      expect(text, path).not.toMatch(/Who Trusts|Delhi Public|Narayana|Chaitanya|Kendriya|FIITJEE|Aakash|Allen Career|50\+ Modules|100\+ Board|99\.98%|Latency 14ms|4\.2 seconds|0\.42 Seconds/i);
    }
  });

  // None of the apps has these: no certification or empanelment is held, no webcam or face capture, no second-screen
  // or gaze detection, no Safe Exam Browser support, no IP allow-list for exams (only payment callbacks check an IP), and hosting in India is a decision not yet carried out. What the
  // apps do have (full-screen lockdown, tab-switch and copy-paste detection, DPDP consent, the audit log) is said instead.
  test("no page claims a certification, hosting or proctoring feature the apps do not have", async ({ page }) => {
    for (const { path } of pages) {
      await page.goto(path);
      const text = (await page.locator("body").textContent()) ?? "";
      expect(text, path).not.toMatch(/MeitY|Sovereign Cloud|ISO 27001|CERT-In|Safe Exam Browser|\bSEB\b|Face ID|webcam|Second Screen|Gaze Detection|IP-Based|IP-whitelist/i);
    }
    await page.goto("/organization.html");
    await expect(page.getByText("DPDP Act 2023 consent & data rights")).toBeVisible();
  });

  test("why.html has all-caps heading for student lifecycle", async ({ page }) => {
    await page.goto("/why.html");

    const heading = page.locator("#life-title");
    await expect(heading).toBeVisible();
    await expect(heading).toHaveText("FROM ADMISSION TO REPORT CARD, ONE STUDENT RECORD");
  });

  const everyPage = [...pages.map((p) => p.path), "/contact.html"];

  // The SMS has no device feed (RFID and biometric attendance are refused until one exists, decided 2 Dec 2026), no GPS,
  // and its import checks every row and sends back a fix list; it promises no speed and no "zero data loss". Reading a
  // staff biometric machine's punch-log file is real, so "biometric" alone is allowed. Go-live task BL-6.
  const falseClaim = /RFID|Turnstile|Facial Recognition|Smart Card|GPS|zero data loss|Aadhaar|regulatory registry|under 3 seconds/i;

  test("no page or demo claims a device feed, GPS tracking or an import result the apps do not have", async ({ page, request }) => {
    for (const path of everyPage) {
      await page.goto(path);
      expect((await page.locator("body").textContent()) ?? "", path).not.toMatch(falseClaim);
    }
    const script = await (await request.get("/assets/js/future-simulations.js")).text();
    expect(script).not.toMatch(falseClaim);
  });

  test("the services page's import demo ends on the fix list, not a promise", async ({ page }) => {
    await page.goto("/services.html");
    await page.locator("#btn-start-migration").click();
    await expect(page.locator(".mig-success-result")).toBeVisible({ timeout: 10_000 });
    await expect(page.locator(".mig-status-text")).toContainText("fix list");
    await expect(page.locator(".mig-success-result")).toContainText("Every row");
  });

  /* The site self-hosts its one font; a stray Google Fonts link once fetched two families nobody saw. */
  test("pages fetch nothing from other hosts and preload their own font", async ({ page, baseURL }) => {
    const origin = new URL(baseURL).origin;
    for (const path of everyPage) {
      const foreign = [];
      const listener = (request) => { if (!request.url().startsWith(origin) && !request.url().startsWith("data:")) foreign.push(request.url()); };
      page.on("request", listener);
      await page.goto(path, { waitUntil: "load" });
      page.off("request", listener);
      expect(foreign, `${path} should not request other hosts`).toEqual([]);
      await expect(page.locator('link[rel="preload"][as="font"][href$="google-sans-latin-wght-normal.woff2"]')).toHaveCount(1);
    }
  });

  /* An image several times wider than it is drawn is bytes the visitor pays for and never sees.
     4x leaves room for 3x screens and hover zoom. */
  test("images are not shipped far larger than they are drawn", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const path of everyPage) {
      await page.goto(path);
      const oversized = await page.evaluate(async () => {
        const found = [];
        for (const img of document.querySelectorAll("img")) {
          const drawn = img.getBoundingClientRect().width || Number(img.getAttribute("width")) || 0;
          if (!drawn) continue;
          const probe = new Image();
          probe.src = img.currentSrc || img.src;
          await probe.decode();
          if (probe.naturalWidth > 4 * drawn) found.push(`${img.getAttribute("src")} is ${probe.naturalWidth}px, drawn at ${Math.round(drawn)}px`);
        }
        return found;
      });
      expect(oversized, `${path} oversized images`).toEqual([]);
    }
  });

  test("hero video stays paused for visitors who ask for reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/index.html", { waitUntil: "load" });
    await page.waitForTimeout(1000);
    const state = await page.evaluate(() => {
      const video = document.getElementById("hero-video");
      return { paused: video.paused, autoplay: video.autoplay };
    });
    expect(state).toEqual({ paused: true, autoplay: false });
    await context.close();
  });

  /* The apps' logo: the emblem and the wordmark, whose artwork sets TECHNOLOGIES under the word (290 x 106; the word
     alone was 290 x 80), in the cut that fits the theme. The same lockup heads every Scored app. */
  test("every page wears the Scored lockup with Technologies under the wordmark", async ({ page }) => {
    for (const theme of ["light", "dark"]) {
      await page.addInitScript((t) => localStorage.setItem("scored-theme", t), theme);
      for (const path of everyPage) {
        await page.goto(path);
        const lockup = page.locator(".site-header .brand .brand-lockup");
        const word = lockup.locator(`.brand-word.${theme === "dark" ? "on-dark" : "on-light"}`);
        await expect(word, `${path} ${theme} wordmark`).toBeVisible();
        await expect(lockup.locator(`.brand-word.${theme === "dark" ? "on-light" : "on-dark"}`)).toBeHidden();
        const art = await word.evaluate((img) => [img.naturalWidth, img.naturalHeight]);
        expect(art, `${path}: the wordmark is the lockup with TECHNOLOGIES`).toEqual([290, 106]);
        const h = (await word.boundingBox()).height;
        expect(h, `${path}: the wordmark is header-sized`).toBeLessThanOrEqual(40);
        expect(h, `${path}: big enough to read TECHNOLOGIES`).toBeGreaterThanOrEqual(32);
      }
    }
  });

  /* Inner pages open on the Campus landing's aurora hero: a navy headline on cream (cream on navy in the dark
     theme), the key words in the logo's gradient, and a decorative navy card beside it on wide screens only. */
  test("inner page heroes are the light aurora with a readable headline and a wide-screen card", async ({ page }) => {
    const inner = ["/about.html", "/features.html", "/pricing.html", "/services.html", "/why.html", "/organization.html", "/architecture.html"];
    for (const theme of ["light", "dark"]) {
      await page.addInitScript((t) => localStorage.setItem("scored-theme", t), theme);
      for (const path of inner) {
        await page.setViewportSize({ width: 1366, height: 800 });
        await page.goto(path);
        const look = await page.evaluate(() => {
          const h1 = document.querySelector(".page-hero h1");
          const s = getComputedStyle(h1);
          return { fill: s.webkitTextFillColor, decor: document.querySelectorAll(".sd-decor").length };
        });
        expect(look.fill, `${path} ${theme} headline colour`).toBe(theme === "dark" ? "rgb(248, 244, 234)" : "rgb(15, 46, 92)");
        expect(look.decor, `${path}: the old sun and mountains are gone`).toBe(0);
        const card = page.locator(".page-hero .hero-card");
        await expect(card, `${path}: card beside the headline`).toBeVisible();
        await expect(card).toHaveAttribute("aria-hidden", "true");
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(card, `${path}: no card on a phone`).toBeHidden();
      }
    }
  });

  /* The home banner keeps the product video playing full width behind it (on a phone it sits in its own 16:9 frame
     at the top, so the picture is not cropped away), with the Campus hero's headline, buttons and figures over it in
     cream in both themes. future-gen.css whitens #hero-title with !important, so the headline colour is checked. */
  test("the home banner plays the video full width behind the Campus headline and figures", async ({ page }) => {
    for (const theme of ["light", "dark"]) {
      await page.addInitScript((t) => localStorage.setItem("scored-theme", t), theme);
      for (const width of [1366, 390]) {
        await page.setViewportSize({ width, height: width > 500 ? 800 : 844 });
        await page.goto("/index.html");
        const hero = page.locator(".vx-hero.home-hero");
        const video = hero.locator(".hero-bg #hero-video");
        await expect(video, `${theme} ${width}px: the video is in the banner`).toBeVisible();
        await expect
          .poll(() => video.evaluate((v) => !v.paused && v.currentTime > 0.3), { message: `${theme} ${width}px: it plays` })
          .toBe(true);
        expect(await video.evaluate((v) => [v.muted, v.loop])).toEqual([true, true]);
        // A phone draws the video in a frame about 360 px wide, so it is sent the lighter 360p copy.
        expect(await video.evaluate((v) => v.currentSrc.split("/").pop()), `${width}px: the copy for this width`)
          .toBe(width > 480 ? "hero-video.mp4" : "hero-video-phone.mp4");
        const look = await hero.evaluate((h) => {
          const title = h.querySelector("h1#hero-title");
          return { fill: getComputedStyle(title).webkitTextFillColor, hl: getComputedStyle(title.querySelector(".hl")).backgroundImage };
        });
        expect(look.fill, `${theme} headline colour`).toBe("rgb(248, 244, 234)");
        expect(look.hl, "the key words carry the logo's gradient").toContain("linear-gradient");
        await expect(hero.locator(".hero-trust-bar"), "the figures sit in the banner").toBeVisible();
        const [v, h, title] = await Promise.all([video.boundingBox(), hero.boundingBox(), hero.locator("h1").boundingBox()]);
        if (width > 500) {
          expect(v.width, "the video spans the page").toBeGreaterThanOrEqual(width - 1);
          expect(Math.abs(v.height - h.height), "and the whole banner").toBeLessThanOrEqual(2);
          expect(title.y >= v.y && title.y + title.height <= v.y + v.height, "the headline sits over the video").toBe(true);
        } else {
          expect(v.width, "the phone frame fills the width").toBeGreaterThan(330);
          expect(title.y, "the headline follows the framed video").toBeGreaterThanOrEqual(v.y + v.height);
        }
        const toggle = hero.locator("#hv-toggle");
        await expect(toggle).toHaveAttribute("aria-label", "Pause background video");
        await toggle.click();
        await expect.poll(() => video.evaluate((el) => el.paused)).toBe(true);
        await expect(toggle).toHaveAttribute("aria-label", "Play background video");
      }
    }
  });

  test("no page scrolls sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of everyPage) {
      await page.goto(path);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide, `${path} is ${wide}px wide`).toBeLessThanOrEqual(390);
    }
  });
});
