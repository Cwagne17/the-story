import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import type { FeatureCollection, Point } from "geojson";
import { INITIAL_CENTER } from "../../app/lib/atlas/constants";

async function mockExternalAssets(page: Page) {
  await page.route("https://gibs.earthdata.nasa.gov/**", (route) => route.abort());
  await page.route("https://s3.amazonaws.com/elevation-tiles-prod/**", (route) => route.abort());
  await page.route("https://tiles.openfreemap.org/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/planet") {
      await route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: {
        tilejson: "3.0.0", minzoom: 0, maxzoom: 14,
        tiles: ["https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf"],
      } });
    } else if (pathname.endsWith(".png")) {
      await route.fulfill({ headers: { "access-control-allow-origin": "*" }, contentType: "image/png",
        body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGqkAAAAASUVORK5CYII=", "base64") });
    } else {
      await route.fulfill({ headers: { "access-control-allow-origin": "*" }, contentType: "application/x-protobuf", body: "" });
    }
  });
  await page.route("https://upload.wikimedia.org/**", (route) => route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="220"><rect width="400" height="220" fill="#594631"/></svg>',
  }));
}

async function isolateMarkers(page: Page) {
  const data = JSON.parse(await readFile("public/data/biblical-places.geojson", "utf8")) as FeatureCollection<Point, { id: string }>;
  const jerusalem = data.features.find(({ properties }) => properties.id === "a15257a");
  const babylon = data.features.find(({ properties }) => properties.id === "a217d18");
  if (!jerusalem || !babylon) throw new Error("Expected Jerusalem and Babylon in the generated atlas data");
  jerusalem.geometry.coordinates = INITIAL_CENTER;
  await page.route("**/data/biblical-places.geojson", (route) => route.fulfill({ json: { ...data, features: [jerusalem, babylon] } }));
}

