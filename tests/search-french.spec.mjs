import { expect, test } from "@playwright/test";

for (const [plain, french] of [["pates", "pâtes"], ["oeuf", "œuf"], ["crepe", "crêpe"]]) {
  test(`searching for ${plain} and ${french} returns the same recipes in the same order`, async ({ page }) => {
    const results = page.locator("[data-search-page-results] .search-hit-title");
    const suggestions = page.locator("[data-search-results] .search-hit-title");

    await page.goto(`./recherche/?q=${encodeURIComponent(french)}`);
    await expect(results.first()).toBeVisible();
    const titles = await results.allTextContents();
    expect(titles.some((title) => title.toLowerCase().includes(french))).toBe(true);

    await page.goto(`./recherche/?q=${plain}`);
    await expect(results).toHaveText(titles);
    await page.goto("./");
    await page.getByLabel("Chercher une recette").fill(plain);
    await expect(suggestions).toHaveText(titles.slice(0, 8));
  });
}

test("search ignores Cooklang metadata keys but includes preparation steps", async ({ page }) => {
  const search = page.getByLabel("Chercher une recette");
  await page.goto("./");
  await search.fill("servings");
  await expect(page.locator("[data-search-results] .search-empty")).toContainText("Aucune recette");
  await search.fill("bords soient caramelises");
  await expect(page.locator("[data-search-results]")).toContainText("Salade de riz noir, butternut rôtie");
});
