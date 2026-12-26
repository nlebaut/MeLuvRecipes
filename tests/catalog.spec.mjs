import { expect, test } from "@playwright/test";

const firstLetter = (title) => title
  .normalize("NFD")
  .replace(/\p{Diacritic}/gu, "")
  .toUpperCase()
  .replace(/^[^A-Z]+/, "")
  .charAt(0);

test("the search input has combobox semantics", async ({ page }) => {
  await page.goto("./");

  const search = page.getByLabel("Chercher une recette");
  await expect(search).toHaveAttribute("role", "combobox");
  await expect(search).toHaveAttribute("aria-controls", "site-search-results");
  await expect(search).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("[data-site-search]")).not.toHaveAttribute("role", "combobox");
});

test("the A filter shows matching recipes and toggles off", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("./");

  const cards = page.locator("[data-recipe-card]");
  const total = await cards.count();
  const aButton = page.getByRole("button", { name: "A", exact: true });

  await expect(aButton).toHaveAttribute("aria-pressed", "false");
  await aButton.click();
  await expect(aButton).toHaveAttribute("aria-pressed", "true");

  const visibleTitles = await page.locator("[data-recipe-card]:visible").evaluateAll((elements) => {
    return elements.map((element) => element.dataset.title);
  });
  expect(visibleTitles.length).toBeGreaterThan(0);
  expect(visibleTitles.length).toBeLessThan(total);
  expect(visibleTitles.every((title) => firstLetter(title) === "A")).toBe(true);

  await aButton.click();
  await expect(aButton).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-recipe-card]:visible")).toHaveCount(20);
  expect(errors).toEqual([]);
});

