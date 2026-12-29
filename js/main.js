import { $, $$, clamp, prefersReducedMotion } from './utils.js';
import { setUpCharacter } from './character.js';
import { resizeScenes, scenes } from './scenes.js';

const sections = $$('section');

/** Makes each giant title as wide as the screen: one line on desktop, stacked on phones. */
function fitTitles() {
  for (const title of $$('.word')) {
    const lines = [...title.children];
    const available = title.clientWidth;
    const singleRow = innerWidth > 760 && lines.length > 1;

    // Measure at 100px, then scale.
    for (const line of lines) {
      line.style.display = 'inline-block';
      line.style.fontSize = '100px';
      line.style.marginInline = singleRow ? '.09em' : '0';
    }
    const widths = lines.map((line) => line.getBoundingClientRect().width);

    if (singleRow) {
      const total = widths.reduce((sum, width) => sum + width, 0) + 18 * lines.length + 30;
      const size = Math.min((available / total) * 100, innerHeight * 0.5);
      for (const line of lines) line.style.fontSize = `${size}px`;
    } else {
      const maxHeight = innerHeight * (lines.length > 1 ? 0.15 : 0.62);
      lines.forEach((line, index) => {
        line.style.display = 'block';
        line.style.fontSize = `${Math.min((available / widths[index]) * 98, maxHeight)}px`;
      });
    }
  }
}

/** Draws every section that is on screen, according to how far it has been scrolled. */
function render() {
  for (const section of sections) {
    const name = section.dataset.scene;

    if (prefersReducedMotion) {
      scenes[name](name === 'home' ? 0 : 1, 0);
      continue;
    }

    const { top, bottom, height } = section.getBoundingClientRect();
    const offScreen = top > innerHeight * 1.05 || bottom < -innerHeight * 0.05;
    if (offScreen) {
      if (name === 'home') scenes.home(1); // keeps the avatar in the menu
      continue;
    }

    const progress = clamp(-top / Math.max(1, height - innerHeight));
    const entering = clamp(top / innerHeight);
    scenes[name](progress, entering);
  }
}

/** Groups many scroll events into one drawing per frame. */
let renderQueued = false;
function queueRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    render();
  });
}

function handleResize() {
  resizeScenes();
  fitTitles();
  queueRender();
}

function setUpDialogs() {
  for (const button of $$('[data-dialog]')) {
    button.addEventListener('click', () => document.getElementById(button.dataset.dialog).showModal());
  }
  for (const dialog of $$('dialog')) {
    // A click on the dialog itself, not on its content, is a click on the backdrop.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
}

function setUpMenu() {
  const menu = $('nav details');
  for (const link of $$('nav a')) link.addEventListener('click', () => (menu.open = false));
}

setUpCharacter();
setUpDialogs();
setUpMenu();

addEventListener('scroll', queueRender, { passive: true });
addEventListener('resize', handleResize);

resizeScenes();
fitTitles();
render();

// The title font may arrive later and change the widths.
document.fonts?.ready.then(() => {
  fitTitles();
  queueRender();
});
