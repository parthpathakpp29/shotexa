import {expect,type Page} from "@playwright/test";

/** Same render-completion budget as the editor-ready helpers; overflow keeps download disabled. */
export async function waitForWeddingPreview(page:Page) {
  await expect(page.getByTestId("wedding-preview").locator("..")).toHaveAttribute("aria-busy","false",{timeout:30000});
}