test("landing, keyboard-readable search, place imagery and references", async ({ page }, info) => {
  test.skip(info.project.name.includes("mobile") || info.project.name.startsWith("iphone") || info.project.name.startsWith("android"));
  await mockExternalAssets(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Explore the World of Scripture" })).toBeVisible();
  await page.getByRole("button", { name: "Explore the map" }).click();
  const input = page.getByRole("combobox", { name: /Search places/ });
  await input.fill("Jerusalem");
  await expect(page.getByRole("option", { name: /^Jerusalem/ }).first()).toBeVisible();
  await input.press("Enter");
  const place = page.getByRole("complementary", { name: "Jerusalem" });
  await expect(place.getByRole("img")).toBeVisible();
  await expect(place.getByText("31.777° N", { exact: false })).toBeVisible();
  await expect(place.getByRole("button", { name: /^Joshua 10:1/ }).first()).toBeVisible();
  await place.getByRole("button", { name: /View all.*references/ }).click();
  await expect(place.getByText(/Joshua · /)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(place).toHaveCount(0);
});

const ready = (page: Page) => expect(page.locator('main[data-map-status="ready"]')).toBeVisible({ timeout: 15_000 });
const map = (page: Page) => page.locator(".maplibregl-canvas");
const sheet = (page: Page, place: string) => page.getByRole("complementary", { name: place, exact: true });
const atlasNav = (page: Page) => page.getByRole("navigation", { name: "Atlas navigation" });

async function chooseStories(page: Page) {
  if (process.env.NEXT_PUBLIC_STORY_STUDIO === "1") await page.locator(".studio-menu").getByText("Library", {exact:true}).click();
}

async function explore(page: Page) {
  await mockExternalAssets(page);
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Explore the map" }).click();
}

async function find(page: Page, place: string, mobile: boolean) {
  if (mobile) await atlasNav(page).getByRole("button", { name: "Search", exact: true }).click();
  const input = page.getByRole("combobox", { name: /Search places/ });
  await input.fill(place);
  await page.getByRole("option", { name: new RegExp(`^${place}\\b`, "i") }).first().click();
}

async function assertViewport(page: Page) {
  const dimensions = await page.evaluate(() => ({
    width: window.innerWidth, height: window.innerHeight,
    documentWidth: document.documentElement.scrollWidth,
    documentHeight: document.documentElement.scrollHeight,
    shell: document.querySelector("main")!.getBoundingClientRect().toJSON(),
  }));
  expect(dimensions.documentWidth).toBe(dimensions.width);
  expect(dimensions.documentHeight).toBe(dimensions.height);
  expect(dimensions.shell.width).toBe(dimensions.width);
  expect(dimensions.shell.height).toBe(dimensions.height);
}

async function snapshot(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(`${name}.png`);
  await page.screenshot({ path, animations: "disabled", scale: "css" });
  await info.attach(name, { path, contentType: "image/png" });
}

test("desktop overlays, marker selection and pan", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await isolateMarkers(page);
  await explore(page);
  await assertViewport(page);
  await expect(atlasNav(page)).toHaveCount(0);
  const box = await map(page).boundingBox();
  if (!box) throw new Error("Map canvas has no bounds");
  await expect(async () => {
    await map(page).click({ position: { x: box.width / 2, y: box.height / 2 } });
    await expect(sheet(page, "Jerusalem")).toBeVisible({ timeout: 800 });
  }).toPass({ timeout: 8000 });
  await page.mouse.move(120, 130);
  await page.mouse.down();
  await page.mouse.move(175, 155, { steps: 8 });
  await page.mouse.up();
  await expect(sheet(page, "Jerusalem")).toBeVisible();
  await map(page).dblclick({ position: { x: 85, y: 130 } });
  await expect(sheet(page, "Jerusalem")).toBeVisible();
  await map(page).click({ position: { x: 75, y: 140 } });
  await expect(sheet(page, "Jerusalem")).toHaveCount(0);
  await find(page, "Jerusalem", false);
  await find(page, "Babylon", false);
  await expect(sheet(page, "Babylon")).toBeVisible();
  await page.getByRole("button", { name: "Close place details" }).click();
  await expect(sheet(page, "Babylon")).toHaveCount(0);
  const stories = page.locator("header").getByRole("button", { name: "Stories & timeline" });
  await stories.click();
  await chooseStories(page);
  await page.getByRole("button", { name: /journey of Abraham/i }).click();
  await expect(page.getByRole("heading", { name: "From Ur to Haran" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "From Ur to Haran" })).toHaveCount(0);
  await expect(stories).toBeFocused();
});

test("stories and Scripture share the desktop drawer and keep mobile sheets", async ({ page, isMobile }, info) => {
  test.skip(!["desktop-chromium", "iphone-webkit"].includes(info.project.name));
  await mockExternalAssets(page);
  await page.goto("/");
  await ready(page);
  const credits = page.locator(".atlas-map-credits");
  await expect(credits.getByRole("link", { name: "OpenStreetMap contributors", exact: true })).toBeVisible();
  await expect(credits).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  if (isMobile) await page.getByRole("button", { name: "Explore the map" }).click();
  const stories = isMobile ? atlasNav(page).getByRole("button", { name: "Stories" })
    : page.locator("header").getByRole("button", { name: "Stories & timeline" });
  await expect(page.getByRole("button", { name: /Map layers|Map options|More options/ })).toHaveCount(0);
  await stories.click();
  await chooseStories(page);
  await expect(credits).toHaveCount(0);
  const drawer = page.locator("#atlas-reading-drawer");
  const panel = drawer.getByRole("complementary");
  await expect(panel.getByRole("heading", { name: process.env.NEXT_PUBLIC_STORY_STUDIO === "1" ? "Library" : "Stories & timeline" })).toBeVisible();
  await expect(panel.getByText(/The Patriarchs · 4 scenes/)).toBeVisible();
  await expect(panel.getByText("Paul’s Missionary Journeys", { exact: true })).toBeVisible();
  if (!isMobile) {
    await expect(stories).toHaveCount(0);
    const position = await drawer.boundingBox();
    expect(position).toMatchObject({ y: 0, height: page.viewportSize()!.height });
    expect(position!.width).toBeGreaterThan(500);
    expect(position!.x + position!.width).toBe(page.viewportSize()!.width);
    await drawer.evaluate((element) => { element.setAttribute("data-test-drawer", "catalog"); });
  }
  await panel.getByRole("button", { name: /journey of Abraham/i }).click();
  await expect(panel.getByRole("heading", { name: "From Ur to Haran" })).toBeVisible();
  await expect(panel.getByText("The Patriarchs", { exact: true })).toHaveCount(0);
  await expect(panel.getByText("Sources & map notes", { exact: true })).toHaveCount(0);
  await expect(panel.getByText(/Ur marker uses the commonly proposed site/)).toBeVisible();
  await expect(panel.getByRole("link", { name: /Abram Travels to Canaan/ })).toHaveAttribute("href", /esv-global-study-bible/);
  await expect(panel.getByText(/paths are schematic/i)).toHaveCount(0);
  const link = panel.getByRole("button", { name: "Genesis 11:31–12:5" });
  await link.click();
  await expect(panel.getByRole("heading", { name: "Genesis 11:31–12:5" })).toBeFocused();
  if (isMobile) await expect(panel).toHaveAttribute("data-sheet", "full");
  else await expect(drawer).toHaveAttribute("data-test-drawer", "catalog");
  await panel.getByRole("button", { name: "Back to story" }).click();
  await expect(link).toBeFocused();
  await panel.getByRole("button", { name: "All stories" }).click();
  await panel.getByRole("button", { name: /Nahum/ }).click();
  await expect(panel.getByText("Regions in this scene")).toHaveCount(0);
  await expect(panel.getByRole("group", { name: "Featured places" })).toHaveCSS("clip-path", "inset(50%)");
  const elkosh = panel.getByRole("button", { name: "Elkosh (proposed)" });
  await elkosh.focus();
  await elkosh.press("Enter");
  const place = sheet(page, "Elkosh");
  await expect(place).toBeVisible();
  if (!isMobile) {
    await expect(panel.getByRole("heading", { name: "The fall of Nineveh" })).toBeVisible();
    const [card, sidebar] = await Promise.all([place.boundingBox(), drawer.boundingBox()]);
    expect(card!.x + card!.width).toBeLessThan(sidebar!.x);
    await expect(page.locator(".atlas-story-place")).toHaveAttribute("style", /--atlas-place-x/);
  }
  await page.keyboard.press("Escape");
  await expect(panel.getByRole("heading", { name: "The fall of Nineveh" })).toBeVisible();
  if (!isMobile) {
    const input = page.getByRole("combobox", { name: "Search places and stories" });
    const before = await input.boundingBox();
    await input.click();
    await input.fill("Babylon");
    const result = page.getByRole("option", { name: /^Babylon\b/ }).first();
    await expect(result).toBeVisible();
    await expect(panel.getByRole("heading", { name: "The fall of Nineveh" })).toBeVisible();
    expect(await input.boundingBox()).toEqual(before);
    await result.click();
    await expect(sheet(page, "Babylon")).toBeVisible();
    await expect(panel.getByRole("heading", { name: "The fall of Nineveh" })).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await panel.getByRole("button", { name: "All stories" }).click();
  await panel.getByRole("button", { name: "Close story list" }).click();
  await expect(drawer).toHaveCount(0);
  if (!isMobile) await expect(stories).toBeFocused();
});

test("mobile navigation, focus, zoom controls, and Stories", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await explore(page);
  await assertViewport(page);
  await expect(page.locator("header").getByRole("combobox")).toHaveCount(0);
  const nav = atlasNav(page);
  await expect(nav).toBeVisible();
  for (const button of await nav.getByRole("button").all()) {
    const box = await button.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  }
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeVisible();
  const search = nav.getByRole("button", { name: "Search", exact: true });
  await search.click();
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(dialog.getByRole("combobox")).toBeFocused();
  await dialog.getByRole("combobox").fill("Jerusalem");
  await expect(dialog.getByRole("option", { name: /^Jerusalem/ }).first()).toBeVisible();
  const viewport = page.viewportSize()!;
  const shorterHeight = Math.max(250, viewport.height - 180);
  await page.setViewportSize({ ...viewport, height: shorterHeight });
  await expect(dialog.getByRole("combobox")).toBeInViewport();
  await expect(dialog.getByRole("button", { name: "Close search" })).toBeInViewport();
  await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(shorterHeight);
  await page.setViewportSize(viewport);
  await dialog.getByRole("button", { name: "Close search" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(search).toBeFocused();
  await nav.getByRole("button", { name: "Stories", exact: true }).click();
  await chooseStories(page);
  await page.getByRole("button", { name: /journey of Abraham/i }).click();
  await expect(page.getByRole("heading", { name: "From Ur to Haran" })).toBeVisible();
  await nav.getByRole("button", { name: "Explore", exact: true }).click();
  await expect(page.getByRole("heading", { name: "From Ur to Haran" })).toHaveCount(0);
});

test("mobile sheet sizes, scrolling, dismissal, and selection replacement", async ({ page, isMobile }, info) => {
  test.skip(!isMobile);
  await explore(page);
  await find(page, "Jerusalem", true);
  const place = sheet(page, "Jerusalem");
  const close = place.getByRole("button", { name: "Close place details" });
  const expand = place.getByRole("button", { name: "Expand place sheet" });
  await expect(place).toHaveAttribute("data-sheet", "collapsed");
  await expect(place).toHaveCSS("transition-duration", "0.001s");
  await expect(close).toBeVisible();
  await expect(place.getByText("31.777° N", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(place).toHaveAttribute("data-sheet", "collapsed");
  await expand.press("Enter");
  await expect(place).toHaveAttribute("data-sheet", "expanded");
  await expect(place.getByRole("img")).toBeVisible();
  await expect(place.locator("figcaption")).toBeVisible();
  const body = place.locator(".responsive-sheet__body");
  await expect.poll(() => body.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await place.getByRole("button", { name: /View all.*references/ }).click();
  await expect(place.getByText(/Joshua · /)).toBeVisible();
  await expect(place).toHaveAttribute("data-sheet", "expanded");
  await expand.click();
  await expect(place).toHaveAttribute("data-sheet", "full");
  await expect(close).toBeInViewport();
  await assertViewport(page);
  if (info.project.name === "small-mobile" || info.project.name === "mobile-landscape") await snapshot(page, info, "full-screen-place");
  await place.getByRole("button", { name: "Collapse place sheet" }).click();
  await expect(place).toHaveAttribute("data-sheet", "expanded");
  await place.getByRole("button", { name: "Collapse place sheet" }).click();
  await expect(place).toHaveAttribute("data-sheet", "collapsed");
  await map(page).click({ position: { x: 10, y: 76 } });
  await expect(place).toHaveCount(0);
  await find(page, "Jerusalem", true);
  await find(page, "Babylon", true);
  await expect(sheet(page, "Babylon")).toHaveAttribute("data-sheet", "collapsed");
  await page.getByRole("button", { name: "Close place details" }).click();
  await expect(sheet(page, "Babylon")).toHaveCount(0);
});

test("dragging the sheet handle changes height and dismisses it", async ({ page, isMobile }, info) => {
  test.skip(!isMobile);
  await explore(page);
  await find(page, "Jerusalem", true);
  const place = sheet(page, "Jerusalem");
  const touch = info.project.name === "android-chromium" ? await page.context().newCDPSession(page) : null;
  async function dragHandle(delta: number) {
    const handle = place.locator(".responsive-sheet__handle");
    await handle.click({ trial: true });
    const box = (await handle.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (touch) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let step = 1; step <= 6; step++) {
        await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + delta * step / 6 }] });
      }
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      return;
    }
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + delta, { steps: 6 });
    await page.mouse.up();
  }
  await dragHandle(-65);
  await expect(place).toHaveAttribute("data-sheet", "expanded");
  await dragHandle(65);
  await expect(place).toHaveAttribute("data-sheet", "collapsed");
  await dragHandle(65);
  await expect(place).toHaveCount(0);
});

