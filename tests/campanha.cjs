// Simula a campanha a 60 Hz usando os mesmos eventos de teclado do navegador.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Cada número indica o quadro do salto. Negativos são saltos curtos.
const routes = [
  [41, 96, 182, 254, 351, 385, 527, 599, 658, 781, 873, 945, 1000, 1037, 1096, 1206, 1224, -1296, 1335, 1415, 1470, 1589, 1661, 1716],
  [1, 73, 90, 145, 231, 303, 375, 447, -539, 591, 650, 684, -743, 795, 861, 971, 995, 1105, 1112, 1249, 1321, 1431, 1438, 1510, 1558, 1647, 1695, 1784, 1832, 1921, -1980, 2019, 2110, 2173, 2253, 2308, -2394, 2446, 2556, 2592, 2667, 2745],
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
vm.runInNewContext(fs.readFileSync(require.resolve("../game.js"), "utf8"), {
  document, window, requestAnimationFrame: fn => frame = fn, setTimeout() {}, localStorage,
  performance: { now: () => t },
});

const press = code => handlers.keydown({ code, preventDefault() {} });
press("KeyM");
let t = 1;
frame(t);
for (const [i, route] of routes.entries()) {
  const key = "jogasc-times-run-" + (i + 1);
  press("Enter");
  press("KeyD");
  for (let j = 0; j < 3200 && !data.has(key); j++) {
    if (route.includes(j) || route.includes(-j)) press("Space");
    if (j > 12 && route.includes(12 - j)) handlers.keyup({ code: "Space" });
    frame(t += 1000 / 60);
  }
  assert(data.has(key), "Fase " + (i + 1) + " incompleta");
  const record = JSON.parse(data.get(key));
  assert(record.perfect && record.best > 0 && record.best === record.full);
  console.log("Fase %d completa com todas as letras em %ds", i + 1, record.best / 100);
}
assert.match(screen.innerHTML, /VITORIA/);
assert(Number(data.get("jogasc-best")) > 0);

press("Enter");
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
console.log("Atalhos de treino e cancelamento verificados.");
