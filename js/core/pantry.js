// Une recette face aux placards : ce qu'on a, ce qui manque. À part, pour servir à la bibliothèque comme aux envies.
import { parts } from '../data/ingredients.js';

// Ce qui est déjà à la maison pour `p` portions ; sel et poivre ne comptent pas
export function pantryMatch(recipe, pantry, p = recipe.servings) {
  const k = p / recipe.servings; const seen = new Set(); const missing = []; let total = 0;
  for (const x of parts(recipe)) {
    if (['sel', 'poivre'].includes(x.id) || seen.has(x.key)) continue; seen.add(x.key); total++;
    const have = pantry[x.key]; if (!have || (have.qty != null && have.qty < x.q * k * 0.98)) missing.push(x);
  }
  return { total, missing };
}