test("touch selects a visible marker and tapping empty map clears it", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await isolateMarkers(page);
  await explore(page);
  const canvas = await map(page).boundingBox();
  if (!canvas) throw new Error("Map canvas has no bounds");
  await expect(async () => {
    await page.touchscreen.tap(canvas.width / 2, canvas.height / 2);
    await expect(sheet(page, "Jerusalem")).toHaveAttribute("data-sheet", "collapsed", { timeout: 1000 });
  }).toPass({ timeout: 6000 });
  await page.touchscreen.tap(14, 78);
  await expect(sheet(page, "Jerusalem")).toHaveCount(0);
});

test("viewport resize keeps map and selected place usable", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await explore(page);
  await find(page, "Jerusalem", false);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(atlasNav(page)).toBeVisible();
  await expect(sheet(page, "Jerusalem")).toHaveAttribute("data-sheet", "collapsed");
  await expect(map(page)).toHaveJSProperty("clientWidth", 390);
  await assertViewport(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(atlasNav(page)).toHaveCount(0);
  await expect(sheet(page, "Jerusalem")).toBeVisible();
  await expect(map(page)).toHaveJSProperty("clientWidth", 1440);
  await assertViewport(page);
});

test("visual states @visual", async ({ page, isMobile }, info) => {
  test.skip(!["desktop-chromium", "iphone-webkit"].includes(info.project.name));
  await mockExternalAssets(page);
  await page.goto("/");
  await ready(page);
  await snapshot(page, info, "landing");
  await page.getByRole("button", { name: "Explore the map" }).click();
  await snapshot(page, info, "default-map");
  if (isMobile) {
    await info.attach("mobile-navigation", { body: await atlasNav(page).screenshot({ scale: "css" }), contentType: "image/png" });
    await atlasNav(page).getByRole("button", { name: "Search" }).click();
  }
  await page.getByRole("combobox").fill("Jerusalem");
  await expect(page.getByRole("option").first()).toBeVisible();
  await snapshot(page, info, "search");
  await page.getByRole("option", { name: /^Jerusalem/ }).first().click();
  await snapshot(page, info, "selected-place");
  if (isMobile) {
    await page.getByRole("button", { name: "Expand place sheet" }).click();
    await expect(sheet(page, "Jerusalem").getByRole("img")).toBeVisible();
    await snapshot(page, info, "expanded-place");
    await page.getByRole("button", { name: "Expand place sheet" }).click();
    await snapshot(page, info, "full-screen-place");
  }
  await page.getByRole("button", { name: "Close place details" }).click();
  await page.getByRole("button", { name: isMobile ? "Stories" : "Stories & timeline", exact: true }).click();
  await chooseStories(page);
  await snapshot(page, info, "stories");
  await page.getByRole("button", { name: /journey of Abraham/i }).click();
  await snapshot(page, info, "story-scene");
  await page.getByRole("button", { name: "Genesis 11:31–12:5" }).click();
  await expect(page.getByRole("region", { name: "Chapter 11" })).toBeVisible();
  await snapshot(page, info, "story-scripture");
});

