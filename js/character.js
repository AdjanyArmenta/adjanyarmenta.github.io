/*
 * The character is three images stacked in one SVG: body, raised arm and closed eyes.
 * Open eyes, elbow and lower sweater are drawn as shapes, so the arm can turn and the eyes can wink.
 */
import { $, $$, isNarrow, mix, prefersReducedMotion } from './utils.js';

const ELBOW = { x: 858, y: 1100, radius: 90 };
const SWEATER = '#ec2b3c';
const SWEATER_FOLD = '#c01c2e';
const EYE = '#28201c';

const FULL_VIEW = '60 110 930 1130';
const FACE_VIEW = '120 110 680 680';

const WINK_LENGTH = 1100;
const WINK_EVERY = 3600;

const [homeCharacter, contactCharacter] = $$('.character');
const avatar = $('#avatar');

const layer = (name, attributes = '') => `<image href="img/${name}.webp" width="1024" height="1024" ${attributes}/>`;

const openEye = (x, y) => `
  <g transform="translate(${x} ${y}) rotate(-9)">
    <ellipse cy="3" rx="13" ry="16" fill="${EYE}"/>
    <circle cx="5" cy="-4" r="4.5" fill="#fff"/>
    <path d="M-31 2Q-4 -34 30 -8" stroke="${EYE}" stroke-width="8" stroke-linecap="round" fill="none"/>
  </g>`;

/** `id` keeps the clip paths of each copy on the page apart. */
function characterSvg(id, viewBox = FULL_VIEW) {
  const { x, y, radius } = ELBOW;
  const right = x + radius;
  const left = x - radius;
  const elbowCurve = `${right} ${y}A${radius} ${radius} 0 0 1 ${left} ${y}`;

  return `
    <svg viewBox="${viewBox}">
      <clipPath id="${id}-left-eye"><path d="M300 300H500V500H300Z"/></clipPath>
      <clipPath id="${id}-right-eye"><path d="M500 300H700V500H500Z"/></clipPath>
      <clipPath id="${id}-frame"><path d="M-900 0H2400V1240H-900Z"/></clipPath>

      <g fill="${SWEATER}">
        <path d="M82 1012Q75 1130 77 1240H770V1012Z"/>
        <path d="M740 760L786 773L804 791Q902 890 ${elbowCurve}L740 1000Z"/>
      </g>
      ${layer('body')}
      <path d="M285 1012Q299 1120 300 1240M765 1012Q770 1110 768 1240" stroke="${SWEATER_FOLD}" stroke-width="9" fill="none"/>
      <circle cx="574" cy="481" r="5.5" fill="#6b3b28"/>

      <g class="left-closed">${layer('eyes', `clip-path="url(#${id}-left-eye)"`)}</g>
      <g class="right-closed">${layer('eyes', `clip-path="url(#${id}-right-eye)"`)}</g>
      <g class="left-open">${openEye(406, 408)}</g>
      <g class="right-open">${openEye(589, 381)}</g>

      <g clip-path="url(#${id}-frame)">
        <g class="arm">
          <path d="M768 985H948L${elbowCurve}Z" fill="${SWEATER}"/>
          ${layer('arm')}
        </g>
      </g>
    </svg>`;
}

/**
 * raised = 1 is the peace sign, raised = 0 is the arm down.
 * The forearm turns around the elbow and shortens halfway, as if it came toward the viewer.
 */
export function pose(element, raised) {
  const lowered = 1 - raised;
  const angle = 170 * lowered;
  const length = 1 - (isNarrow() ? 0.55 : 0.34) * Math.sin(Math.PI * lowered);
  const { x, y } = ELBOW;

  element
    .querySelector('.arm')
    .setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(1 ${length}) translate(${-x} ${-y})`);
  element.classList.toggle('eyes-open', raised < 0.6);
  element.classList.toggle('can-wink', raised > 0.85);
}

/** Moves the home character into the menu corner. `lowered` and `shrink` go from 0 to 1. */
export function moveToMenu(lowered, shrink) {
  const avatarCenter = 40;
  const height = homeCharacter.offsetHeight;
  const width = homeCharacter.offsetWidth;
  const headX = homeCharacter.offsetLeft - width * 0.06;
  const headY = homeCharacter.offsetTop + height * 0.28;
  // On phones she leans left while the arm swings out, so the hand stays on screen.
  const lean = isNarrow() ? -0.09 * width * Math.sin(Math.PI * lowered) : 0;

  const x = (avatarCenter - headX) * shrink + lean;
  const y = (avatarCenter - headY) * shrink;
  homeCharacter.style.transform = `translate(${x}px,${y}px) translateX(-50%) scale(${mix(1, 66 / width, shrink)})`;
  homeCharacter.style.opacity = shrink > 0.98 ? 0 : 1;
  avatar.classList.toggle('on', shrink > 0.96);
}

function wink() {
  for (const character of [homeCharacter, contactCharacter]) {
    if (!character.classList.contains('can-wink')) continue;
    character.classList.add('winking');
    setTimeout(() => character.classList.remove('winking'), WINK_LENGTH);
  }
}

export function setUpCharacter() {
  homeCharacter.innerHTML = characterSvg('home');
  contactCharacter.innerHTML = characterSvg('contact');
  avatar.innerHTML = characterSvg('avatar', FACE_VIEW);
  pose(avatar, 0);

  if (prefersReducedMotion) {
    homeCharacter.classList.add('winking');
  } else {
    setTimeout(wink, 1000);
    setInterval(wink, WINK_EVERY);
  }
}

export { homeCharacter, contactCharacter };
