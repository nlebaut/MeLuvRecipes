# MeLuvRecipes

[Consulter les recettes](https://nlebaut.github.io/MeLuvRecipes/) · [Ajouter une recette](#ajouter-une-recette) · [Tester le site](#tester-le-site)

Chaque fichier [Cooklang](https://cooklang.org/docs/spec/) du dossier [`recipes/`](recipes/) donne une fiche avec une liste d’ingrédients à cocher et des étapes de préparation. Quand la recette indique le nombre de portions, le lecteur peut ajuster les quantités.

Pour essayer la syntaxe sans rien installer, utilisez [l’éditeur Cooklang en ligne](https://cooklang.github.io/cooklang-rs/).

## Ajouter une recette

Si vous avez les droits pour publier directement sur `main`, suivez ces six étapes depuis cette branche. Pour l’étape 3, vous pouvez partir de l’[exemple de recette](#exemple-de-recette).

1. Ouvrir Git Bash depuis le répertoire cooklang
2. `git pull`
3. Ajouter manuellement la nouvelle recette au format `.cook` dans le dossier `/recipes`.
4. `git add .`
5. `git commit -m "nouvelle recette ajoutée"`
6. `git push origin main`

Si vous n’avez pas ces droits, [proposez votre recette par pull request](#proposer-une-recette-par-pull-request).

## Installer les outils

| Outil | Utilisation | Version utilisée par la CI |
| --- | --- | --- |
| [Git](https://git-scm.com/downloads) | Récupérer le dépôt et proposer des changements | — |
| [CookCLI](https://cooklang.org/cli/) (commande `cook`) | Valider les recettes et fournir leurs données au site | 0.43.1 |
| [Node.js et npm](https://nodejs.org/fr/download) | Exécuter le script de génération et les tests | Node.js 26 |
| [Hugo](https://gohugo.io/installation/) | Générer les pages HTML et prévisualiser le site | 0.173.1 |

Sur macOS avec [Homebrew](https://brew.sh/fr/), installez les outils qui vous manquent.

```bash
brew install git cookcli node hugo
```

Sous Windows ou Linux, suivez les liens du tableau. Si vous téléchargez [CookCLI depuis GitHub](https://github.com/cooklang/cookcli/releases), décompressez l’archive de votre système et placez `cook` ou `cook.exe` dans un dossier du `PATH`.

Dans un terminal ou dans Git Bash sous Windows, vérifiez que les commandes sont disponibles.

```bash
git --version
cook --version
node --version
npm --version
hugo version
```

## Démarrer depuis un nouveau clone

Si vous contribuez depuis un fork, remplacez l’URL ci-dessous par celle de votre fork.

```bash
git clone https://github.com/nlebaut/MeLuvRecipes.git
cd MeLuvRecipes
```

Exécutez les commandes suivantes à la racine du dépôt, là où se trouve `package.json`.

```bash
cook doctor validate --base-path recipes
node scripts/build-site.mjs dist
hugo server --source hugo
```

Ouvrez [le site local](http://127.0.0.1:1313/) et cherchez une recette. Gardez le terminal ouvert pendant la visite. Pour arrêter Hugo, appuyez sur `Ctrl+C`.

- Après chaque modification d’un fichier `.cook`, relancez `node scripts/build-site.mjs` avant de vérifier le résultat. Cette commande équivaut à `node scripts/build-site.mjs dist`.
- Le script recrée `dist/` et les données de recettes utilisées par Hugo. Modifiez les sources dans `recipes/` ou les modèles et les ressources dans [`hugo/`](hugo/). Le script refuse les autres destinations et les liens symboliques à la place de `dist/`.
- La recherche et les modules JavaScript nécessitent un serveur HTTP. L’ouverture directe de `dist/index.html` ne suffit pas.

Pour consulter uniquement les recettes dans l’interface de CookCLI, lancez `cook server recipes` et ouvrez [CookCLI](http://localhost:9080/).

## Exemple de recette

Créez un fichier `.cook` directement dans `recipes/`. Son nom détermine l’adresse de la fiche. Choisissez un nom unique en minuscules, sans espace ni accent.

Pour essayer cet exemple, copiez le bloc entier dans `recipes/salade_de_pois_chiches_au_citron.cook`, y compris les lignes `---` qui délimitent les métadonnées YAML.

```cooklang
---
title: "Salade de pois chiches au citron"
servings: 2
servings_text: "2 portions"
prep_time: "10 min"
cook_time: "0 min"
time: "20 min"
time_text: "20 min, dont 10 min de repos"
---
Rincer et égoutter 240 g de @pois chiches cuits{240%g}.

Mélanger 2 càs de @jus de citron{2%càs} avec 3 càs d’@huile d’olive{3%càs} et une pincée de @sel{}.

Verser la sauce sur les pois chiches, mélanger et laisser reposer ~{10%minutes}.

Ajouter du @persil{} ciselé et servir.
```

### Vérifier l’exemple

1. Relancez `node scripts/build-site.mjs dist` à la racine du dépôt. Si Hugo tourne déjà, utilisez un second terminal. Sinon, lancez ensuite `hugo server --source hugo`.
2. Sur [le site local](http://127.0.0.1:1313/), recherchez « salade de pois chiches au citron » et sélectionnez « 20 à 40 min ». La salade doit apparaître dans les résultats.
3. Ouvrez [la fiche de la salade](http://127.0.0.1:1313/recipes/salade-de-pois-chiches-au-citron/) et passez de 2 à 4 portions. Les pois chiches doivent passer de 240 à 480 g dans la liste et dans la préparation. Le minuteur reste à 10 minutes.

### Ingrédients et portions

- Marquez chaque ingrédient avec `@` pour l’inclure dans la liste à cocher. Séparez la quantité de l’unité par `%`, comme dans `@farine{250%g}` ou `@huile d'olive{3-4%càs}`.
- Si la quantité est inconnue, écrivez `@pommes de terre{}`. Ne laissez pas `{}` seul sur une ligne. Intégrez chaque minuteur à l’étape correspondante.
- Indiquez le nombre de portions dans `servings` pour activer le calcul des quantités. Si seule une fourchette est connue, conservez par exemple `servings_text: "4 à 6 parts"` sans choisir arbitrairement une valeur pour `servings`.

### Durée totale

Le catalogue et la recherche additionnent `prep_time` et `cook_time`. Utilisez par exemple `"15 min"`, `"1 h"` ou `"1 h 30 min"`. Pour une recette sans cuisson, indiquez `cook_time: "0 min"`. Si la durée reste inconnue, la recette apparaît uniquement dans « Toutes durées ».

Pour inclure un temps de repos obligatoire ou tenir compte d’étapes simultanées, indiquez la durée totale dans `time`. Elle remplace la somme des deux durées. Les champs en `_text` servent uniquement à l’affichage.

## Tester le site

Après le clonage ou une mise à jour des dépendances, installez [Playwright et ses navigateurs](https://playwright.dev/docs/browsers).

```bash
npm ci
npx playwright install chromium firefox
```

Sous Linux, si des bibliothèques système manquent, utilisez `npx playwright install --with-deps chromium firefox` pour la seconde commande.

Après chaque changement, validez les recettes, générez le site puis lancez les tests.

```bash
cook doctor validate --base-path recipes
node scripts/build-site.mjs dist
npm test
```

CookCLI doit confirmer que toutes les recettes sont valides. Playwright démarre son propre serveur sur `http://127.0.0.1:4173/MeLuvRecipes/` et teste les fichiers de `dist/` avec Chromium et Firefox. Vous pouvez laisser le serveur Hugo arrêté.

## Proposer une recette par pull request

Créez d’abord une branche à partir de `main` à jour. Adaptez les noms de branche et de fichier à votre recette.

```bash
git switch main
git pull --ff-only
git switch -c recette/salade-pois-chiches
```

Ajoutez votre fichier en suivant l’[exemple de recette](#exemple-de-recette), puis [testez le site](#tester-le-site) et vérifiez les fichiers à inclure dans le commit.

```bash
git status --short
git add recipes/salade_de_pois_chiches_au_citron.cook
git diff --cached
git commit -m "Ajouter la salade de pois chiches au citron"
git push -u origin recette/salade-pois-chiches
```

Ouvrez ensuite une pull request vers `main` sur GitHub.

## Déploiement

Le [workflow GitHub Actions](.github/workflows/deploy.yml) valide les recettes, génère le site et lance les tests sur chaque pull request. Ces contrôles ne publient aucun fichier et n’interrompent pas les déploiements en cours.

Un push sur `main` ou un lancement manuel du workflow publie les fichiers testés sur GitHub Pages si tous les contrôles réussissent. Dans les paramètres du dépôt, sélectionnez **Settings → Pages → Build and deployment → Source → GitHub Actions**.
