import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const readRecipeData = async (slug) => {
  const file = new URL(`../hugo/data/recipes/${slug}.json`, import.meta.url);
  return JSON.parse(await readFile(file, "utf8"));
};

test("recipe content has no orphan placeholders, malformed quantities or text-only counts", async () => {
  const catalog = await readRecipeData("catalog");
  const issues = [];

  for (const { slug } of catalog.recipes) {
    const recipe = await readRecipeData(slug);
    const { servings, servingsText } = recipe.metadata;
    if (servings == null && /^\d+$/.test(String(servingsText).trim())) {
      issues.push(`${slug}: put the serving count in servings`);
    }
    if (/^\s*\{\}\s*$/m.test(recipe.rawSource)) {
      issues.push(`${slug}: standalone {} placeholder`);
    }
    for (const section of recipe.sections) {
      for (const step of section.steps) {
        if (step.timers.some((timer) => step.text === timer.label)) {
          issues.push(`${slug}: timer without instructions in step ${step.number}`);
        }
      }
    }
    for (const ingredient of recipe.ingredients) {
      if (ingredient.quantityText.includes("@")) {
        issues.push(`${slug}: check the unit separator in ${ingredient.label}`);
      }
    }
  }

  expect(issues).toEqual([]);
});

test("the tian checklist includes potatoes and scales the oil range with the instructions", async ({ page }) => {
  await page.goto("./recipes/tian-de-pommes-de-terre-et-de-courgettes-au-thym/");
  const ingredients = page.locator("#ingredients");
  const potatoes = ingredients.getByRole("checkbox", { name: "pommes de terre", exact: true });
  await potatoes.check();
  await expect(potatoes).toBeChecked();
  await expect(ingredients).toContainText("huile d'olive (3–4 càs)");
  await page.getByRole("spinbutton", { name: "Portions" }).fill("2");
  await expect(ingredients).toContainText("huile d'olive (1,5–2 càs)");
  await expect(page.locator("#preparation")).toContainText("1,5 à 2 càs d'huile d'olive");
  await expect(potatoes).toBeChecked();
});

test("measured cuts of fish and meat keep their weights in grams", async () => {
  for (const [slug, label] of [
    ["parmentier-de-cabillaud-et-navet", "dos de cabillaud (800 g)"],
    ["wok-de-chou-chinois-au-lard", "tranches de poitrine de porc (300 g)"],
    ["wok-de-chou-vert-frise-au-poulet-soja-et-sesame-dore", "blanc de poulet (600 g)"],
    ["tagliatelles-a-la-coppa-sauce-champignons", "fines tranches de coppa (70 g)"],
  ]) {
    const recipe = await readRecipeData(slug);
    expect(recipe.ingredients.map((ingredient) => ingredient.label), slug).toContain(label);
  }
});

for (const [slug, count, ingredient, instruction = ingredient] of [
  ["crumble-sale-carottes-courge-parmesan-et-noisettes", 4, "carottes (10)"],
  ["pizza-aux-topinambours", 4, "gruyère râpé (140 g)"],
  ["puree-de-patate-douce-halloumi-grille-aux-chataignes", 3, "brises de châtaignes (200 g)"],
  ["salade-de-mache-aux-pommes-radis-green-meat-et-noisettes", 2, "pommes (4)", "4 pommes rincées"],
]) {
  test(`portion control scales the checklist and instructions for ${slug}`, async ({ page }) => {
    await page.goto(`./recipes/${slug}/`);
    const portions = page.getByRole("spinbutton", { name: "Portions" });
    await expect(portions).toHaveValue(String(count));
    await portions.fill(String(count * 2));
    await expect(page.locator("#ingredients")).toContainText(ingredient);
    await expect(page.locator("#preparation")).toContainText(instruction);
    await expect(page.locator("[data-servings-display]")).toHaveText(`${count * 2} portions`);
  });
}