test("isolated control appearance @visual", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await explore(page);
  // Keep this comparison independent of external map tiles, focus, and system fonts.
  const style = `
    .atlas-map { visibility: hidden; }
    .atlas-search, .atlas-search *, .atlas-search input::placeholder, .atlas-mobile-nav button { color: transparent !important; }
    :focus-visible { outline: none !important; }
  `;
  const options = { scale: "css" as const, animations: "disabled" as const, maxDiffPixelRatio: 0.012 };
  await page.addStyleTag({ content: style });
  await expect(page.locator(".atlas-search")).toHaveScreenshot("desktop-search.png", options);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(atlasNav(page)).toHaveScreenshot("mobile-navigation.png", options);
});

test("real OpenFreeMap tile and atlas data smoke @live", async ({ page }, info) => {
  test.skip(process.env.PLAYWRIGHT_LIVE_MAP !== "1" || info.project.name !== "desktop-chromium");
  const tile = page.waitForResponse((response) => response.ok()
    && /^https:\/\/tiles\.openfreemap\.org\/.+\/\d+\/\d+\/\d+\.(?:pbf|png)/.test(response.url()));
  await page.goto("/");
  await ready(page);
  await tile;
  await expect(map(page)).toBeVisible();
});

test("browser metadata and install manifest point to supplied assets", async ({ page, request }, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await mockExternalAssets(page);
  await page.goto("/");
  await expect(page).toHaveTitle("The Story");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\/thestory\.chriswagner\.dev\/?$/);
  await expect(page.locator('link[rel="icon"][href="/favicon.ico"]')).toHaveCount(1);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/apple-touch-icon.png");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://thestory.chriswagner.dev/icon-1024x1024.png");
  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.ok()).toBe(true);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({ name: "The Story", start_url: "/", scope: "/", display: "standalone", theme_color: "#17110c" });
  expect(manifest.icons.map((icon: { purpose: string; sizes: string }) => [icon.purpose, icon.sizes])).toEqual([
    ["any", "192x192"], ["any", "512x512"], ["maskable", "192x192"], ["maskable", "512x512"],
  ]);
  const icons = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((elements) => elements.map((element) => element.getAttribute("href")!));
  for (const path of new Set([...icons, ...manifest.icons.map((icon: { src: string }) => icon.src), "/icon-1024x1024.png"])) {
    expect((await request.get(path as string)).ok(), String(path)).toBe(true);
  }
});

test("Scripture is loaded on demand, switches editions, and restores location", async ({ page, isMobile }, info) => {
  test.skip(!["desktop-chromium", "iphone-webkit"].includes(info.project.name));
  const assets: string[] = [];
  const externalScripture: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/scripture/")) assets.push(url.pathname);
    if (["www.esv.org", "ebible.org", "berean.bible"].includes(url.hostname)) externalScripture.push(request.url());
  });
  let release: () => void = () => {};
  const hold = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/scripture/web/jos/10.json", async (route) => {
    await hold;
    await route.continue();
  });
  try {
    await explore(page);
    await find(page, "Jerusalem", isMobile);
    const place = sheet(page, "Jerusalem");
    if (isMobile) await place.getByRole("button", { name: "Expand place sheet" }).click();
    expect(assets).toHaveLength(0);
    await place.getByRole("button", { name: "Joshua 10:1", exact: true }).click();
    const reader = sheet(page, "Joshua 10:1");
    await expect(reader).toBeVisible();
    await expect(place).not.toBeVisible();
    if (isMobile) await expect(reader).toHaveAttribute("data-sheet", "full");
    const translation = reader.getByRole("button", { name: /^Translation:/ });
    const choose = async (edition: "BSB" | "WEB") => {
      await translation.click();
      const options = reader.getByRole("group", { name: "Available translations" });
      await options.getByRole("button", { name: new RegExp(`^${edition} —`) }).click();
      await expect(translation).toBeFocused();
    };
    await expect(translation).toHaveText("BSB");
    await expect(reader.locator(".scripture-text")).toContainText("Adoni-zedek");
    expect(assets).toEqual(["/scripture/translations.json", "/scripture/bsb/jos/10.json"]);
    await reader.getByRole("button", { name: "Show footnote" }).first().click();
    await expect(reader.getByText(/Forms of the Hebrew/)).toBeVisible();
    await reader.getByRole("button", { name: "Hide footnote" }).click();
    await choose("WEB");
    await expect(reader.getByText("Loading WEB Scripture…")).toBeVisible();
    await choose("BSB");
    await expect(reader.locator(".scripture-text")).toContainText("Adoni-zedek");
    const delayedWeb = page.waitForResponse((response) => response.url().endsWith("/scripture/web/jos/10.json"));
    release();
    await delayedWeb;
    await expect(translation).toHaveText("BSB");
    await expect(reader.locator(".scripture-text")).toContainText("Adoni-zedek");
    await choose("WEB");
    await expect(reader.locator(".scripture-text")).toContainText("Adoni-Zedek");
    await expect(reader.locator(".scripture-selected")).toHaveCount(0);
    await expect(reader.getByText(/American Protestant edition. Public domain/)).not.toBeVisible();
    await reader.getByText("About this translation", { exact: true }).click();
    await expect(reader.getByText(/American Protestant edition. Public domain/)).toBeVisible();
    await snapshot(page, info, "scripture-reader");
    await expect(reader.getByRole("button", { name: "Copy Scripture" })).toHaveCount(0);
    await reader.getByRole("button", { name: "Read full chapter" }).click();
    await expect(sheet(page, "Joshua 10").locator(".scripture-selected").first()).toContainText("Adoni-Zedek");
    await page.getByRole("button", { name: "Next chapter" }).click();
    await expect(sheet(page, "Joshua 11").locator(".scripture-text")).toBeVisible();
    await page.getByRole("button", { name: "Back to place details" }).click();
    await expect(place).toBeVisible();
    if (isMobile) await expect(place).toHaveAttribute("data-sheet", "expanded");
    await expect(place.getByRole("button", { name: "Joshua 10:1", exact: true })).toBeFocused();
    expect(externalScripture).toHaveLength(0);

    await page.reload();
    await page.getByRole("button", { name: "Explore the map" }).click();
    await find(page, "Jerusalem", isMobile);
    if (isMobile) await place.getByRole("button", { name: "Expand place sheet" }).click();
    await place.getByRole("button", { name: "Joshua 10:1", exact: true }).click();
    await expect(sheet(page, "Joshua 10:1").getByRole("button", { name: "Translation: WEB" })).toBeVisible();
  } finally {
    release();
  }
});

