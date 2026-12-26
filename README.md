# Recettes Cooklang

## Créer une nouvelle recette

Pour écrire la recette, utiliser https://cooklang.github.io/cooklang-rs/

Créer un nouveau fichier `.cook` dans `recipes/` en suivant la [syntaxe Cooklang](https://cooklang.org/docs/spec/) avec un frontmatter YAML, par exemple :

```cooklang
---
title: "Saumon poêlé aux asperges"
servings: 4
servings_text: "4 personnes"
prep_time: "10 min"
prep_time_text: "10 min"
cook_time: "10 min"
cook_time_text: "10 min"
---
Éplucher les @asperges{420%g} et les cuire ~{5%minutes} dans de l’eau bouillante salée.

Faire revenir les asperges égouttées dans du @beurre{30%g}. Poêler les @dos de saumon{4} dans de l’@huile d’olive{2%càs}.

Servir le saumon avec les asperges, du @persil{} et des tranches de @citron{}.
```

Attention à ne pas mettre d'accent dans le nom du fichier.

### Ingrédients et portions

- Marquer chaque ingrédient avec `@` pour qu’il apparaisse dans la liste à cocher. Séparer la quantité de l’unité par `%`, par exemple `@farine{250%g}` ou `@huile d'olive{3-4%càs}`.
- Si la quantité est inconnue, écrire `@pommes de terre{}`. Ne pas laisser `{}` seul sur une ligne. Intégrer chaque minuteur à l’étape correspondante.
- Indiquer le nombre de portions dans `servings` pour activer le calcul des quantités. Le champ `servings_text` sert à l’affichage. Si seule une fourchette est connue, conserver par exemple `servings_text: "4 à 6 parts"` sans choisir arbitrairement une valeur pour `servings`.

### Durée totale

Le catalogue et la recherche additionnent `prep_time` et `cook_time`. Utilisez par exemple `"15 min"`, `"1 h"` ou `"1 h 30 min"`. Pour une recette sans cuisson, indiquez `cook_time: "0 min"`. Si la durée reste inconnue, la recette apparaît uniquement dans « Toutes durées ».

Pour inclure un temps de repos obligatoire ou tenir compte d'étapes simultanées, indiquez la durée totale dans `time`. Elle remplace la somme des deux durées. Par exemple, pour 15 minutes de préparation et une heure de marinade, indiquez `time: "1 h 15 min"`. Les champs en `_text` servent uniquement à l'affichage.

## Ajouter une nouvelle recette

1. Ouvrir Git Bash depuis le répertoire cooklang
2. `git pull`
3. Ajouter manuellement la nouvelle recette au format `.cook` dans le dossier `/recipes`. 
4. `git add .`
5. `git commit -m "nouvelle recette ajoutée"`
6. `git push origin main`

Autres options : 

7. `git status` pour voir l'état des lieux des actions en cours
8. `git commit --amend -m "nouvelle recette ajoutée"` pour modifier le dernier commit réalisé

## Structure

- `recipes/` : Contient toutes les recettes au format `.cook`.
- `hugo/` : Projet Hugo utilisé pour générer le site statique.
- `scripts/build-site.mjs` : Génère les données Hugo depuis les `.cook`, puis construit le site statique dans `dist/` par défaut.
- `.github/workflows/deploy.yml` : Gère la validation et le déploiement automatique sur GitHub Pages.

## Déploiement

GitHub Pages ne peut pas exécuter `cook server` comme un processus permanent : la plateforme ne sert que des fichiers statiques.

Le dépôt est donc construit ainsi :

1. Les recettes `.cook` sont validées avec CookCLI pendant la CI.
2. Un build génère des fichiers JSON par recette pour Hugo ainsi que des pages statiques.
3. Playwright teste les fichiers de `dist/` sous le chemin `/MeLuvRecipes/` avec Chromium et Firefox.
4. Après le succès des tests, GitHub Pages publie ces mêmes fichiers lors d’un push sur `main` ou d’un lancement manuel du workflow.

Si vous voulez que **chaque nouveau fichier `.cook` poussé sur `main`** soit automatiquement pris en compte par le site, configurez GitHub Pages avec :

- `Source: GitHub Actions`

Les pull requests exécutent aussi la validation, la génération et les tests. Elles ne publient aucun fichier et n’interrompent pas les déploiements en cours.

## Développement local

Pour regénérer le site statique localement :

```bash
node scripts/build-site.mjs
```

Pour prévisualiser le site pendant le développement, lancez le serveur Hugo puis ouvrez `http://127.0.0.1:1313` :

```bash
hugo server --source hugo
```

N’ouvrez pas directement `dist/index.html` : les modules JavaScript et les données de recherche nécessitent un serveur HTTP.

Le site est toujours généré dans `dist/`. Vous pouvez aussi indiquer ce dossier explicitement, comme le fait GitHub Actions :

```bash
node scripts/build-site.mjs dist
```

Le script refuse les autres destinations et les liens symboliques à la place de `dist/` avant de nettoyer les fichiers générés.

Prérequis locaux :

```bash
brew install hugo
```

Pour reproduire les contrôles de la CI avec Node.js, CookCLI et Hugo installés, exécutez les commandes suivantes à la racine du dépôt.

```bash
npm ci
npx playwright install chromium firefox
cook doctor validate --base-path recipes
node scripts/build-site.mjs dist
npm test
```

Playwright démarre son propre serveur sur `http://127.0.0.1:4173/MeLuvRecipes/`. Relancez la génération avant les tests après chaque modification des recettes ou du site.

Pour lancer l'interface web embarquée de CookCLI sur votre machine :

```bash
cook server recipes
```
