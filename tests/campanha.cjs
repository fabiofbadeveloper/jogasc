// Simula a campanha a 60 Hz usando os mesmos eventos de teclado do navegador.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Cada número indica o quadro do salto. Negativos são saltos curtos.
const routes = [
  [41, 96, 182, 254, 351, 385, 527, 599, 658, 781, 873, 945, 1000, 1037, 1096, 1206, 1224, -1296, 1335, 1415, 1470, 1589, 1661, 1716],
  [1, 73, 90, 145, 231, 303, 375, 447, -539, 591, 650, 684, -743, 795, 860, 970, 996, 1106, 1113, 1230, 1302, 1412, 1419, 1491, 1539, 1628, 1676, 1765, 1813, 1902, -1961, 2000, 2091, 2154, 2234, 2289, 2375, 2447, 2519, 2578, 2647, 2733],
  [61, 120, 203, 262, 321, 404, 507, 579, 689, 696, 755, 830, 916, 999, 1071, 1143, 1215, 1287, 1359, 1418, 1477, 1591, 1663],
  [1, 73, 128, 214, 286, 378, 450, 527, 610, 673, 739, 805, 885, 988, 1060, 1119, 1202, 1274, 1337, 1417, -1489, 1528, 1634, 1706, 1765, 1848, 1920, 1992, 2051, 2858]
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
// Lê a tela ASCII que o navegador exibiria, sem acessar o estado dos desafios.
function rows() {
  return screen.innerHTML.replace(/<[^>]+>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&").split("\n").slice(3, 23).map(line => line.slice(1, -1));
}
function input(code) {
  press(code);
  frame(t += 1000 / 60);
}
function solveGarden() {
  const known = new Map();
  let cursor = 0;
  function flip(i) {
    while (cursor !== i) {
      input("ArrowRight");
      cursor = (cursor + 1) % 12;
    }
    input("Enter");
    const x = 6 + i % 4 * 13;
    return rows()[2 + Math.floor(i / 4) * 6].slice(x, x + 3);
  }
  for (let i = 0; i < 12; i += 2) {
    const a = flip(i), b = flip(i + 1);
    if (a === b) continue;
    for (const [symbol, index] of [[a, i], [b, i + 1]]) {
      if (!known.has(symbol)) known.set(symbol, []);
      known.get(symbol).push(index);
    }
    for (let j = 0; j < 70; j++) frame(t += 1000 / 60);
    assert.equal(rows()[2 + Math.floor(i / 4) * 6][7 + i % 4 * 13], "?");
  }
  for (const pair of known.values()) {
    assert.equal(pair.length, 2);
    pair.forEach(flip);
  }
}
function solveArchive() {
  for (let round = 0; round < 3; round++) {
    const letters = rows()[12].replace(/[^A-Z]/g, "");
    const word = ["LIVRO", "ESTANTE", "PAGINA", "AUTOR", "TITULO", "INDICE"]
      .find(w => [...w].sort().join("") === [...letters].sort().join(""));
    assert(word);
    input("Enter");
    input("ArrowDown");
    assert.equal(rows()[12].replace(/[^A-Z]/g, ""), letters);
    for (const ch of word) {
      for (let step = 0; step < word.length; step++) {
        const board = rows();
        if (board[12][board[14].indexOf("^")] === ch) break;
        input("ArrowRight");
      }
      input("Space");
    }
  }
}
function solvePrism() {
  assert.match(screen.innerHTML, /CRISTAL/);
  input("Enter");
  input("KeyR");
  assert.match(screen.innerHTML, /GIROS 0/);
  for (let i = 0; i < 5; i++) {
    if (i) input("ArrowRight");
    if (i % 2 === 0) input("Enter");
  }
}
const challenges = [null, solveGarden, solveArchive, solvePrism];
const names = ["256", "sementes", "arquivo", "prisma"];
// Espera o guardião sair de baixo da plataforma e acompanha os ricochetes.
const steering = new Map([[2140, ""], [2858, "KeyD"], [2933, "KeyA"], [2944, ""],
  [2955, "KeyD"], [2969, ""], [3001, "KeyA"], [3023, ""], [3032, "KeyD"]]);
for (const [i, route] of routes.entries()) {
  const key = "jogasc-times-run-" + (i + 1) + "-" + names[i];
  press("Enter");
  press("KeyD");
  for (let j = 0; j < 3500 && !data.has(key); j++) {
    if (i === 3 && steering.has(j)) {
      handlers.keyup({ code: "KeyA" });
      handlers.keyup({ code: "KeyD" });
      if (steering.get(j)) press(steering.get(j));
    }
    if (route.includes(j) || route.includes(-j)) press("Space");
    if (j > 12 && route.includes(12 - j)) handlers.keyup({ code: "Space" });
    frame(t += 1000 / 60);
    if (i === 0 && screen.textContent.includes("BYTE 256") && screen.textContent.includes("MOVIMENTOS")) {
      solveTerminal(key);
      break;
    }
    if (i > 0 && screen.innerHTML.includes("/  " + names[i].toUpperCase() + "  ")) {
      assert(!data.has(key));
      assert(rows().every(line => line.length === 78));
      press("NumpadAdd");
      frame(t += 5100);
      assert.match(status.textContent, /Conclua/);
      challenges[i]();
      break;
    }
  }
  assert(data.has(key), "Fase " + (i + 1) + " incompleta");
  const record = JSON.parse(data.get(key));
  assert(record.perfect && record.best > 0 && record.best === record.full);
  console.log("Fase %d completa com todas as letras em %ds", i + 1, record.best / 100);
}
assert.match(screen.innerHTML, /VITORIA/);
assert.match(screen.innerHTML, /ACESO/);
for (let i = 0; i < 95; i++) frame(t += 1000 / 60);
assert.match(screen.innerHTML, /VITORIA/);
assert.match(screen.innerHTML, /class="ink3"/);
assert.match(screen.innerHTML, /class="ink4"/);
handlers.keyup({ code: "KeyD" });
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
