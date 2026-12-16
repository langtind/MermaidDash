import { expect, test } from "@playwright/test";
import { createDrawing, deleteDrawing } from "./helpers/api";

/**
 * A diagram opened from a pasted link is usually being viewed, not edited:
 * start with the code panel hidden and the pan tool active. Opening it from
 * the dashboard keeps the editing layout.
 */
test.describe("Editor opened via direct link", () => {
  const createdIds: string[] = [];

  test.afterEach(async ({ request }) => {
    for (const id of createdIds) {
      await deleteDrawing(request, id).catch(() => undefined);
    }
    createdIds.length = 0;
  });

  test("hides code and enables pan on a direct visit, not from the dashboard", async ({
    page,
    request,
  }) => {
    const drawing = await createDrawing(request, {
      name: `Direct link ${Date.now()}`,
      content: "graph TD\n    A[Start] --> B[End]",
    });
    createdIds.push(drawing.id);

    const codePanel = page.locator("[data-code-panel]");
    const panButton = page.getByTitle("Pan (drag to move canvas)");

    await page.goto(`/editor/${drawing.id}`);
    await expect(panButton).toHaveAttribute("aria-pressed", "true");
    await expect(codePanel).toHaveCount(0);

    await page.goto("/");
    await page.locator(`#drawing-card-${drawing.id}`).click();
    await expect(page).toHaveURL(new RegExp(`/editor/${drawing.id}`));
    await expect(panButton).toHaveAttribute("aria-pressed", "false");
    await expect(codePanel).toBeVisible();
  });
});