test("the catalog paginates recipes by 20", async ({ page }) => {
  await page.goto("./");

  const cards = page.locator("[data-recipe-card]");
  const nextButton = page.getByRole("button", { name: "Suivantes" });
  const previousButton = page.getByRole("button", { name: "Précédentes" });

  await expect(cards.filter({ visible: true })).toHaveCount(20);
  await expect(page.getByRole("button", { name: "Aller à la page 1", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(previousButton).toBeDisabled();

  const firstPageTitles = await page.locator("[data-recipe-card]:visible").evaluateAll((elements) => elements.map((element) => element.dataset.title));
  await nextButton.click();
  await expect(cards.filter({ visible: true })).toHaveCount(20);
  await expect(page.getByRole("button", { name: "Aller à la page 2", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(previousButton).toBeEnabled();
  const secondPageTitles = await page.locator("[data-recipe-card]:visible").evaluateAll((elements) => elements.map((element) => element.dataset.title));

  expect(secondPageTitles).not.toEqual(firstPageTitles);

  await page.getByRole("button", { name: "Aller à la page 7", exact: true }).click();
  await expect(page.getByRole("button", { name: "Aller à la page 7", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(cards.filter({ visible: true })).toHaveCount(20);
});

const mockCatalog = async (page) => {
  await page.route("**/js/catalog.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `
      // Keep filter expectations independent of recipe additions and edits.
      document.querySelectorAll("[data-recipe-card]").forEach((card, index) => {
        card.dataset.title = index < 4 ? "A test recipe" : "B test recipe";
        delete card.dataset.time;
        card.dataset.prepTime = index < 4 ? "20 min" : index < 27 ? "19 min" : "1 h";
        card.dataset.cookTime = "0 min";
      });
      ${await response.text()}
    ` });
  });
};

test("the catalog combines duration, letter, and pagination filters", async ({ page, baseURL }) => {
  await mockCatalog(page);
  await page.goto("./");

  const total = await page.locator("[data-recipe-card]").count();
  const duration = page.locator("[data-catalog-duration]");
  const status = page.locator("[data-catalog-status]");
  const visibleCards = page.locator("[data-recipe-card]:visible");
  await expect(duration).toBeVisible();
  await duration.selectOption("under20");
  await expect(status).toHaveText("23 recettes trouvées");
  await expect(visibleCards).toHaveCount(20);
  await page.getByRole("button", { name: "Suivantes" }).click();
  await expect(visibleCards).toHaveCount(3);

  await page.getByRole("button", { name: "A", exact: true }).click();
  await expect(status).toHaveText("0 recette trouvée");
  await expect(page.locator("[data-catalog-empty]")).toBeVisible();
  await expect(page.locator("[data-catalog-pagination]")).toBeHidden();
  expect(new URL(page.url()).searchParams.has("page")).toBe(false);

  await duration.selectOption("20to40");
  await expect(status).toHaveText("4 recettes trouvées");
  await expect(visibleCards).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Aller à la page 1", exact: true })).toHaveAttribute("aria-current", "page");
  await duration.selectOption("");
  await page.getByRole("button", { name: "A", exact: true }).click();
  await expect(status).toHaveText(`${total} recettes trouvées`);
  await expect(page).toHaveURL(baseURL);
});

test("a shared catalog link restores filters and page after opening a recipe", async ({ page, baseURL }) => {
  await mockCatalog(page);
  await page.goto("./?source=test#main-content");
  await page.getByRole("button", { name: "B", exact: true }).click();
  await page.locator("[data-catalog-duration]").selectOption("under20");
  await page.getByRole("button", { name: "Suivantes" }).click();
  const link = new URL("?source=test&lettre=B&duree=under20&page=2#main-content", baseURL);
  await expect(page).toHaveURL(link.href);
  const recipes = page.locator("[data-recipe-card]:visible a");
  await expect(recipes).toHaveCount(3);
  const titles = await recipes.allTextContents();

  const checkCatalog = async () => {
    await expect(page).toHaveURL(link.href);
    await expect(page.getByRole("button", { name: "B", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-catalog-duration]")).toHaveValue("under20");
    await expect(page.locator('[aria-current="page"]')).toHaveText("2");
    await expect(recipes).toHaveText(titles);
  };

  await page.goBack();
  await expect(page.locator('[aria-current="page"]')).toHaveText("1");
  await page.goBack();
  await expect(page.locator("[data-catalog-duration]")).toHaveValue("");
  await page.goForward();
  await expect(page.locator("[data-catalog-duration]")).toHaveValue("under20");
  await page.goForward();
  await checkCatalog();

  await page.goto("about:blank");
  await page.goto(link.href);
  await checkCatalog();
  await recipes.first().click();
  await expect(page.locator("[data-recipe-page]")).toBeVisible();
  await page.goBack();
  await checkCatalog();
});

test("the recipes index normalizes invalid filters and clamps the page to the filtered results", async ({ page, baseURL }) => {
  await mockCatalog(page);
  await page.goto("./recipes/?lettre=bad&duree=unknown&page=2.5");
  await expect(page).toHaveURL(new URL("recipes/", baseURL).href);
  await expect(page.locator("[data-catalog-duration]")).toHaveValue("");
  await expect(page.locator('[aria-current="page"]')).toHaveText("1");

  await page.goto("./recipes/?duree=under20&page=999");
  await expect(page).toHaveURL(new URL("recipes/?duree=under20&page=2", baseURL).href);
  await expect(page.locator("[data-recipe-card]:visible")).toHaveCount(3);
  await page.getByLabel("Chercher une recette").fill("pizza");
  await expect(page.locator("[data-search-results] select")).toHaveValue("");
});

for (const width of [375, 1280]) {
  test(`keyboard pagination keeps focus at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("./");
    const pagination = page.getByRole("navigation", { name: "Pagination des recettes" });
    const numbers = pagination.getByRole("button", { name: /Aller à la page/ });
    const second = numbers.nth(1);
    await numbers.first().focus();
    await page.keyboard.press("Tab");
    await expect(second).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(second).toHaveAttribute("aria-current", "page");
    await expect(second).toBeFocused();
    await expect(second).toBeInViewport();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(numbers.nth(2)).toHaveAttribute("aria-current", "page");
    await expect(numbers.nth(2)).toBeFocused();

    const previous = pagination.getByRole("button", { name: "Précédentes" });
    await previous.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(numbers.first()).toBeFocused();
    await numbers.nth(-2).press("Enter");
    await pagination.getByRole("button", { name: "Suivantes" }).press("Enter");
    await expect(numbers.last()).toBeFocused();
    await expect(numbers.last()).toBeInViewport({ ratio: 1 });
    await previous.press("Enter");
    await expect(previous).toBeFocused();
    await expect(previous).toBeInViewport({ ratio: 1 });

    // Simulate a title wrapping onto extra lines after the initial layout.
    await page.locator("[data-recipe-card]:visible h3").last().evaluate((title) => {
      title.append(document.createElement("br"), "Une ligne supplémentaire");
    });
    await expect(previous).toBeInViewport({ ratio: 1 });
    await expect(previous).toBeFocused();
    expect(await pagination.evaluate((nav) => nav.scrollWidth <= nav.clientWidth)).toBe(true);
  });
}

test("the catalog includes required waiting time and excludes unknown totals from duration bands", async ({ page }) => {
  await page.goto("./");
  const duration = page.locator("[data-catalog-duration]");
  const carpaccio = page.getByRole("link", { name: "Carpaccio de radis noir" });
  await page.getByRole("button", { name: "C", exact: true }).click();
  await duration.selectOption("under20");
  await expect(carpaccio).toBeHidden();
  await duration.selectOption("over40");
  await expect(carpaccio).toBeVisible();
  await expect(page.locator("[data-recipe-card]").filter({ has: carpaccio })).toContainText("Total 1 h 15 min");

  await page.getByRole("button", { name: "F", exact: true }).click();
  const beans = page.getByRole("link", { name: "Fagots de Haricots verts au lard" });
  await duration.selectOption("20to40");
  await expect(beans).toBeHidden();
  await duration.selectOption("");
  await expect(beans).toBeVisible();
});

test("the search page shows every matching recipe", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("./");
  const input = page.getByLabel("Chercher une recette");
  await expect(page.locator("[data-search-results]")).toBeHidden();
  await input.fill("a");

  const suggestions = page.locator("[data-search-results] .search-hit");
  const allResultsLink = page.locator("[data-search-all-results]");
  await expect(suggestions).toHaveCount(8);
  await expect(allResultsLink).toBeVisible();
  expect(await allResultsLink.evaluate((element) => element.previousElementSibling?.className)).toBe("search-results-header");

  const total = Number((await page.locator(".search-results-header").innerText()).match(/^\d+/)[0]);
  await allResultsLink.click();

  await expect(page).toHaveURL(/\/recherche\/\?q=a/);
  await expect(page.locator("[data-search-page-results] .search-hit")).toHaveCount(total);
  expect(errors).toEqual([]);
});

test("the search page handles no result", async ({ page }) => {
  await page.goto("./recherche/?q=zzzz-not-found");

  await expect(page.locator("[data-search-page-results]")).toContainText("Aucune recette ne correspond à cette recherche.");
});

test("the search index keeps only displayed recipe metadata", async ({ request }) => {
  const response = await request.get("./search.json");
  const { recipes } = await response.json();

  expect(response.ok()).toBe(true);
  expect(recipes.length).toBeGreaterThan(0);
  expect(Object.keys(recipes[0].metadata).sort()).toEqual([
    "cookTime",
    "cookTimeText",
    "description",
    "prepTime",
    "prepTimeText",
    "servings",
    "servingsText",
    "time",
    "timeText",
    "title",
  ]);
  expect(recipes[0].search.bodyText).toBeTruthy();
});
