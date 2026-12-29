/*
 * One function per section. Each receives:
 *   progress  0 when the section reaches the top of the screen, 1 when it is about to leave
 *   entering  1 when the section is still one screen below, 0 once it fills the screen
 */
import { $, $$, clamp, isNarrow, mix, ramp, smooth } from './utils.js';
import { contactCharacter, homeCharacter, moveToMenu, pose } from './character.js';

/** Size of the screen area where scenes are drawn. resizeScenes() fills it in. */
const stage = { width: 0, height: 0, pixelRatio: 1 };

/* Home */

function home(progress) {
  const lowered = ramp(progress, 0.03, 0.6);
  pose(homeCharacter, 1 - lowered);
  moveToMenu(lowered, ramp(progress, 0.66, 0.97));
}

/* Infosys: a Merkle tree. One action is edited and the change climbs to the top. */

const TREE_NODES = [
  { x: 180, y: 0, width: 120, label: 'Fingerprint', level: 2, parent: null },
  { x: 60, y: 115, width: 110, label: 'Block A', level: 1, parent: 0 },
  { x: 310, y: 115, width: 110, label: 'Block B', level: 1, parent: 0 },
  { x: 0, y: 230, width: 108, label: 'Action 1', level: 0, parent: 1 },
  { x: 124, y: 230, width: 108, label: 'Action 2', level: 0, parent: 1 },
  { x: 248, y: 230, width: 108, label: 'Action 3', level: 0, parent: 2 },
  { x: 372, y: 230, width: 108, label: 'Action 4', level: 0, parent: 2 },
];
const NODE_HEIGHT = 60;
const EDITED_NODE = 5;
const ROOT_NODE = 0;
const CHANGED_NODES = [EDITED_NODE, 2, ROOT_NODE];
const BREAKS_AT = [0.5, 0.64, 0.78]; // scroll progress at which each level turns red

const centerX = (node) => node.x + node.width / 2;

const treeLinks = TREE_NODES.map((node, index) => ({ node, index })).filter(({ node }) => node.parent !== null);

$('#tree').innerHTML =
  treeLinks
    .map(({ node }) => {
      const parent = TREE_NODES[node.parent];
      const path = `M${centerX(node)} ${node.y}V${node.y - 28}H${centerX(parent)}V${parent.y + NODE_HEIGHT}`;
      return `<path pathLength="1" stroke-dasharray="1" d="${path}"/>`;
    })
    .join('') +
  TREE_NODES.map(
    (node) => `
      <g>
        <rect x="${node.x}" y="${node.y}" width="${node.width}" height="${NODE_HEIGHT}" rx="12"/>
        <text x="${centerX(node)}" y="${node.y + 36}">${node.label}</text>
      </g>`,
  ).join('');

const treeNodes = $$('#tree g');
const treePaths = $$('#tree path');

function infosys(progress) {
  treeNodes.forEach((element, index) => {
    const { level } = TREE_NODES[index];
    element.style.opacity = level === 0 ? 1 : ramp(progress, level * 0.16 - 0.04, level * 0.16 + 0.06);
    element.classList.toggle('broken', CHANGED_NODES.includes(index) && progress > BREAKS_AT[level]);
  });

  treePaths.forEach((element, i) => {
    const { node, index } = treeLinks[i];
    const start = 0.02 + node.level * 0.16;
    element.style.strokeDashoffset = 1 - ramp(progress, start, start + 0.1);
    element.classList.toggle('broken', CHANGED_NODES.includes(index) && progress > BREAKS_AT[node.level] + 0.07);
  });

  const setLabel = (index, text) => (treeNodes[index].querySelector('text').textContent = text);
  setLabel(EDITED_NODE, progress > BREAKS_AT[0] ? 'Edited' : TREE_NODES[EDITED_NODE].label);
  setLabel(ROOT_NODE, progress > BREAKS_AT[2] ? 'No match' : TREE_NODES[ROOT_NODE].label);
}

/* Tierra Clara: scattered files that sort themselves, most similar first. */

