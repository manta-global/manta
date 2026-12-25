// The invoice designs of the app, next to the React templates Minimal and Business (preview/templates).
// Each design is one file in templates/ (the markup) and one in css/ (the look).
import './css/index.css';
import { DESIGN_IDS } from './catalog.mjs';

const files = import.meta.glob('./templates/*.mjs', {
  eager: true,
  import: 'default',
});

/** The design with this name, or null for Minimal, Business and unknown names. */
export const designOf = name =>
  DESIGN_IDS.has(name) ? files[`./templates/${name}.mjs`] : null;
