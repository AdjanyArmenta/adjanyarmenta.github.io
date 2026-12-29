export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];

export const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isNarrow = () => innerWidth < 760;

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** Linear interpolation: a when t is 0, b when t is 1. */
export const mix = (a, b, t) => a + (b - a) * t;

export const smooth = (t) => t * t * (3 - 2 * t);

/** Eased 0 to 1 while progress moves from start to end; flat outside that range. */
export const ramp = (progress, start, end) => smooth(clamp((progress - start) / (end - start)));
