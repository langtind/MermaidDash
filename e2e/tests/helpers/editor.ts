import type { Page } from "@playwright/test";

/**
 * Show the Monaco code panel. A direct visit to /editor/:id (goto, reload)
 * opens in viewing mode with the panel collapsed to a "Code" button.
 */
export async function openCodePanel(page: Page): Promise<void> {
  const codeButton = page.getByRole("button", { name: "Code", exact: true });
  if (await codeButton.isVisible()) {
    await codeButton.click();
  }
}
