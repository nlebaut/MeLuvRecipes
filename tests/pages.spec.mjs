import { expect, test } from "@playwright/test";

test("search, portion scaling and home navigation work under the Pages project path", async ({ page, baseURL }) => {
  await page.goto("./");
  await page.getByLabel("Chercher une recette").fill("pizza aux topinambours");
  await page.getByRole("option", { name: /Pizza aux topinambours/ }).click();
  await expect(page).toHaveURL(new URL("recipes/pizza-aux-topinambours/", baseURL).href);

  await page.getByRole("spinbutton", { name: "Portions" }).fill("2");
  await expect(page.locator("#ingredients")).toContainText("gruyère râpé (35 g)");

  await page.locator(".hero-nav").getByRole("link", { name: "Accueil" }).click();
  await expect(page).toHaveURL(baseURL);
  await expect(page.locator("[data-catalog-page]")).toBeVisible();
});
