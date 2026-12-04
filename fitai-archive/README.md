# FitQuest: parts taken out of the app

Code that left FitQuest on 4 December 2026, kept here for reference. Nothing in `fitai-app` loads it, and it is not
packed into the Android app or the web copy.

- **Nutrition:** `meals.js` (meal plan, recipes screen, shopping list), `recipes.js`, `cuisines.js`, `antiinflam.js`,
  `es-food.js` (Spanish food names), `foodlog.js` (food diary), `foodcam.js` (meal photo ratings).
- **Sports Academy:** `sport.js`.

They were written against the app as it was that day (commit before the removal on branch `fitquest/first-minute`).
Bringing one back means copying it into `fitai-app`, adding its `<script>` tag to `index.html` in the old order
(`es-food`, `recipes`, `cuisines`, `antiinflam` before `game.js`; `meals` right after it; `sport`, `foodlog`, `foodcam`
later) and its name to `SHELL` in `sw.js`, then restoring what it expects from the other files (the recipe level
rewards, `MEALS_ON`, the Fuel block of Today).
