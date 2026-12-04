import { expect, test, type Page } from "@playwright/test";

const TABS = ["World", "Activities", "Build", "Avatars", "Play", "Relationship", "Club"];

// Collects console errors and uncaught exceptions; tests assert it stays empty.
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

async function openTab(page: Page, label: string): Promise<void> {
  await page.locator(".tabs").getByRole("button", { name: label, exact: true }).click();
}

// A save from before positions, queues, speed, skills, moodlets, the newer
// stats and most appearance fields existed. load() must backfill all of them.
const OLD_SAVE = {
  version: 1,
  time: { day: 3, hour: 14, paused: true },
  money: 400,
  player: {
    id: "player", name: "Alex", pronouns: "they/them",
    appearance: {
      skin: "#f5d4b1", hairColor: "#5a3a23", hair: "wavy", eyes: "hazel",
      face: "oval", body: "average", height: "average",
      outfitColor: "#c97b8a", outfit: "casual",
    },
    traits: ["playful"], hobbies: ["music"],
    stats: { energy: 70, happiness: 60, hunger: 60, hygiene: 70, stress: 30, affection: 60 },
  },
  partner: {
    id: "partner", name: "Sam", pronouns: "they/them",
    appearance: {
      skin: "#e8b687", hairColor: "#1f1a1a", hair: "long", eyes: "brown",
      face: "oval", body: "average", height: "average",
      outfitColor: "#6c8ea4", outfit: "casual",
    },
    traits: ["romantic"], hobbies: ["reading"],
    stats: { energy: 70, happiness: 60, hunger: 60, hygiene: 70, stress: 30, affection: 60 },
  },
  relationship: { affection: 60, stage: "dating", daysTogether: 3, children: [] },
  home: {
    width: 10, height: 8, theme: "cozy",
    items: [
      { id: "a1", kind: "bed", x: 0, y: 0 },
      { id: "a2", kind: "sofa", x: 4, y: 1 },
    ],
  },
  unlockedFurniture: ["bed", "sofa", "fridge", "shower", "tv", "stove", "table", "plant", "lamp", "rug"],
  memories: [],
  log: [],
};

test("every tab opens without console errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  for (const label of TABS) {
    await openTab(page, label);
    await page.waitForTimeout(400);
  }
  expect(errors).toEqual([]);
});

test("an old-format save still loads", async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript((save) => {
    localStorage.setItem("4walls:v1", save);
  }, JSON.stringify(OLD_SAVE));
  await page.goto("/");
  await expect(page.locator(".hud .clock")).toHaveText("Day 3 · 2:00 PM");
  for (const label of TABS) {
    await openTab(page, label);
    await page.waitForTimeout(300);
  }
  expect(errors).toEqual([]);
});

test("club tab shows the venue, pans, zooms and pauses the home clock", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await openTab(page, "Club");

  const canvas = page.locator("canvas.club-canvas");
  await expect(canvas).toHaveAttribute("data-ready", "1");
  await expect(canvas).toHaveAttribute("data-camera", /,/);
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;

  // Drag pans the camera.
  const start = await canvas.getAttribute("data-camera");
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 120, cy + 60, { steps: 6 });
  await page.mouse.up();
  const panned = await canvas.getAttribute("data-camera");
  expect(panned).not.toBe(start);

  // Wheel zooms in.
  const zoomOf = (cam: string | null): number => Number(cam!.split(",")[2]);
  await page.mouse.wheel(0, -400);
  await expect.poll(async () => zoomOf(await canvas.getAttribute("data-camera")))
    .toBeGreaterThan(zoomOf(panned));

  // Fit puts it back.
  await page.getByRole("button", { name: "Fit" }).click();
  await expect(canvas).toHaveAttribute("data-camera", start!);

  await page.waitForTimeout(300); // let the static layer settle
  await page.screenshot({ path: test.info().outputPath("club.png") });

  // The home clock is suspended while at the club…
  const clock = page.locator(".hud .clock");
  const before = await clock.textContent();
  await page.waitForTimeout(3500);
  await expect(clock).toHaveText(before!);

  // …and runs again back home.
  await openTab(page, "World");
  await expect(clock).not.toHaveText(before!, { timeout: 5000 });

  expect(errors).toEqual([]);
});
