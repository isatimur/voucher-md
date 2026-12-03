// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import foil from './foil.mjs';
import kraft from './kraft.mjs';
import calm from './calm.mjs';
import bright from './bright.mjs';
import gallery from './gallery.mjs';

export const THEMES = Object.fromEntries([foil, kraft, calm, bright, gallery].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'foil';
