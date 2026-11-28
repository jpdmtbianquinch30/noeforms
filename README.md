# NOEFORMS

Carnet de formules mathématiques — site vitrine + gestion (ajouter, modifier, supprimer, rechercher).

## Lancer
Double-cliquez sur `index.html` (aucune installation, fonctionne hors ligne).

## Fonctionnalités
- Ajouter / modifier / supprimer une formule avec sa description
- Saisie en LaTeX avec aperçu en direct et boutons de symboles
- Catégories, recherche, favorites
- Sauvegarde automatique (localStorage du navigateur)
- Export / import JSON du carnet
- Animations : formule qui s'écrit, courbe qui se dessine, symboles flottants

## Structure
- `index.html` — page
- `css/style.css` — design
- `js/app.js` — logique
- `vendor/katex/` — rendu des formules (KaTeX, local)
- `fonts/` — polices locales
