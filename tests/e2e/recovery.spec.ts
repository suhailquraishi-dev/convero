/** Failure recovery around the converter frame (src/components/EmbeddedWorkspace.tsx, src/app/embed/error.tsx). */
import { expect, test } from "@playwright/test";
import { converter, guard } from "./helpers";

test("a converter that does not load offers a reload, which brings it back", async ({ page }) => {
  await guard(page);
  await page.clock.install();
  let blocked = true;
  await page.route(/\/embed(\/|\?|$)/, (route) => (blocked ? route.abort() : route.continue()));
  await page.goto("/png-to-jpg");
  const notice = page.getByTestId("converter-trouble");
  // The timer starts once the page is interactive, which can come after the load event.
  await expect(async () => {
    await page.clock.fastForward(16_000);
    await expect(notice).toContainText("did not load", { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  blocked = false;
  await notice.getByRole("button", { name: "Reload converter" }).click();
  await page.clock.fastForward(1_000);
  await expect(converter(page).getByRole("button", { name: /Choose files/ })).toBeVisible();
  await expect(notice).toHaveCount(0);
});

test("a working converter shows no recovery notice", async ({ page }) => {
  await guard(page);
  await page.clock.install();
  await page.goto("/png-to-jpg");
  await expect(converter(page).getByRole("button", { name: /Choose files/ })).toBeVisible();
  await page.clock.fastForward(60_000);
  await expect(page.getByTestId("converter-trouble")).toHaveCount(0);
});
