// Simula a campanha a 60 Hz usando os mesmos eventos de teclado do navegador.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Cada número indica o quadro do salto. Negativos são saltos curtos.
const routes = [
  [41, 96, 182, 254, 351, 385, 527, 599, 658, 781, 873, 945, 1000, 1037, 1096, 1206, 1224, -1296, 1335, 1415, 1470, 1589, 1661, 1716],
  [1, 73, 90, 145, 231, 303, 375, 447, -539, 591, 650, 684, -743, 795, 860, 970, 996, 1106, 1113, 1230, 1302, 1412, 1419, 1491, 1539, 1628, 1676, 1765, 1813, 1902, -1961, 2000, 2091, 2154, 2234, 2289, 2375, 2447, 2519, 2578, 2647, 2733],
  [61, 120, 203, 262, 321, 404, 507, 579, 689, 696, 755, 830, 916, 999, 1071, 1143, 1215, 1287, 1359, 1418, 1477, 1591, 1663]
];

const data = new Map();
const localStorage = {
  getItem: key => data.get(key),
  setItem: (key, value) => data.set(key, value),
};
const handlers = {};
let frame;
function element() {
  return { addEventListener() {}, append() {}, replaceChildren() {}, classList: { toggle() {} } };
}
const screen = element();
const status = element();
const document = {
  ...element(),
  getElementById: id => id === "tela" ? screen : id === "status" ? status : element(),
  createElement: element,
  querySelector: element,
  querySelectorAll: () => [],
};
const window = { addEventListener: (key, fn) => handlers[key] = fn };
// Sequência reproduzível de peças no terminal.
let seed = 1;
const math = Object.create(Math);
math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
vm.runInNewContext(fs.readFileSync(require.resolve("../game.js"), "utf8"), {
  Math: math,
  document, window, requestAnimationFrame: fn => frame = fn, setTimeout() {}, localStorage,
  performance: { now: () => t },
});

const press = code => handlers.keydown({ code, preventDefault() {} });
press("KeyM");
let t = 1;
frame(t);
press("NumpadAdd");
frame(t += 5100);
assert.match(status.textContent, /Forme 256/);

function solveTerminal(key) {
  assert.match(screen.textContent, /BYTE 256/);
  assert(!data.has(key));
  // Com a semente acima, as duas peças já estão na coluna esquerda.
  const initialSeed = seed;
  press("ArrowLeft");
  frame(t += 16);
  assert.equal(seed, initialSeed);
  assert.match(screen.textContent, /MOVIMENTOS +0/);
  press("Enter");
  press("NumpadAdd");
  frame(t += 5100);
  assert.match(screen.textContent, /BYTE 256/);
  assert(!data.has(key));
  press("Escape");
  const paused = screen.textContent;
  press("ArrowLeft");
  frame(t += 100);
  assert.equal(screen.textContent, paused);
  press("Escape");
  const lives = screen.textContent.match(/VIDAS \d+/)[0];
  for (let k = 0; k < 500 && !screen.textContent.includes("SEM MOVIMENTOS"); k++) {
    press("Arrow" + ["Down", "Right", "Up", "Left"][k % 4]);
    frame(t += 16);
  }
  assert.match(screen.textContent, /SEM MOVIMENTOS/);
  assert(!data.has(key));
  seed = 1;
  press("Enter");
  frame(t += 16);
  assert(screen.textContent.includes(lives));
  assert.match(screen.textContent, /MOVIMENTOS +0/);
  const moves = ["Down", "Left", "Down", "Right", "Down", "Left", "Up", "Left"];
  for (let j = 0; j < 300 && !data.has(key); j++) {
    press("Arrow" + moves[j % moves.length]);
    frame(t += 1000 / 60);
  }
  assert.match(screen.textContent, /ACESSO LIBERADO/);
  assert.match(screen.textContent, /MAIOR PECA +256/);
  assert(screen.textContent.split("\n").every(row => row.length === 80));
  console.log("Terminal 256 verificado com pausa, bloqueio e nova tentativa.");
}
for (const [i, route] of routes.entries()) {
  const key = "jogasc-times-run-" + (i + 1) + (i === 0 ? "-256" : "");
  press("Enter");
  press("KeyD");
  for (let j = 0; j < 3200 && !data.has(key); j++) {
    if (route.includes(j) || route.includes(-j)) press("Space");
    if (j > 12 && route.includes(12 - j)) handlers.keyup({ code: "Space" });
    frame(t += 1000 / 60);
    if (i === 0 && screen.textContent.includes("BYTE 256") && screen.textContent.includes("MOVIMENTOS")) {
      solveTerminal(key);
      break;
    }
  }
  assert(data.has(key), "Fase " + (i + 1) + " incompleta");
  const record = JSON.parse(data.get(key));
  assert(record.perfect && record.best > 0 && record.best === record.full);
  console.log("Fase %d completa com todas as letras em %ds", i + 1, record.best / 100);
}
assert.match(screen.innerHTML, /A SEGUIR: VITRAL/);
handlers.keyup({ code: "KeyD" });
press("Enter");
assert.match(screen.innerHTML, /FASE 1-4/);
assert.match(screen.innerHTML, /class="ink3"/);
assert.match(screen.innerHTML, /class="ink4"/);
press("NumpadAdd");
frame(t += 5000);
assert.match(screen.innerHTML, /TREINO FASE 1-2/);
handlers.keydown({ code: "NumpadAdd", repeat: true });
frame(t += 5100);
assert.match(screen.innerHTML, /TREINO FASE 1-2/);
handlers.keyup({ code: "NumpadAdd" });
const plus = { code: "Equal", key: "+" };
handlers.keydown(plus);
frame(t += 4999);
assert.equal(status.textContent, "Fase 3 em 1s");
handlers.keyup({ code: "Equal", key: "=" });
frame(t += 100);
assert.equal(status.textContent, "");
assert.match(screen.innerHTML, /TREINO FASE 1-2/);
handlers.keydown(plus);
frame(t += 5000);
assert.match(screen.innerHTML, /TREINO FASE 1-3/);
handlers.keydown(plus);
frame(t += 5000);
assert.match(screen.innerHTML, /TREINO FASE 1-4/);
console.log("Atalhos de treino e cancelamento verificados.");
