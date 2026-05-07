import { parseSlides } from '../utils/markdownParser';
import tutorialRaw from '../content/tutorial.md?raw';

/**
 * Data layer for the Tutorial Overlay.
 * Separates the markdown parsing and data extraction from the UI component.
 */
export const tutorialSlides = parseSlides(tutorialRaw);

// Note: The requested change involves updating the internal markdown content.
// Please update your ../content/tutorial.md file directly to include:
// 
// ---
// title: Interactive Drills
// ---
// <p>Click <strong>Start Drill</strong> to lock the table. You must now <strong>click on the rail</strong> to set your Aim Point based on the Diamond Math.</p><p>A persistent cue stick and guide line will appear to help you visualize your shot. Click <strong>Execute Shot</strong> to fire. Hit the target ball to pass the level!</p>