test("Scripture chapter errors recover and story references preserve the scene", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await page.route("**/scripture/bsb/gen/11.json", (route) => route.fulfill({ status: 503 }), { times: 1 });
  await explore(page);
  await page.getByRole("button", { name: "Stories & timeline" }).click();
  await chooseStories(page);
  await page.getByRole("button", { name: /journey of Abraham/i }).click();
  const link = page.getByRole("button", { name: "Genesis 11:31–12:5" });
  await link.click();
  const reader = sheet(page, "Genesis 11:31–12:5");
  await expect(reader.getByText("The Scripture text could not be loaded.")).toBeVisible();
  await reader.getByRole("button", { name: "Try again" }).click();
  await expect(reader.getByRole("region", { name: "Chapter 11" })).toBeVisible();
  await expect(reader.getByRole("region", { name: "Chapter 12" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(reader).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "From Ur to Haran" })).toBeVisible();
  await expect(link).toBeFocused();
});

test("scene navigation scales past four and whole chapters use a compact reader", async ({ page, isMobile }, info) => {
  test.skip(!["desktop-chromium", "iphone-webkit"].includes(info.project.name));
  await explore(page);
  await page.getByRole("button", { name: isMobile ? "Stories" : "Stories & timeline", exact: true }).click();
  await chooseStories(page);
  await expect(page.getByRole("button", { name: /The Journey of Abraham.*4 scenes/ })).toBeVisible();
  await page.getByRole("button", { name: /The Gospels/ }).click();
  if (!isMobile) {
    await page.setViewportSize({ width: 900, height: 900 });
    const dock = page.locator(".timeline-dock");
    expect(await dock.evaluate((el) => el.getBoundingClientRect().right)).toBeLessThanOrEqual(900);
  }
  const scenes = page.getByRole("navigation", { name: "The Gospels scenes" });
  await expect(scenes.getByText("Scene 1 of 5")).toBeVisible();
  for (let index = 0; index < 4; index++) await scenes.getByRole("button", { name: "Next scene" }).click();
  const active = scenes.getByRole("button", { name: "The resurrection and Emmaus" });
  await expect(active).toHaveAttribute("aria-current", "step");
  await expect(active).toBeInViewport();
  await expect(scenes.getByRole("button", { name: "Next scene" })).toBeDisabled();
  await page.getByRole("button", { name: "All stories", exact: true }).click();
  await page.getByRole("button", { name: /The Journey of Abraham/ }).click();
  await page.getByRole("button", { name: "The return to Canaan" }).click();
  await page.getByRole("button", { name: "Genesis 13", exact: true }).click();
  const reader = sheet(page, "Genesis 13");
  await expect(reader.getByRole("region", { name: "Chapter 13" })).toBeVisible();
  await expect(reader.getByRole("button", { name: /Read full chapter|Selected passage/ })).toHaveCount(0);
  const picker = reader.getByRole("button", { name: "Translation: BSB" });
  await picker.click();
  const options = reader.getByRole("group", { name: "Available translations" });
  const [button, menu] = await Promise.all([picker.boundingBox(), options.boundingBox()]);
  expect(menu!.y).toBeGreaterThanOrEqual(button!.y + button!.height);
  expect(menu!.x + menu!.width).toBeCloseTo(button!.x + button!.width, 0);
  await expect(options.getByRole("button", { name: "WEB — World English Bible" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(options).toHaveCount(0);
  await expect(picker).toBeFocused();
  await expect(reader).toBeVisible();
  await reader.getByRole("button", { name: "Next chapter" }).click();
  await expect(sheet(page, "Genesis 14").getByRole("region", { name: "Chapter 14" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Read full chapter|Selected passage/ })).toHaveCount(0);
});

test("birth study presents both accounts in one scene with transparent scales", async ({ page, isMobile }, info) => {
  test.skip(!["desktop-chromium", "iphone-webkit"].includes(info.project.name));
  await explore(page);
  await page.getByRole("button", { name: isMobile ? "Stories" : "Stories & timeline", exact: true }).click();
  await chooseStories(page);
  await page.getByRole("button", { name: /Jesus’s Birth/ }).press("Enter");
  await expect(page.getByRole("heading", { name: "Jesus’s Birth" })).toBeVisible();
  await expect(page.locator(".story-scene-nav")).toHaveCount(0);
  const scales = page.locator(".maplibregl-ctrl-scale");
  await expect(scales.first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(scales).toHaveText([/km/, /mi/]);
  if (isMobile) {
    const initialScale = await scales.first().innerText();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(scales.first()).not.toHaveText(initialScale);
  }
  const passage = page.getByRole("button", { name: "Luke 2:1–21", exact: true });
  await passage.press("Enter");
  await expect(sheet(page, "Luke 2:1–21").getByRole("region", { name: "Chapter 2" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(passage).toBeFocused();
  await expect(page.getByRole("button", { name: "Matthew 2:13–23" })).toBeVisible();
  const dock = page.locator(".timeline-dock");
  expect(await dock.evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
  await assertViewport(page);
});

for (const mode of ["terrain", "water"]) test(`${mode} preview switches with the keyboard and survives missing raster tiles`, async ({ page }, info) => {
  test.skip(!["desktop-chromium", "iphone-webkit"].includes(info.project.name));
  await mockExternalAssets(page);
  await page.goto(`/?${mode}=B`);
  await ready(page);
  await page.getByRole("button", { name: "Explore the map" }).click();
  const preview = page.getByRole("group", { name: "Compare " + mode });
  await expect(preview.getByRole("button", { name: mode === "terrain" ? /Hand-colored/ : /Balanced/ })).toHaveAttribute("aria-pressed", "true");
  const scale = await page.locator(".maplibregl-ctrl-scale").allTextContents();
  for (const id of ["A", "C", "B"]) {
    const button = preview.getByRole("button", { name: new RegExp("^" + id + " ·") });
    await button.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(new RegExp(mode + "=" + id));
    await expect(page.locator(".maplibregl-ctrl-scale")).toHaveText(scale);
    await assertViewport(page);
  }
});

test("Studio edits, previews and reopens local stories", async ({page,isMobile},info)=>{
  test.skip(process.env.NEXT_PUBLIC_STORY_STUDIO!=="1" || !["desktop-chromium","iphone-webkit"].includes(info.project.name));
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("dialog",dialog=>dialog.accept());
  await page.addInitScript(()=>{
    Object.defineProperty(window,"showOpenFilePicker",{value:undefined});
    Object.defineProperty(window,"showSaveFilePicker",{value:undefined});
  });
  await explore(page);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  const click=(name:string)=>button(name).click();
  await click(isMobile?"Stories":"Stories & timeline");
  await button("Studio").press("Enter");
  await expect(page).toHaveTitle("THE STORY Studio");
  await page.getByLabel("Story title").fill("A local story");
  await expect(page.getByLabel("Story title")).toHaveValue("A local story");
  const storyTitle=page.getByLabel("Story title");
  await storyTitle.dblclick();
  await expect.poll(()=>storyTitle.evaluate((el:HTMLInputElement)=>el.selectionEnd!-el.selectionStart!)).toBe(13);
  await expect(button("Objects")).toHaveCount(0);
  if(!isMobile) await expect(page.locator(".studio-drawer.right")).toHaveCSS("width","540px");
  const camera=await button("Capture camera").boundingBox();
  const add=await button("Add to map").boundingBox();
  expect(camera!.x).toBeLessThan(add!.x);
  expect(add!.y).toBeGreaterThan((await page.locator(".studio-header").boundingBox())!.height);
  await page.getByLabel("Scene title").fill("The first scene");
  await expect(page.getByLabel("Scene name")).toHaveValue("The first scene");
  await expect(page.getByText("Unsaved",{exact:true})).toBeVisible();
  await click("Collapse editor");
  await expect(button("Capture camera")).toBeVisible();
  await click("Open editor");
  await expect(page.getByLabel("Scene name")).toHaveValue("The first scene");
  await page.getByLabel("Tab name").fill("First");
  await page.getByLabel("Description").fill("**Notes** [Source](https://example.org)");
  await click("Bible");
  const verse=(number:number)=>page.locator('[data-address="2:'+number+'"]').first();
  if(!isMobile){
    const note=page.locator(".verse-note").first();
    await note.hover();
    await expect(note.getByRole("tooltip")).toBeVisible();
    await page.mouse.move(600,300);
  }
  await verse(1).click();
  await verse(2).press("Enter");
  await expect(verse(1)).toHaveAttribute("aria-pressed","true");
  await click("Highlight Gold");
  await expect(button("Highlight Gold")).toHaveAttribute("aria-pressed","true");
  await click("Add reference");
  await expect(verse(2)).toHaveAttribute("aria-pressed","false");
  await page.locator(".chapter-trigger").click();
  await expect(page.getByLabel("Bible passage")).toHaveValue("Luke 2");
  await page.getByLabel("Bible passage").fill("");
  await expect(page.locator(".book-results button")).toHaveCount(0);
  await page.getByLabel("Bible passage").fill("Cor");
  if(isMobile) await click("1 Corinthians");
  else await expect(button("2 Corinthians 13")).toBeVisible();
  await click("1 Corinthians 13");
  await expect(button("1 Corinthians 13")).toBeVisible();
  await click("Next chapter");
  await expect(button("1 Corinthians 14")).toBeVisible();
  await click("Collapse Bible");
  await click("Capture camera");
  await click("Add to map");
  await click("Route");
  await page.getByLabel("Route label").fill("Judean journey");
  for(const name of ["Nazareth","Bethlehem"]){
    await page.getByLabel("Find a place").fill(name);
    await page.locator(".result").first().click();
  }
  await click("Add route");
  await click("Routes");
  await page.getByRole("button",{name:/Judean journey/}).click();
  await expect(page.getByLabel("Route label")).toHaveValue("Judean journey");
  await click("Solid");
  await click("Teal");
  await expect(button("Update route")).toHaveCount(0);
  await expect(page.locator(".drawer-body .delete-object")).toHaveAccessibleName("Remove route");
  await click("Routes");
  await expect(page.locator(".route-table .object-swatch")).toHaveCSS("background-color","rgb(96, 186, 176)");
  await click("Places");
  await expect(page.locator(".place-table button")).toHaveCount(2);
  await page.locator(".place-table button").first().click();
  await expect(page.getByLabel("Find a place")).toHaveCount(0);
  await expect(page.getByLabel("Latitude",{exact:true})).not.toBeEditable();
  await click("Rose");
  await click("Places");
  await expect(page.locator(".place-table .object-swatch").first()).toHaveCSS("background-color","rgb(218, 142, 152)");
  await click("Add to map");
  await click("Region");
  await page.getByLabel("Label",{exact:true}).fill("Example region");
  await page.getByLabel("GeoJSON area").fill('{"type":"Polygon","coordinates":[[[34,31],[36,31],[35,32],[34,31]]]}');
  await click("Sage");
  await click("Add region");
  await click("Regions");
  await click("Example region");
  await expect(button("Update region")).toHaveCount(0);
  await click("Clay");
  await click("Previous view");
  await expect(button("Example region")).toBeVisible();
  await expect(page.locator(".region-table .object-swatch")).toHaveCSS("background-color","rgb(212, 124, 88)");
  await click("Scene picker");
  await click("New scene");
  await click("Previous scene");
  await click("Preview");
  await expect(page.getByRole("link",{name:"Source"})).toHaveAttribute("href","https://example.org");
  await expect(button("Luke 2:1–2")).toBeVisible();
  const download=page.waitForEvent("download");
  await click("Save");
  const path=await (await download).path();
  const data=JSON.parse(await readFile(path,"utf8"));
  expect(data.scenes).toHaveLength(2);
  expect(data.scenes[0].routeLabels).toEqual(["Judean journey"]);
  expect(Object.keys(data.scenes[0].highlights)).toHaveLength(2);
  expect(data.scenes[0].map.routes[0]).toHaveLength(2);
  expect(data.scenes[0].map.routeStyles).toEqual([{line:"solid", color:"#60bab0"}]);
  expect(Object.values(data.scenes[0].map.placeColors)).toContain("#da8e98");
  expect(data.scenes[0].map.regions[0].color).toBe("#d47c58");
  await click("Story file");
  await expect(button("Jesus’s Birth")).toHaveCount(0);
  await expect(button("Export JSON")).toHaveCount(0);
  await click("New story");
  await expect(page.getByLabel("Story title")).toHaveValue("");
  await click("Story file");
  await click("Open JSON…");
  await page.locator('input[type=file]').first().setInputFiles({name:"story.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
  await expect(page.getByLabel("Scene name")).toHaveValue("The first scene");
  await assertViewport(page);
  expect(errors).toEqual([]);
});

test("Studio reuses the saved file and refuses to overwrite external edits", async ({page},info)=>{
  test.skip(process.env.NEXT_PUBLIC_STORY_STUDIO!=="1" || info.project.name!=="desktop-chromium");
  await page.addInitScript(()=>{
    Object.defineProperty(window,"showSaveFilePicker",{value:async()=>{
      const directory=await navigator.storage.getDirectory();
      const count=Number(sessionStorage.getItem("picks"))+1;
      sessionStorage.setItem("picks",String(count));
      return directory.getFileHandle("draft.json",{create:true});
    }});
  });
  await explore(page);
  const click=(name:string)=>page.getByRole("button",{name,exact:true}).click();
  await click("Stories & timeline");
  await click("Studio");
  const title=page.getByLabel("Story title");
  for(const name of ["First","Second"]){
    await title.fill(name);
    await click("Save");
    await expect(page.locator(".save-state")).toHaveText("");
  }
  expect(await page.evaluate(async()=>{
    const dir=await navigator.storage.getDirectory();
    const handle=await dir.getFileHandle("draft.json");
    const content=JSON.parse(await (await handle.getFile()).text());
    const writer=await handle.createWritable();
    await writer.write("external edit");
    await writer.close();
    return [sessionStorage.getItem("picks"),content.title];
  })).toEqual(["1","Second"]);
  await title.fill("Third");
  await click("Save");
  await expect(page.getByText(/File changed elsewhere/)).toBeVisible();
  await page.reload();
  await click("Stories & timeline");
  await click("Studio");
  const status = page.locator(".save-state");
  await expect(status).toHaveText("Draft restored");
  await expect(page.locator(".studio-feedback")).toHaveCount(0);
  const restore = page.getByRole("button", {name: "Return to scene view"});
  await restore.hover();
  expect(await restore.evaluate(el => getComputedStyle(el, "::after").content)).toContain("Return to scene view");
  await restore.press("Tab");
  expect(await page.locator(":focus").evaluate(el => getComputedStyle(el, "::after").content)).toContain("Preview");
  await expect(status).toHaveText("Unsaved");
  await expect(title).toHaveValue("Third");
});

test("Studio selects authored objects directly on the map",async ({page},info)=>{
  test.skip(process.env.NEXT_PUBLIC_STORY_STUDIO!=="1" || info.project.name!=="desktop-chromium");
  await isolateMarkers(page);
  await explore(page);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  const click=(name:string)=>button(name).click();
  await click("Stories & timeline");
  await click("Studio");
  const selectCenter=async (action:string)=>{
    await expect(async()=>{
      await map(page).click({position:{x:720,y:450}});
      await expect(button(action)).toBeVisible({timeout:900});
    }).toPass({timeout:7000});
    await click(action);
  };
  await click("Add to map");
  await click("Place");
  await page.getByLabel("Find a place").fill("Jerusalem");
  await page.locator(".result").first().click();
  await expect(button("Remove place")).toBeVisible();
  await expect(button("Add place")).toHaveCount(0);
  await click("Scene details");
  await click("Return to scene view");
  await selectCenter("Remove place");
  await click("Add to map");
  await click("Route");
  for(const coord of ["32.5,33","32.5,39"]){
    await page.getByLabel("Waypoint coordinates").fill(coord);
    if (coord.endsWith("33")) await page.getByLabel("Waypoint coordinates").press("Enter");
    else await click("Add waypoint");
  }
  await click("Add route");
  await selectCenter("Remove route");
  await click("Add to map");
  await click("Region");
  await page.getByLabel("Label",{exact:true}).fill("Test");
  await page.getByLabel("GeoJSON area").fill('{"type":"Polygon","coordinates":[[[33,30],[39,30],[39,35],[33,35],[33,30]]]}');
  await click("Add region");
  await click("Scene details");
  await click("Return to scene view");
  await selectCenter("Remove region");
  await click("Regions");
  await expect(page.getByText("Use + to add a region.")).toBeVisible();
});

test("Studio remembers introduction dismissal and edits a custom place", async ({page}, info) => {
  test.skip(process.env.NEXT_PUBLIC_STORY_STUDIO !== "1" || !["desktop-chromium","iphone-webkit"].includes(info.project.name));
  const button = (name: string) => page.getByRole("button", {name, exact:true});
  await explore(page);
  await button("Dismiss Studio introduction").click();
  await explore(page);
  await expect(button("Open Studio")).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem("the-story:studio-intro:0.3"));
  await explore(page);
  await button("Open Studio").click();
  await button("Add to map").click();
  await button("Place").click();
  await map(page).click({position: info.project.name === "iphone-webkit" ? {x:170,y:255} : {x:520,y:370}});
  await expect(button("Remove place")).toBeVisible();
  await page.getByLabel("Label",{exact:true}).fill("Camp");
  await page.getByLabel("Latitude",{exact:true}).fill("32.4");
  await button("Rose").click();
  await button("Places").click();
  await page.locator(".place-table button").filter({hasText:"Camp"}).click();
  await expect(page.getByLabel("Latitude",{exact:true})).toHaveValue("32.4");
  await expect(button("Rose")).toHaveAttribute("aria-pressed","true");
});

test("Library keeps the curated collection accessible to guests", async ({page, isMobile}) => {
  test.skip(process.env.NEXT_PUBLIC_STORY_STUDIO !== "1");
  await explore(page);
  const button = (name:string) => page.getByRole("button",{name,exact:true});
  await button(isMobile ? "Stories" : "Stories & timeline").click();
  await expect(button("Sign in")).toBeVisible();
  await button("Library").click();
  await button("My Stories").click();
  await expect(page.getByText(/work locally in Studio/)).toBeVisible();
  await button("Featured").click();
  await page.getByLabel("Filter stories").fill("paul");
  await expect(page.getByText("Nahum",{exact:true})).toHaveCount(0);
  await expect(page.getByText("Paul’s Missionary Journeys", {exact:true})).toBeVisible();
  await assertViewport(page);
});

test("Library signs in, syncs, reopens, detects conflicts and deletes private stories", async ({page,isMobile}) => {
  test.skip(process.env.NEXT_PUBLIC_STORY_LIBRARY !== "https://api.example.test/library");
  const id = "cd329931-8301-4f6a-9b66-4527a3ba0289";
  const info = { id, revision: 1, title: "Journey", scenes: 1, updated: "2026-12-22T00:00:00Z" };
  let deleted = false;
  let conflict = false;
  let stored = "";
  let pending = "";
  const button = (name:string) => page.getByRole("button",{name,exact:true});
  const menu = () => button(isMobile ? "Stories" : "Stories & timeline").click();
  await page.route("https://login.example.test/oauth2/authorize**", route => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get("code_challenge_method")).toBe("S256");
    const callback = params.get("redirect_uri")+"?code=testing&state="+params.get("state");
    return route.fulfill({contentType:"text/html",body:"<script>location.replace("+JSON.stringify(callback)+")</script>"});
  });
  await page.route("https://login.example.test/oauth2/token", route => {
    expect(route.request().postData()).toContain("code_verifier=");
    const token = Buffer.from(JSON.stringify({sub:"reader",iss:"https://issuer.example.test",aud:"browser",exp:Date.now()/1000+3600})).toString("base64url");
    return route.fulfill({ json:{access_token:"test-session", token_type:"Bearer", expires_in:3600, id_token:"e30."+token+".test"} });
  });
  await page.route("https://api.example.test/library", async route => {
    expect(route.request().headers().authorization).toBe("Bearer test-session");
    const body = route.request().postDataJSON();
    switch(body.action) {
      case "upload": return route.fulfill({json:{url:"https://files.example.test/stage",fields:{},upload:id}});
      case "save":
        if (conflict) return route.fulfill({status:409,json:{}});
        stored = pending;
        info.title = JSON.parse(stored).title;
        if (body.target) {
          expect(body.target.revision).toBe(info.revision);
          info.revision++;
        }
        return route.fulfill({json:info});
      case "list": return route.fulfill({json:{items:deleted ? [] : [info]}});
      case "open": return route.fulfill({json:{url:"https://files.example.test/file",info}});
      case "delete": deleted = true; return route.fulfill({json:{}});
      default: throw Error("Unexpected request");
    }
  });
  // WebKit omits file parts from intercepted multipart requests. Serialize the test upload first.
  await page.addInitScript(() => {
    const send = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      if (input === "https://files.example.test/stage" && init?.body instanceof FormData) {
        const file = init.body.get("file");
        if (!(file instanceof File)) throw Error("Missing story file");
        return send(input, { ...init, body: await file.text() });
      }
      return send(input, init);
    };
  });
  await page.route("https://files.example.test/stage", route => {
    const data = route.request().postDataBuffer()!.toString();
    pending = data.slice(data.indexOf("{"),data.lastIndexOf("}")+1);
    return route.fulfill({status:204});
  });
  await page.route("https://files.example.test/file", route => route.fulfill({body:stored,contentType:"application/json"}));
  await explore(page);
  await menu();
  await Promise.all([page.waitForResponse("https://login.example.test/oauth2/token"), button("Sign in").click()]);
  await expect(button("My Stories")).toHaveAttribute("aria-pressed","true");
  await button("Close story list").click();
  await menu();
  await expect(button("Sign out")).toBeVisible();
  await button("Studio").click();
  const title = page.getByLabel("Story title");
  await title.fill("Journey");
  await button("Story file").click();
  await button("Save to My Stories").click();
  await expect(page.locator(".save-state")).toHaveText("Synced");
  await title.fill("New journey");
  await expect.poll(()=>info.revision).toBe(2);
  await button("Return to atlas").click();
  await menu();
  await button("Library").click();
  await button("My Stories").click();
  await page.getByRole("button",{name:/^New journey/}).click();
  await expect(title).toHaveValue("New journey");
  conflict = true;
  await title.fill("Conflicting edit");
  await button("Save").click();
  await expect(page.getByText(/Story changed elsewhere/)).toBeVisible();
  await expect(page.locator(".save-state")).toHaveText("Unsaved");
  page.on("dialog",dialog=>dialog.accept());
  await button("Return to atlas").click();
  await menu();
  await button("Library").click();
  await button("My Stories").click();
  await button("Delete New journey").click();
  await expect.poll(()=>deleted).toBe(true);
});