// `scattered` is the starting place: x and y as a share of the screen, and the tilt in degrees.
const FILES = [
  { label: 'New proposal', note: '', color: '#fff6dc', startLayer: 2, scattered: { x: -0.2, y: 0.3, tilt: -13 } },
  {
    label: 'Solar park',
    note: 'most similar',
    color: '#f7d774',
    startLayer: 0,
    scattered: { x: 0.24, y: 0.22, tilt: 11 },
  },
  { label: 'Wind farm', note: '', color: '#f0c05a', startLayer: 4, scattered: { x: -0.1, y: 0.52, tilt: 8 } },
  { label: 'Transmission line', note: '', color: '#e6ab4a', startLayer: 1, scattered: { x: 0.22, y: 0.47, tilt: -9 } },
  {
    label: 'Gas pipeline',
    note: 'least similar',
    color: '#d99640',
    startLayer: 3,
    scattered: { x: 0.02, y: 0.36, tilt: 21 },
  },
];

$('#files').innerHTML = FILES.map(
  (file) => `<div class="file" style="--file-color:${file.color}">${file.label}<i>${file.note}</i></div>`,
).join('');
const fileElements = $$('.file');

function tierra(progress, entering) {
  const { width, height } = stage;
  const spacing = Math.min(62, height * 0.068);
  const top = height * 0.57 - spacing * 2.6 - (isNarrow() ? 32 : 10);
  const spread = Math.min(width, 1100);

  fileElements.forEach((element, index) => {
    const { scattered, startLayer } = FILES[index];
    const sorted = ramp(progress, 0.12 + index * 0.07, 0.5 + index * 0.09);
    const fall = entering * height * (0.35 + index * 0.22);
    const x = mix(scattered.x * spread, 0, sorted);
    const y = mix(scattered.y * height, top + index * spacing, sorted) - fall;

    element.style.zIndex = sorted > 0.5 ? index : startLayer;
    element.style.transform = `translate(${x}px,${y}px) rotate(${mix(scattered.tilt, 0, sorted)}deg)`;
  });
}

/* Banco Base: routes and handlers, first apart, end up together in one controller. */

const ENDPOINTS = [
  { route: 'POST /accounts', handler: 'Open account', startRow: 2 },
  { route: 'GET /status', handler: 'Check status', startRow: 0 },
  { route: 'POST /documents', handler: 'Save documents', startRow: 1 },
];
const ROW_HEIGHT = 84;
const FIRST_ROW = 48;

const wire = ({ startRow }, row) => {
  const from = 34 + row * ROW_HEIGHT;
  const to = 34 + startRow * ROW_HEIGHT;
  return `<path d="M0 ${from}C50 ${from} 50 ${to} 100 ${to}"/>`;
};

$('#rack').innerHTML = `
  <div id="panel"></div>
  <p class="before">Routes</p>
  <p class="before handlers-title">Handlers</p>
  <p class="after">Controller</p>
  <svg viewBox="0 0 100 252" preserveAspectRatio="none">${ENDPOINTS.map(wire).join('')}</svg>
  ${ENDPOINTS.map(({ route, handler }) => `<div class="route">${route}</div><div class="handler">${handler}</div>`).join('')}`;

const rack = $('#rack');
const rackParts = {
  panel: $('#panel'),
  wires: $('#rack svg'),
  before: $$('#rack .before'),
  after: $('#rack .after'),
  routes: $$('.route'),
  handlers: $$('.handler'),
};

function banco(progress) {
  const joined = ramp(progress, 0.12, 0.72);
  const shift = 0.06 * rack.clientWidth * joined;
  const innerRadius = mix(14, 0, ramp(progress, 0.6, 0.75));

  rackParts.panel.style.opacity = ramp(progress, 0.45, 0.75);
  rackParts.wires.style.opacity = 1 - ramp(progress, 0.12, 0.35);
  rackParts.before.forEach((title) => (title.style.opacity = 1 - ramp(progress, 0.2, 0.45)));
  rackParts.after.style.opacity = ramp(progress, 0.5, 0.75);

  rackParts.routes.forEach((element, row) => {
    element.style.transform = `translate(${shift}px,${FIRST_ROW + row * ROW_HEIGHT}px)`;
    element.style.borderRadius = `14px ${innerRadius}px ${innerRadius}px 14px`;
  });
  rackParts.handlers.forEach((element, row) => {
    const currentRow = mix(ENDPOINTS[row].startRow, row, joined);
    element.style.transform = `translate(${-shift}px,${FIRST_ROW + currentRow * ROW_HEIGHT}px)`;
    element.style.borderRadius = `${innerRadius}px 14px 14px ${innerRadius}px`;
  });
}

