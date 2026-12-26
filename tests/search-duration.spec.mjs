import { expect, test } from "@playwright/test";

test("search distinguishes explicit totals, zero cooking time and unknown durations", async ({ page }) => {
  const recipes = [
    { title: "Test cold", metadata: { prepTime: "15 min", cookTime: "0 min" } },
    { title: "Test missing", metadata: { prepTime: "15 min" } },
    { title: "Test invalid", metadata: { prepTime: "5 min", cookTime: "5-10 min" } },
    { title: "Test parallel", metadata: { prepTime: "20 min", cookTime: "30 min", time: "40 min" } },
    { title: "Test rest", metadata: { time: "1 h 15 min" } },
  ];
  await page.route("**/search.json", (route) => route.fulfill({ json: { recipes } }));
  await page.goto("./");
  await page.getByLabel("Chercher une recette").fill("Test");
  const results = page.locator("[data-search-results]");
  const select = results.getByLabel("Durée totale");
  const titles = results.locator(".search-hit-title");
  await expect(titles).toHaveCount(5);
  await select.selectOption("under20");
  await expect(titles).toHaveText(["Test cold"]);
  await select.selectOption("20to40");
  await expect(titles).toHaveText(["Test parallel"]);
  await select.selectOption("over40");
  await expect(titles).toHaveText(["Test rest"]);
  await expect(results.locator(".search-hit-meta")).toHaveText("Total 1 h 15 min");
  await select.selectOption("");
  await expect(titles).toHaveCount(5);
});

test("full results account for roasting and marinating while keeping no-cook recipes quick", async ({ page }) => {
  for (const [query, expected] of [
    ["salade de riz noir", "over40"],
    ["carpaccio de radis noir", "over40"],
    ["wrap apéro froid", "under20"],
  ]) {
    for (const duration of ["over40", "under20"]) {
      await page.goto(`./recherche/?q=${encodeURIComponent(query)}&duree=${duration}`);
      const results = page.locator("[data-search-page-results]");
      if (duration === expected) {
        await expect(results.locator(".search-hit-title").first()).toContainText(query, { ignoreCase: true });
      } else {
        await expect(results.locator(".search-empty")).toBeVisible();
      }
    }
  }
});

test("search filters preparation plus cooking time at 20 and 40 minutes", async ({ page }) => {
  const durations = [["19 min", "0 min"], ["10 min", "10 min"], ["20 min", "20 min"], ["1 h", "0 min"], ...Array.from({ length: 8 }, () => ["15 min", "30 min"])];
  const recipes = durations.map(([prepTime, cookTime], index) => ({
    title: `Test ${index}`,
    slug: `test-${index}`,
    metadata: { prepTime, cookTime },
  }));
  await page.route("**/search.json", (route) => route.fulfill({ json: { recipes } }));
  await page.goto("./");
  await expect(page.locator('script[src*="js/search.js"]')).toHaveAttribute("src", /search\.js\?v=[a-f0-9]{64}$/);
  await page.getByLabel("Chercher une recette").fill("Test");

  const results = page.locator("[data-search-results]");
  const select = results.getByRole("combobox", { name: "Durée totale" });
  await expect(select).toBeVisible();
  await expect(results.locator(".search-results-header")).toContainText("12 recettes trouvées");

  await select.selectOption("under20");
  await expect(results.locator(".search-results-header")).toContainText("1 recette trouvée");
  await expect(results.locator(".search-hit-title")).toHaveText(["Test 0"]);

  await select.selectOption("20to40");
  await expect(results.locator(".search-results-header")).toContainText("2 recettes trouvées");
  await expect(results.locator(".search-hit-title")).toHaveText(["Test 1", "Test 2"]);

  await select.selectOption("");
  await expect(results.locator(".search-results-header")).toContainText("12 recettes trouvées");

  await select.selectOption("over40");
  await expect(results.locator(".search-results-header")).toContainText("9 recettes trouvées");
  await expect(results.locator(".search-hit")).toHaveCount(8);
  await results.getByRole("link", { name: "Voir les 9 résultats" }).click();
  await expect(page).toHaveURL(/\/recherche\/\?q=Test&duree=over40/);
  await expect(page.locator("[data-search-page-results] .search-hit")).toHaveCount(9);
  await expect(page.locator("[data-search-page-results]")).toContainText("Test 3");
});