/* Diseña tu Ciudad: 21,000 dots that gather into a QR code for github.com/AdjanyArmenta. */

const QR = [
  '11111110010010100110001111111',
  '10000010111001011001101000001',
  '10111010011101011010001011101',
  '10111010110011000100001011101',
  '10111010110101110011001011101',
  '10000010001011100100101000001',
  '11111110101010101010101111111',
  '00000000111111100001100000000',
  '01011110101000010100111011010',
  '01011100100101100111000111010',
  '10110110111010100110011101100',
  '10110001000000111110000100001',
  '11111011001001010001111001010',
  '10001100001010011000001010101',
  '01101011100100110001111101001',
  '10101101111011011001011011110',
  '10101110010110010000100101001',
  '10000001001011101110100011100',
  '11100011001110010101000110001',
  '11001001110100000001111110100',
  '11001111101001011100111111011',
  '00000000101110010110100011100',
  '11111110011100110001101010100',
  '10000010110101110111100011010',
  '10111010110000001001111110011',
  '10111010100010111000000101101',
  '10111010000010011110110110011',
  '10000010100001000011010011101',
  '11111110001100010011111110000',
];
const DOT_COUNT = 21000;

const canvas = $('#dots');
const context = canvas.getContext('2d');

/** Same sequence on every visit, so the scattered dots always look alike. */
function createRandom(seed) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

const darkSquares = QR.flatMap((line, row) =>
  [...line].flatMap((square, column) => (square === '1' ? [{ column, row }] : [])),
);
const dotsPerSide = Math.floor(Math.sqrt(DOT_COUNT / darkSquares.length));

const random = createRandom(7);
const dots = Array.from({ length: DOT_COUNT }, (_, index) => {
  const square = darkSquares[index % darkSquares.length];
  const place = Math.floor(index / darkSquares.length) % dotsPerSide ** 2;
  return {
    startX: random(),
    startY: random(),
    column: square.column + (place % dotsPerSide) / dotsPerSide,
    row: square.row + Math.floor(place / dotsPerSide) / dotsPerSide,
    delay: random() * 0.35,
  };
});

function drawCard(left, top, size, padding, opacity) {
  if (opacity === 0) return;
  context.globalAlpha = opacity;
  context.fillStyle = '#fff7e6';
  context.beginPath();
  context.roundRect(left - padding, top - padding, size + padding * 2, size + padding * 2, 16);
  context.fill();
  context.globalAlpha = 1;
}

function ciudad(progress) {
  const { width, height, pixelRatio } = stage;
  const size = Math.min(width * 0.62, height * 0.44);
  const square = size / QR.length;
  const left = (width - size) / 2;
  const top = height * 0.575 - size / 2;

  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, height);
  drawCard(left, top, size, square * 3.5, ramp(progress, 0.35, 0.7));

  context.fillStyle = '#1d1233';
  for (const dot of dots) {
    const gathered = smooth(clamp((progress - 0.05 - dot.delay) / 0.42));
    const x = mix(dot.startX * width, left + dot.column * square, gathered);
    const y = mix(dot.startY * height * 0.76, top + dot.row * square, gathered);
    const dotSize = mix(1.7, square / dotsPerSide + 0.35, gathered);
    context.fillRect(x, y, dotSize, dotSize);
  }
}

/* Contact */

function contact(progress) {
  pose(contactCharacter, ramp(progress, 0.1, 0.75));
}

/** Measures the screen again. Call it before drawing, and whenever the window changes size. */
export function resizeScenes() {
  const box = canvas.parentElement.getBoundingClientRect();
  stage.width = box.width;
  stage.height = box.height;
  stage.pixelRatio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = stage.width * stage.pixelRatio;
  canvas.height = stage.height * stage.pixelRatio;
}

export const scenes = { home, infosys, tierra, banco, ciudad, contact };
