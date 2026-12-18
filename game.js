/* JOGASC
   Plataforma desenhada somente com caracteres ASCII.
   A tela e um <pre>: C ou o botao Copiar guarda o quadro,
   e Selecionar texto pausa para marcar com o mouse. */

(function () {
  "use strict";

  const VIEW_W = 78;
  const VIEW_H = 20;
  const WORLD_H = 20;
  const WORD = "JOGASC";
  const STAGES = ["Vale verde", "Luz no jardim", "Biblioteca", "Vitral"];
  const LETTER_SPOTS = {
    1: [[12, 13], [69, 11], [119, 10], [193, 9], [244, 9], [296, 11]],
    2: [[14, 13], [81, 10], [144, 9], [238, 10], [348, 9], [439, 10]],
    3: [[14, 16], [68, 7], [103, 16], [169, 6], [218, 16], [289, 7]],
    4: [[16, 16], [102, 11], [156, 8], [214, 11], [302, 10], [410, 10]],
  };
  const VITRAL_GATE = 430;
  const VITRAL_TERMINAL = 446;
  const BRIDGES = [
    { key: "J", x: 21, y: 14, width: 14 },
    { key: "G", x: 110, y: 18, width: 22 },
    { key: "S", x: 225, y: 18, width: 26 },
  ];

  const GRAVITY = 38;
  const JUMP_V = -23;
  const MAX_FALL = 22;
  const MAX_RUN = 12;
  const ACC = 95;
  const AIR_ACC = 68;
  const FRICTION = 110;
  const COYOTE = 0.1;
  const JUMP_BUFFER = 0.12;

  const SOLID = new Set(["#", "=", "B", "?", "X", "T", "I", "L", "[", "]", "-"]);

  const STAND = ["_o_", "/|\\", "/ \\"];
  const RUN = [
    ["_o_", " |>", "/ >"],
    ["_o_", "/|>", "< \\"],
  ];
  const JUMP = ["_o_", "\\|>", "/ |"];
  const DEAD = [" x ", "\\|/", "/ \\"];
  const PONTEIRO = [
    [">_<", "{ }"],
    [">_<", "( )"],
  ];
  const PONTEIRO_FLAT = ["   ", "___"];
  const GUARDIAO = [
    [
      " \\^_^/ ",
      "( o o )",
      "/|___|\\",
      "  | |  ",
    ],
    [
      " \\^_^/ ",
      "( O O )",
      "/|___|\\",
      "  / \\  ",
    ],
  ];
  const GUARDIAO_HIT = [
    " \\*_*/ ",
    "( x x )",
    "/|~~~|\\",
    "  | |  ",
  ];
  const GUARDIAO_FIM = [
    " \\   / ",
    "  x x  ",
    "  ~~~  ",
    "       ",
  ];
  const ROSE = [
    "  _+_  ",
    " /| |\\ ",
    "( * * )",
    " \\| |/ ",
    "  \\_/  ",
  ];
  const ROSE_GRANDE = [
    "    _+_    ",
    "   /| |\\   ",
    "  / * * \\  ",
    " ( * + * ) ",
    "  \\ * * /  ",
    "   \\| |/   ",
    "    \\_/    ",
  ];
  const PANE = [
    ".-----.",
    "|* + *|",
    ":  *  :",
    "'-----'",
  ];
  const ARCH = [
    "  ___  ",
    " /   \\ ",
    "|     |",
  ];

  const telaEl = document.getElementById("tela");
  const statusEl = document.getElementById("status");
  const btnCopiar = document.getElementById("btn-copiar");
  const btnSelecionar = document.getElementById("btn-selecionar");
  const btnPausa = document.getElementById("btn-pausa");
  const btnReiniciar = document.getElementById("btn-reiniciar");

  const keys = new Set();
  const pointers = new Map();
  const actionButton = document.querySelector('[data-action="jump"]');
  const touchPause = document.getElementById("touch-pause");

  let world = [];
  let WORLD_W = 0;
  let enemies = [];
  let particles = [];
  let pops = [];
  let bumps = new Map();
  let clouds = [];
  let bushes = [];
  let terminalX = 9999;

  let mode = "title";
  let resumeMode = "play";
  let pauseReason = "key";
  let player = null;
  let checkpoint = { x: 3, y: 15, mark: -1 };
  let score = 0;
  let coins = 0;
  let letters = [];
  let lives = 3;
  let elapsed = 0;
  let animTime = 0;
  let camX = 0;
  let shakeT = 0;
  let shakeX = 0;
  let coyote = 0;
  let jumpQueued = 0;
  let jumpCut = false;
  let deathT = 0;
  let best = loadBest();
  let newRecord = false;
  let muted = false;
  let lastFrame = "";
  let lastHtml = "";
  let phase = 1;
  let practice = false;
  let lostLife = false;
  let result = "";
  const times = new Map();
  let clearT = 0;
  let plusHold = null;
  let flowers = [];
  let lanterns = [];
  let windows = [];
  let stars = [];
  let fireflies = [];
  let vines = [];
  let panes = [];
  let arches = [];
  let roses = [];
  let motes = [];
  let mosaic = [];
  let shafts = [];
  let audioCtx = null;

  function formatTime(cs) {
    if (!cs) return "--:--.--";
    return Math.floor(cs / 6000) + ":" + pad(cs / 100 % 60, 2) + "." + pad(cs % 100, 2);
  }

  function stageTimes(n, training) {
    const suffix = ["", "-256", "-sementes", "-arquivo", "-prisma"][n];
    const key = "jogasc-times-" + (training ? "practice-" : "run-") + n + suffix;
    if (!times.has(key)) {
      let data;
      try { data = JSON.parse(localStorage.getItem(key)); } catch (err) { /* sessão local */ }
      const valid = value => Number.isSafeInteger(value) && value > 0 ? value : 0;
      times.set(key, { best: valid(data?.best), full: valid(data?.full), perfect: data?.perfect === true });
    }
    return { key, record: times.get(key) };
  }

  function showRecords() {
    const rows = [];
    for (const training of [false, true]) {
      STAGES.forEach(function (name, i) {
        const { record } = stageTimes(i + 1, training);
        if (training && !record.best) return;
        const row = document.createElement("tr");
        const medal = record.perfect ? " ★" : "";
        for (const label of [name + (training ? " (treino)" : medal), formatTime(record.best), formatTime(record.full)]) {
          const td = document.createElement("td");
          td.textContent = label;
          row.append(td);
        }
        rows.push(row);
      });
    }
    document.getElementById("tempos").replaceChildren(...rows);
  }

  function finishStage() {
    const cs = Math.max(1, Math.round(elapsed * 100));
    const { key, record } = stageTimes(phase, practice);
    const faster = !record.best || cs < record.best;
    const full = wordProgress() === WORD && (!record.full || cs < record.full);
    const earned = !practice && !lostLife && wordProgress() === WORD && !record.perfect;
    if (earned) record.perfect = true;
    if (faster) record.best = cs;
    if (full) record.full = cs;
    result = (practice ? "TREINO " : "TEMPO ") + formatTime(cs);
    if (faster) result += "  NOVO RECORDE DA FASE";
    else if (full) result += "  NOVO RECORDE JOGASC";
    if (earned) result += "  * FASE PERFEITA *";
    if (!faster && !full && !earned) return;
    try { localStorage.setItem(key, JSON.stringify(record)); } catch (err) { /* mantém em memória */ }
    showRecords();
  }

  function loadBest() {
    try {
      return Number(localStorage.getItem("jogasc-best")) || 0;
    } catch (err) {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem("jogasc-best", String(value));
    } catch (err) {
      /* armazenamento pode estar bloqueado */
    }
  }

  function rememberBest() {
    if (practice) return false;
    if (score > best) {
      best = score;
      saveBest(best);
      newRecord = true;
      return true;
    }
    newRecord = false;
    return false;
  }

  function ac() {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    try {
      const ctx = ac();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), ctx.currentTime + dur);
      }
      gain.gain.setValueAtTime(vol || 0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (err) {
      /* sem audio */
    }
  }

  const sfx = {
    jump: function () { tone(240, 0.12, "square", 0.04, 520); },
    coin: function () {
      tone(880, 0.07, "square", 0.04);
      setTimeout(function () { tone(1320, 0.1, "square", 0.035); }, 70);
    },
    bump: function () { tone(140, 0.08, "square", 0.04, 70); },
    break: function () { tone(90, 0.12, "square", 0.05, 50); },
    stomp: function () { tone(160, 0.1, "square", 0.05, 80); },
    hurt: function () { tone(280, 0.28, "sawtooth", 0.05, 60); },
    oneUp: function () {
      [523, 659, 784, 1046].forEach(function (freq, i) {
        setTimeout(function () { tone(freq, 0.1, "square", 0.04); }, i * 90);
      });
    },
    mark: function () { tone(660, 0.06, "square", 0.03, 880); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (freq, i) {
        setTimeout(function () { tone(freq, 0.16, "square", 0.045); }, i * 120);
      });
    },
    pause: function () { tone(440, 0.05, "square", 0.03); },
    glass: function () {
      [1046, 1318, 1568, 2093].forEach(function (freq, i) {
        setTimeout(function () { tone(freq, 0.1, "square", 0.04); }, i * 70);
      });
    },
  };

  function pad(n, size) {
    const s = String(Math.max(0, Math.floor(n)));
    if (s.length >= size) return s.slice(0, size);
    return "0".repeat(size - s.length) + s;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function mirrorSprite(sprite) {
    const map = { "/": "\\", "\\": "/", "<": ">", ">": "<", "(": ")", ")": "(", "[": "]", "]": "[" };
    return sprite.map(function (line) {
      return line.split("").reverse().map(function (ch) {
        return map[ch] || ch;
      }).join("");
    });
  }

  function solidAt(x, y) {
    if (x < 0 || x >= WORLD_W) return true;
    if (y < 0 || y >= WORLD_H) return false;
    return SOLID.has(world[y][x]);
  }

  function cell(x, y) {
    if (y < 0 || y >= WORLD_H || x < 0 || x >= WORLD_W) return " ";
    return world[y][x];
  }

  function setCell(x, y, ch) {
    if (y < 0 || y >= WORLD_H || x < 0 || x >= WORLD_W) return;
    world[y][x] = ch;
  }

  function overlapping(x, y, w, h, part) {
    const list = [];
    if (w <= 0 || h <= 0) return list;
    const x0 = Math.floor(x + 0.001);
    const x1 = Math.floor(x + w - 0.001);
    let y0 = Math.floor(y + 0.001);
    let y1 = Math.floor(y + h - 0.001);
    if (x1 < x0 || y1 < y0) return list;
    if (part === "feet") y0 = y1;
    if (part === "head") y1 = y0;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (solidAt(tx, ty)) list.push({ x: tx, y: ty });
      }
    }
    return list;
  }

  function bodyHits(ent) {
    return overlapping(ent.x, ent.y, ent.w, ent.h, "all");
  }

  function clearDecor() {
    flowers = [];
    lanterns = [];
    windows = [];
    stars = [];
    fireflies = [];
    vines = [];
    panes = [];
    arches = [];
    roses = [];
    motes = [];
    mosaic = [];
    shafts = [];
  }

  function buildWorld() {
    if (phase === 4) buildPhase4();
    else if (phase === 3) buildPhase3();
    else if (phase === 2) buildPhase2();
    else buildPhase1();
    letters = LETTER_SPOTS[phase].map(function ([x, y], i) {
      return { x, y, w: 1, h: 1, ch: WORD[i], found: false };
    });
  }

  function wordProgress() {
    return letters.map(letter => letter.found ? letter.ch : "_").join("");
  }

  function collectLetters() {
    for (const letter of letters) {
      if (letter.found || !overlap(player, letter)) continue;
      letter.found = true;
      if (phase === 3) {
        const bridge = BRIDGES.find(b => b.key === letter.ch);
        if (bridge) {
          world[bridge.y].fill("=", bridge.x, bridge.x + bridge.width);
          spawnPop(bridge.x, bridge.y - 2, "PONTE + " + bridge.key);
        }
      }
      if (wordProgress() === WORD) {
        lives++;
        spawnPop(letter.x - 6, letter.y - 2, "JOGASC +1 VIDA");
        sfx.oneUp();
      } else {
        spawnPop(letter.x - 1, letter.y - 2, "[" + letter.ch + "]");
        sfx.mark();
      }
    }
  }

  function buildPhase1() {
    clearDecor();
    const W = 348;
    const H = WORLD_H;
    WORLD_W = W;
    const grid = Array.from({ length: H }, function () {
      return Array(W).fill(" ");
    });

    function set(x, y, ch) {
      if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch;
    }

    function fill(x, y, w, h, ch) {
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) set(x + i, y + j, ch);
      }
    }

    for (let x = 0; x < W; x++) {
      set(x, 18, "=");
      set(x, 19, "#");
    }

    function pit(a, b) {
      for (let x = a; x <= b; x++) {
        set(x, 18, " ");
        set(x, 19, " ");
      }
    }

    function pipe(x, height) {
      const top = 18 - height;
      for (let y = top; y <= 17; y++) {
        const ch = y === top ? "T" : "I";
        set(x, y, ch);
        set(x + 1, y, ch);
      }
    }

    function pyramid(x, n) {
      for (let s = 0; s < n; s++) {
        const left = x + s;
        const right = x + (2 * n - 1) - s;
        for (let k = 0; k <= s; k++) {
          set(left, 17 - k, "#");
          set(right, 17 - k, "#");
        }
      }
    }

    // Zona 1: blocos, moedas e o primeiro inimigo.
    set(16, 13, "?");
    set(20, 13, "B");
    set(21, 13, "?");
    set(22, 13, "B");
    set(23, 13, "B");
    set(24, 13, "?");
    set(25, 13, "B");
    for (let i = 0; i < 5; i++) set(21 + i, 10, "o");

    pit(38, 43);
    [[36, 16], [37, 15], [38, 14], [39, 13], [40, 13], [41, 14], [42, 15], [43, 16], [44, 16]].forEach(function (p) {
      set(p[0], p[1], "o");
    });

    set(48, 17, "+");
    pipe(54, 3);
    pipe(68, 4);
    set(69, 9, "L");

    fill(78, 14, 9, 1, "#");
    for (let i = 0; i < 6; i++) set(79 + i, 11, "o");
    set(82, 11, "?");

    // Zona 2: piramide baixa, buraco e espinhos.
    pyramid(96, 3);
    pit(116, 122);
    fill(117, 14, 4, 1, "=");
    set(118, 12, "o");
    set(119, 12, "o");
    set(132, 17, "+");

    for (let x = 148; x <= 153; x++) set(x, 17, "^");
    [[146, 15], [147, 14], [148, 13], [149, 12], [150, 12], [151, 13], [152, 14], [153, 15]].forEach(function (p) {
      set(p[0], p[1], "o");
    });

    pipe(164, 3);
    pipe(176, 5);
    set(177, 8, "?");
    set(166, 10, "o");
    set(167, 10, "o");
    set(168, 10, "o");

    // Zona 3: caminho alto, tijolos e inimigos.
    fill(190, 14, 16, 1, "#");
    for (let i = 0; i < 8; i++) set(192 + i, 11, "o");
    set(196, 11, "?");
    set(200, 11, "B");
    set(204, 14, "?");
    set(214, 17, "+");

    pit(224, 230);
    fill(232, 15, 6, 1, "=");
    fill(242, 13, 5, 1, "#");
    set(233, 13, "o");
    set(234, 12, "o");
    set(243, 11, "o");
    set(244, 11, "o");

    for (let i = 0; i < 8; i++) set(258 + i, 13, i % 2 === 0 ? "?" : "B");
    for (let i = 0; i < 6; i++) set(259 + i, 10, "o");

    pipe(278, 3);
    set(286, 17, "+");
    for (let x = 294; x <= 298; x++) set(x, 17, "^");

    // Zona 4: piramide e terminal.
    pyramid(308, 5);
    terminalX = 326;

    for (let x = 2; x < W - 2; x += 7) {
      if (grid[17][x] === " " && grid[18][x] === "=") grid[17][x] = '"';
    }

    world = grid;

    enemies = [];
    addGoomba(30, 18);
    addGoomba(60, 18);
    addGoomba(80, 14);
    addGoomba(108, 18);
    addGoomba(140, 18);
    addGoomba(170, 18);
    addGoomba(198, 14);
    addGoomba(210, 18);
    addGoomba(250, 18);
    addGoomba(270, 18);
    addGoomba(300, 18);

    clouds = [
      { x: 8, y: 2 },
      { x: 36, y: 4 },
      { x: 62, y: 1 },
      { x: 96, y: 3 },
      { x: 130, y: 2 },
      { x: 168, y: 4 },
      { x: 206, y: 1 },
      { x: 244, y: 3 },
      { x: 280, y: 2 },
      { x: 318, y: 4 },
    ];

    bushes = [
      { x: 8, y: 17 },
      { x: 27, y: 17 },
      { x: 74, y: 17 },
      { x: 126, y: 17 },
      { x: 158, y: 17 },
      { x: 220, y: 17 },
      { x: 252, y: 17 },
      { x: 288, y: 17 },
    ];

    particles = [];
    pops = [];
    bumps = new Map();
  }

  function buildPhase2() {
    const W = 522;
    const H = WORLD_H;
    WORLD_W = W;
    const grid = Array.from({ length: H }, function () {
      return Array(W).fill(" ");
    });

    function set(x, y, ch) {
      if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch;
    }

    function fill(x, y, w, h, ch) {
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) set(x + i, y + j, ch);
      }
    }

    for (let x = 0; x < W; x++) {
      set(x, 18, "=");
      set(x, 19, "#");
    }

    function pit(a, b) {
      for (let x = a; x <= b; x++) {
        set(x, 18, " ");
        set(x, 19, " ");
      }
    }

    function pipe(x, height) {
      const top = 18 - height;
      for (let y = top; y <= 17; y++) {
        const ch = y === top ? "T" : "I";
        set(x, y, ch);
        set(x + 1, y, ch);
      }
    }

    function pyramid(x, n) {
      for (let s = 0; s < n; s++) {
        const left = x + s;
        const right = x + (2 * n - 1) - s;
        for (let k = 0; k <= s; k++) {
          set(left, 17 - k, "#");
          set(right, 17 - k, "#");
        }
      }
    }

    function house(x) {
      for (let y = 12; y <= 17; y++) {
        set(x, y, "#");
        set(x + 7, y, "#");
      }
      for (let i = 0; i <= 7; i++) set(x + i, 12, "#");
      set(x + 1, 11, "#");
      set(x + 2, 11, "#");
      set(x + 5, 11, "#");
      set(x + 6, 11, "#");
      for (let y = 13; y <= 17; y++) {
        for (let i = 1; i <= 6; i++) set(x + i, y, "#");
      }
      set(x + 3, 16, " ");
      set(x + 3, 17, " ");
      set(x + 4, 16, " ");
      set(x + 4, 17, " ");
      windows.push({ x: x + 2, y: 14 });
      windows.push({ x: x + 5, y: 14 });
    }

    clearDecor();

    set(18, 13, "?");
    set(22, 13, "B");
    set(23, 13, "?");
    set(24, 13, "B");
    set(25, 13, "B");
    set(26, 13, "?");
    for (let i = 0; i < 6; i++) set(22 + i, 10, "o");

    pit(78, 85);
    [[76, 16], [77, 15], [78, 14], [79, 13], [80, 12], [81, 13], [82, 14], [83, 15], [84, 16], [85, 16]].forEach(function (p) {
      set(p[0], p[1], "o");
    });
    fill(80, 15, 3, 1, "=");
    set(92, 17, "+");

    pipe(104, 3);
    pipe(122, 4);
    set(123, 9, "L");
    fill(136, 14, 12, 1, "#");
    for (let i = 0; i < 6; i++) set(138 + i, 11, "o");
    set(141, 11, "?");
    for (let i = 0; i < 3; i++) vines.push({ x: 138 + i * 3, y: 15 });
    house(156);
    set(176, 17, "+");

    pyramid(188, 4);
    pit(214, 222);
    fill(216, 15, 3, 1, "=");
    fill(220, 14, 2, 1, "#");
    set(217, 13, "o");
    set(218, 12, "o");
    for (let x = 236; x <= 242; x++) set(x, 17, "^");
    [[234, 15], [235, 14], [236, 13], [237, 12], [238, 12], [239, 13], [240, 14], [241, 15]].forEach(function (p) {
      set(p[0], p[1], "o");
    });
    pipe(252, 5);
    set(253, 7, "?");
    set(248, 17, "+");

    house(286);
    house(304);
    house(322);
    fill(340, 14, 22, 1, "#");
    for (let i = 0; i < 10; i++) set(342 + i, 11, "o");
    set(346, 11, "?");
    set(350, 11, "B");
    set(278, 17, "+");
    for (let i = 0; i < 4; i++) vines.push({ x: 344 + i * 3, y: 15 });
    vines.push({ x: 345, y: 16 });
    vines.push({ x: 351, y: 16 });

    pit(378, 390);
    fill(381, 15, 3, 1, "=");
    fill(386, 13, 3, 1, "#");
    set(382, 13, "o");
    set(387, 11, "o");
    set(388, 11, "o");
    for (let i = 0; i < 8; i++) set(404 + i, 13, i % 2 === 0 ? "B" : "?");
    for (let i = 0; i < 5; i++) set(405 + i, 10, "o");
    pipe(424, 3);
    for (let x = 436; x <= 443; x++) set(x, 17, "^");
    [[434, 15], [435, 14], [436, 13], [437, 12], [438, 12], [439, 12], [440, 13], [441, 14], [442, 15]].forEach(function (p) {
      set(p[0], p[1], "o");
    });
    set(400, 17, "+");
    pyramid(456, 4);

    set(452, 17, "+");
    pyramid(470, 5);
    terminalX = 496;

    lanterns.push(
      { x: 48, y: 15 },
      { x: 96, y: 15 },
      { x: 174, y: 15 },
      { x: 230, y: 15 },
      { x: 276, y: 15 },
      { x: 338, y: 15 },
      { x: 368, y: 15 },
      { x: 420, y: 15 },
      { x: 464, y: 15 }
    );

    for (let i = 0; i < 16; i++) stars.push({ x: 12 + i * 32, y: 1 + (i % 3), n: i });
    for (let i = 0; i < 10; i++) fireflies.push({ x: 30 + i * 48, y: 6 + (i % 4), p: i * 1.3 });

    for (let x = 2; x < W - 2; x += 7) {
      if (grid[17][x] === " " && grid[18][x] === "=") grid[17][x] = '"';
    }
    for (let x = 15; x < W - 6; x += 11) {
      if (grid[16][x] === " " && grid[17][x] !== "^" && grid[18][x] === "=") {
        flowers.push({ x: x, y: 16 });
      }
    }

    world = grid;
    enemies = [];
    addGoomba(40, 18);
    addGoomba(66, 18);
    addGoomba(112, 18);
    addGoomba(140, 14);
    addGoomba(170, 18);
    addGoomba(206, 18);
    addGoomba(248, 18);
    addGoomba(270, 18);
    addGoomba(348, 14);
    addGoomba(366, 18);
    addGoomba(398, 18);
    addGoomba(430, 18);
    addGoomba(454, 18);

    clouds = [];
    for (let i = 0; i < 14; i++) clouds.push({ x: 10 + i * 36, y: 1 + (i % 4) });
    bushes = [];
    [12, 34, 70, 148, 184, 268, 360, 414, 448, 490].forEach(function (x) {
      bushes.push({ x: x, y: 17 });
    });

    particles = [];
    pops = [];
    bumps = new Map();
  }

  function buildPhase3() {
    clearDecor();
    clouds = [];
    bushes = [];
    particles = [];
    pops = [];
    bumps.clear();
    enemies = [];
    WORLD_W = 362;
    terminalX = 337;
    world = Array.from({ length: WORLD_H }, () => Array(WORLD_W).fill(" "));
    world[18].fill("=");
    world[19].fill("#");
    for (const bridge of BRIDGES) {
      const end = bridge.x + bridge.width;
      world[bridge.y].fill(".", bridge.x, end);
      if (bridge.y === 18) world[19].fill(" ", bridge.x, end);
    }

    // As capas e as páginas formam plataformas sólidas.
    function book(x, y, width) {
      setCell(x, y, "[");
      world[y].fill("-", x + 1, x + width - 1);
      setCell(x + width - 1, y, "]");
    }
    for (const x of [54, 76, 151, 181, 275, 299]) book(x, 14, 8);
    book(64, 10, 9);
    book(163, 9, 12);
    book(285, 10, 9);
    for (const x of [42, 97, 139, 211, 258, 311]) setCell(x, 17, "+");
    for (const x of [87, 195, 264, 320]) world[17].fill("^", x, x + 5);
    for (const x of [24, 57, 78, 154, 183, 278, 301]) world[11].fill("o", x, x + 4);
    for (const x of [89, 197, 266, 322]) world[12].fill("o", x - 1, x + 2);
    for (const x of [36, 144, 204, 307]) addGoomba(x, 18);
  }

  function buildPhase4() {
    clearDecor();
    clouds = [];
    bushes = [];
    particles = [];
    pops = [];
    bumps.clear();
    enemies = [];
    const W = 472;
    const H = WORLD_H;
    WORLD_W = W;
    terminalX = 9999;
    const grid = Array.from({ length: H }, function () {
      return Array(W).fill(" ");
    });

    function set(x, y, ch) {
      if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch;
    }

    function fill(x, y, w, h, ch) {
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) set(x + i, y + j, ch);
      }
    }

    function pit(a, b) {
      for (let x = a; x <= b; x++) {
        set(x, 18, " ");
        set(x, 19, " ");
      }
    }

    function pipe(x, height) {
      const top = 18 - height;
      for (let y = top; y <= 17; y++) {
        const ch = y === top ? "T" : "I";
        set(x, y, ch);
        set(x + 1, y, ch);
      }
    }

    for (let x = 0; x < W; x++) {
      set(x, 18, "=");
      set(x, 19, "#");
    }

    // Pórtico: a primeira letra fica no caminho, sob o friso de vitrais.
    set(20, 13, "?");
    set(21, 13, "B");
    set(22, 13, "?");
    set(23, 13, "B");
    set(24, 13, "?");
    for (let i = 0; i < 5; i++) set(20 + i, 10, "o");
    pipe(56, 3);
    set(66, 17, "+");

    pit(74, 81);
    [[72, 16], [73, 15], [74, 14], [75, 13], [76, 12], [77, 12], [78, 13], [79, 14], [80, 15]].forEach(function (p) {
      set(p[0], p[1], "o");
    });

    // Galeria da letra O: dá para correr por baixo ou subir no altar.
    fill(96, 14, 16, 1, "#");
    for (let i = 0; i < 8; i++) set(98 + i, 12, "o");
    set(108, 14, "?");
    set(114, 17, "+");

    // Claraboia: três lâminas de vidro sobem até a letra G.
    pit(122, 167);
    fill(123, 15, 14, 1, "=");
    fill(139, 13, 12, 1, "=");
    fill(153, 11, 12, 1, "=");
    for (let i = 0; i < 8; i++) set(154 + i, 9, "o");
    set(158, 6, "L");
    fill(166, 14, 8, 1, "=");
    for (let i = 0; i < 4; i++) vines.push({ x: 150 + i * 3, y: 12, len: 3, tone: 3 });
    set(184, 17, "+");

    for (let x = 197; x <= 201; x++) set(x, 17, "^");
    [[194, 15], [195, 14], [196, 13], [197, 12], [198, 12], [199, 13], [200, 14], [201, 15]].forEach(function (p) {
      set(p[0], p[1], "o");
    });
    fill(210, 14, 14, 1, "#");
    for (let i = 0; i < 6; i++) set(212 + i, 12, "o");
    set(220, 14, "?");
    pipe(232, 4);
    set(242, 17, "+");

    pit(248, 258);
    fill(251, 15, 6, 1, "=");
    set(252, 13, "o");
    set(253, 12, "o");
    set(254, 13, "o");
    set(270, 17, "+");

    pit(286, 310);
    fill(289, 15, 6, 1, "=");
    fill(298, 13, 9, 1, "=");
    for (let i = 0; i < 6; i++) set(299 + i, 11, "o");
    for (let x = 319; x <= 323; x++) set(x, 17, "^");
    [[316, 15], [317, 14], [318, 13], [319, 12], [320, 12], [321, 13], [322, 14], [323, 15]].forEach(function (p) {
      set(p[0], p[1], "o");
    });
    fill(332, 14, 12, 1, "#");
    for (let i = 0; i < 5; i++) set(334 + i, 12, "o");
    set(348, 17, "+");
    pipe(356, 3);

    // A soleira é alta o bastante para o herói e baixa demais para o guardião.
    pipe(392, 4);
    set(400, 17, "+");
    fill(406, 13, 12, 1, "#");
    for (let i = 0; i < 6; i++) set(407 + i, 11, "o");

    for (let y = 8; y <= 17; y++) {
      set(VITRAL_GATE, y, "#");
      set(VITRAL_GATE + 1, y, "#");
    }
    for (let i = 0; i < 6; i++) set(436 + i, 16, "o");

    let pane = 0;
    for (let x = 4; x <= 342; x += 26) {
      panes.push({ x: x, y: 0, tone: (pane % 3) + 1 });
      pane++;
    }
    panes.push({ x: 378, y: 0, tone: 1 });
    panes.push({ x: 424, y: 0, tone: 3 });
    [
      [30, 4, 2],
      [104, 4, 1],
      [176, 3, 3],
      [220, 4, 2],
      [340, 4, 1],
    ].forEach(function (r) {
      roses.push({ x: r[0], y: r[1], tone: r[2], big: false });
    });
    roses.push({ x: 404, y: 1, tone: 2, big: true });
    [8, 64, 140, 236, 320].forEach(function (x) {
      arches.push({ x: x, y: 6 });
    });
    arches.push({ x: VITRAL_GATE - 3, y: 5 });
    [48, 88, 190, 266, 360].forEach(function (x, i) {
      shafts.push({ x: x, y: 4, len: 3, tone: (i % 3) + 1 });
    });
    for (let i = 0; i < 14; i++) stars.push({ x: 16 + i * 26, y: 1, n: i * 2, tone: (i % 3) + 1 });
    for (let i = 0; i < 20; i++) {
      motes.push({
        x: 18 + (i * 23) % 450,
        y: 4 + (i % 4),
        p: i * 0.9,
        s: 0.7 + (i % 3) * 0.25,
        tone: (i % 3) + 1,
      });
    }
    for (let x = 6; x < W - 3; x += 5) {
      if (grid[16][x] !== " " || grid[17][x] !== " " || grid[18][x] !== "=") continue;
      const tone = [2, 1, 3][Math.floor(x / 5) % 3];
      mosaic.push({ x: x, y: 17, ch: "*o."[Math.floor(x / 5) % 3], tone: tone });
      if (x % 15 === 6 && grid[15][x] === " ") flowers.push({ x: x, y: 16, tone: 2 });
    }
    let lamp = 0;
    for (let x = 14; x < W - 4; x += 28) {
      if (grid[15][x] !== " " || grid[16][x] !== " " || grid[17][x] !== " " || grid[18][x] !== "=") continue;
      lanterns.push({ x: x, y: 16, tone: (lamp % 3) + 1 });
      lamp++;
    }

    world = grid;
    addGoomba(46, 18);
    addGoomba(104, 14);
    addGoomba(214, 14);
    addGoomba(370, 18);
    addBoss(422, 18);
    particles = [];
    pops = [];
    bumps = new Map();
  }

  function addGoomba(x, floorY) {
    if (floorY < 0 || floorY >= WORLD_H) return;
    const left = cell(x, floorY);
    const right = cell(x + 1, floorY);
    if (!SOLID.has(left) && !SOLID.has(right)) return;
    enemies.push({
      x: x,
      y: floorY - 2,
      w: 3,
      h: 2,
      vx: -3.15,
      vy: 0,
      alive: true,
      squash: 0,
      grounded: false,
      spawnX: x,
      spawnY: floorY - 2,
    });
  }

  function addBoss(x, floorY) {
    enemies.push({
      x: x,
      y: floorY - 4,
      w: 5,
      h: 4,
      vx: -3.2,
      vy: 0,
      alive: true,
      squash: 0,
      grounded: false,
      spawnX: x,
      spawnY: floorY - 4,
      boss: true,
      hp: 3,
      maxHp: 3,
      hurt: 0,
      hop: 1.5,
    });
  }

  function spawnPop(x, y, text) {
    pops.push({ x: x, y: y, vy: -4, life: 0.7, text: text });
  }

  function glassBurst(x, y, n) {
    for (let i = 0; i < n; i++) {
      particles.push({
        x: x + 2,
        y: y + 1,
        vx: (i - n / 2) * 3,
        vy: -7 - (i % 4) * 2,
        life: 0.5,
        ch: "*o+"[i % 3],
        tone: (i % 3) + 1,
      });
    }
  }

  function openVitral() {
    for (let y = 15; y <= 17; y++) {
      setCell(VITRAL_GATE, y, " ");
      setCell(VITRAL_GATE + 1, y, " ");
    }
    terminalX = VITRAL_TERMINAL;
    spawnPop(VITRAL_GATE - 6, 12, "VITRAL ABERTO");
    glassBurst(VITRAL_GATE - 1, 13, 10);
    sfx.glass();
  }

  function addCoin(n, x, y) {
    const before = Math.floor(coins / 100);
    coins += n;
    score += 100 * n;
    if (Math.floor(coins / 100) > before) {
      lives += 1;
      spawnPop(x, y - 1, "1-UP");
      sfx.oneUp();
    } else {
      spawnPop(x, y - 1, "100");
      sfx.coin();
    }
  }

  function bumpBlock(tx, ty) {
    const ch = cell(tx, ty);
    bumps.set(ty + "," + tx, 0.14);
    if (ch === "?" || ch === "L") {
      setCell(tx, ty, "X");
      if (ch === "L") {
        lives += 1;
        spawnPop(tx, ty - 1, "1-UP");
        sfx.oneUp();
      } else {
        addCoin(1, tx, ty);
      }
      return;
    }
    if (ch === "B") {
      setCell(tx, ty, " ");
      score += 50;
      spawnPop(tx, ty - 1, "50");
      particles.push(
        { x: tx, y: ty, vx: -7, vy: -12, life: 0.55, ch: "H" },
        { x: tx + 0.6, y: ty, vx: 7, vy: -13, life: 0.55, ch: "H" },
        { x: tx, y: ty + 0.4, vx: -4, vy: -7, life: 0.45, ch: "+" },
        { x: tx + 0.6, y: ty + 0.4, vx: 5, vy: -8, life: 0.45, ch: "+" }
      );
      sfx.break();
      return;
    }
    if (SOLID.has(ch)) sfx.bump();
  }

  function moveX(ent, dx, canStep) {
    if (dx === 0) return false;
    const prevX = ent.x;
    const prevY = ent.y;
    ent.x += dx;
    const tiles = bodyHits(ent);
    if (!tiles.length) return false;

    if (canStep) {
      const feet = prevY + ent.h;
      const top = Math.min.apply(null, tiles.map(function (t) { return t.y; }));
      const rise = feet - top;
      if (rise > 0 && rise <= 1.05) {
        ent.y = top - ent.h;
        if (!bodyHits(ent).length) return false;
        ent.y = prevY;
      }
    }

    ent.x = prevX;
    const sign = Math.sign(dx);
    for (let i = 0; i < 6; i++) {
      ent.x += sign * 0.08;
      if (bodyHits(ent).length) {
        ent.x -= sign * 0.08;
        break;
      }
    }
    return true;
  }

  function separate(ent) {
    if (!bodyHits(ent).length) return;
    const originX = ent.x;
    const originY = ent.y;
    for (let i = 1; i <= 32; i++) {
      const d = i * 0.1;
      ent.x = originX + d;
      if (!bodyHits(ent).length) return;
      ent.x = originX - d;
      if (!bodyHits(ent).length) return;
    }
    ent.x = originX;
    for (let i = 1; i <= 16; i++) {
      ent.y = originY - i * 0.1;
      if (!bodyHits(ent).length) return;
    }
    ent.y = originY;
  }

  function moveY(ent, doBump) {
    ent.vy = Math.min(MAX_FALL, ent.vy + GRAVITY * lastDt);
    ent.y += ent.vy * lastDt;
    ent.grounded = false;

    if (ent.vy > 0) {
      const tiles = overlapping(ent.x + 0.35, ent.y, ent.w - 0.7, ent.h, "feet");
      if (tiles.length) {
        const top = Math.min.apply(null, tiles.map(function (t) { return t.y; }));
        ent.y = top - ent.h;
        ent.vy = 0;
        ent.grounded = true;
      }
    } else if (ent.vy < 0) {
      const tiles = overlapping(ent.x + 0.1, ent.y, Math.max(0.4, ent.w - 0.2), ent.h, "head");
      if (tiles.length) {
        const bottom = Math.max.apply(null, tiles.map(function (t) { return t.y; }));
        ent.y = bottom + 1;
        ent.vy = 0;
        if (doBump) {
          const cx = ent.x + ent.w / 2;
          const row = tiles.filter(function (t) { return t.y === bottom; });
          row.sort(function (a, b) {
            return Math.abs(a.x + 0.5 - cx) - Math.abs(b.x + 0.5 - cx);
          });
          if (row[0]) bumpBlock(row[0].x, row[0].y);
        }
      }
    }
    separate(ent);
  }

  let lastDt = 0.016;

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function hurt(ignoreInv) {
    if (mode !== "play") return;
    if (!ignoreInv && player.inv > 0) return;
    lives -= 1;
    lostLife = true;
    sfx.hurt();
    shakeT = 0.28;
    mode = "dead";
    deathT = 0.85;
    player.vy = -13;
    player.vx = 0;
    player.grounded = false;
  }

  function respawn() {
    player.x = checkpoint.x;
    player.y = checkpoint.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.facing = 1;
    player.inv = 2.2;
    camX = clamp(checkpoint.x - 10, 0, Math.max(0, WORLD_W - VIEW_W));
    enemies.forEach(function (e) {
      if (!e.alive) return;
      e.x = e.spawnX;
      e.y = e.spawnY;
      e.vx = e.boss ? -3.2 : -3.15;
      e.vy = 0;
      e.grounded = false;
      if (e.boss) {
        e.hp = e.maxHp;
        e.hurt = 0;
        e.hop = 1.5;
      }
    });
    mode = "play";
  }

  function terminalArt(n) {
    const labels = ["BYTE 256", "SEMENTES", "ARQUIVO ", "PRISMA  "];
    const pulse = Math.floor(animTime * 3) % 3;
    return [
      "  .----------.",
      "  | " + labels[n - 1] + " |",
      "  | > " + ["_     ", "__    ", "___   "][pulse] + " |",
      "  '----..----'",
      " >>   _||_",
      "    /______\\",
    ];
  }

  let puzzle = null;
  const directionKeys = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  };

  const FLOWERS = ["(@)", "{*}", "<o>", "\\|/", "(%)", "[#]"];
  const BOOKS = [
    ["LIVRO", "Tem capa, lombada e paginas."],
    ["ESTANTE", "Guarda livros em prateleiras."],
    ["PAGINA", "Vire uma para continuar lendo."],
    ["AUTOR", "Quem escreveu a obra."],
    ["TITULO", "O nome de uma obra."],
    ["INDICE", "Lista assuntos e suas paginas."],
  ];
  const ACTIONS = ["", "", "Virar", "Usar", "Girar"];

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function nextBook() {
    const [word, clue] = puzzle.books[puzzle.round];
    const tiles = shuffle([...word]);
    if (tiles.join("") === word) tiles.push(tiles.shift());
    Object.assign(puzzle, { word, clue, tiles, picked: [], cursor: 0, wrong: false });
  }

  function startChallenge() {
    puzzle = { cursor: 0, moves: 0 };
    if (phase === 2) {
      puzzle.deck = shuffle([...FLOWERS, ...FLOWERS]);
      puzzle.matched = new Set();
      puzzle.open = [];
      puzzle.delay = 0;
      setStatus("Sementes · Vire duas cartas de cada vez e encontre os seis pares.");
    } else if (phase === 3) {
      puzzle.books = shuffle(BOOKS.slice()).slice(0, 3);
      puzzle.round = 0;
      nextBook();
      setStatus("Arquivo · Use as pistas para montar três palavras. Seta para baixo desfaz a última letra.");
    } else {
      // Coordenadas em caracteres, na ordem em que o feixe deve alcançar os espelhos.
      puzzle.mirrors = [[12, 12], [12, 3], [34, 3], [34, 16], [55, 16], [55, 8]];
      puzzle.faces = ["\\", "/", "/", "\\", "\\", "/"];
      setStatus("Prisma · Gire os espelhos para levar o feixe até o cristal.");
    }
  }

  function chooseFlower() {
    const { cursor, deck, matched, open } = puzzle;
    if (puzzle.delay || matched.has(cursor) || open.includes(cursor)) return;
    open.push(cursor);
    if (open.length === 1) return sfx.mark();
    puzzle.moves++;
    if (deck[open[0]] !== deck[open[1]]) {
      puzzle.delay = 1.1;
      sfx.bump();
      return;
    }
    open.forEach(index => matched.add(index));
    puzzle.open = [];
    if (matched.size === deck.length) win();
    else sfx.coin();
  }

  function undoLetter() {
    if (puzzle.picked.length) puzzle.cursor = puzzle.picked.pop();
    puzzle.wrong = false;
  }

  function chooseLetter() {
    const { tiles, picked, cursor, word } = puzzle;
    if (picked.includes(cursor)) return;
    picked.push(cursor);
    puzzle.wrong = false;
    if (picked.length < word.length) {
      do { puzzle.cursor = (puzzle.cursor + 1) % tiles.length; }
      while (picked.includes(puzzle.cursor));
      return sfx.mark();
    }
    if (picked.map(i => tiles[i]).join("") !== word) {
      puzzle.wrong = true;
      puzzle.picked = [];
      puzzle.cursor = 0;
      return sfx.bump();
    }
    if (++puzzle.round === puzzle.books.length) return win();
    sfx.coin();
    nextBook();
  }

  function traceLight() {
    const path = [];
    let x = 5, y = 12, dx = 1, dy = 0;
    while (x >= 5 && x <= 68 && y >= 2 && y <= 17) {
      const i = puzzle.mirrors.findIndex(([mx, my]) => mx === x && my === y);
      if (i < 0) path.push([x, y, dx ? "-" : "|"]);
      else if (puzzle.faces[i] === "/") [dx, dy] = [-dy, -dx];
      else [dx, dy] = [dy, dx];
      x += dx;
      y += dy;
    }
    return { path, lit: x === 69 && y === 8 };
  }

  function turnMirror() {
    const { faces, cursor } = puzzle;
    faces[cursor] = faces[cursor] === "/" ? "\\" : "/";
    puzzle.moves++;
    if (traceLight().lit) win();
    else sfx.mark();
  }

  function moveCursor(direction) {
    const step = direction === "left" || direction === "up" ? -1 : 1;
    if (phase === 2) {
      const delta = direction === "up" || direction === "down" ? 4 * step : step;
      puzzle.cursor = (puzzle.cursor + delta + 12) % 12;
    } else if (phase === 3) {
      if (direction === "down") return undoLetter();
      const size = puzzle.tiles.length;
      do { puzzle.cursor = (puzzle.cursor + step + size) % size; }
      while (puzzle.picked.includes(puzzle.cursor));
    } else {
      const size = puzzle.mirrors.length;
      puzzle.cursor = (puzzle.cursor + step + size) % size;
    }
  }

  function challengeFrame() {
    const buf = blank(), ink = blankInk();
    function draw(x, y, text, color = 0) {
      for (let i = 0; i < text.length; i++) {
        buf[y][x + i] = text[i];
        ink[y][x + i] = color;
      }
    }
    let footer;
    if (phase === 2) {
      puzzle.deck.forEach((flower, i) => {
        const x = 3 + i % 4 * 13, y = 1 + Math.floor(i / 4) * 6;
        const found = puzzle.matched.has(i);
        const shown = found || puzzle.open.includes(i);
        const selected = i === puzzle.cursor;
        const border = selected ? "+=======+" : "+-------+";
        draw(x, y, border, +selected);
        draw(x, y + 1, "|  " + (shown ? flower : " ? ") + "  |", +shown);
        draw(x, y + 2, shown ? "|  \\|/  |" : "|  ...  |");
        draw(x, y + 3, found ? "|  OK!  |" : "|_______|", +found);
        if (selected) draw(x - 2, y + 1, ">>", 1);
      });
      draw(56, 3, "JARDIM DE PARES", 1);
      draw(56, 5, "PARES   " + puzzle.matched.size / 2 + "/6");
      draw(56, 6, "JOGADAS " + puzzle.moves);
      draw(56, 10, "Encontre as duas");
      draw(56, 11, "flores iguais.");
      draw(56, 14, puzzle.reveal ? "Jardim completo!" : puzzle.delay ? "Tente outro par." : puzzle.open.length ? "E a outra?" : "Escolha uma carta.", 1);
      footer = " SETAS MOVEM    ENTER / VIRAR ABRE A CARTA";
    } else if (phase === 3) {
      const { round, tiles, picked, clue, cursor } = puzzle;
      centerOn(buf, 1, "___ / ARQUIVO DA BIBLIOTECA / ___");
      centerOn(buf, 3, puzzle.reveal ? "ARQUIVO RESTAURADO" : "FICHA " + (round + 1) + " DE 3");
      centerOn(buf, 5, clue);
      const left = Math.floor((VIEW_W - tiles.length * 6) / 2);
      tiles.forEach((ch, i) => {
        const x = left + i * 6;
        draw(x + 2, 8, i < picked.length ? tiles[picked[i]] : "_", 1);
        draw(x, 11, i === cursor ? "+===+" : "+---+", +(i === cursor));
        draw(x, 12, "| " + (picked.includes(i) ? "." : ch) + " |", +(i === cursor));
        draw(x, 13, "+---+", +(i === cursor));
        if (i === cursor) draw(x + 2, 14, "^", 1);
      });
      centerOn(buf, 17, puzzle.wrong ? "A palavra nao confere. Tente de novo." : "Complete a palavra sem acentos.");
      footer = " ESQ/DIR ESCOLHE   ENTER USA   BAIXO DESFAZ";
    } else {
      const { path, lit } = traceLight();
      draw(1, 12, "[*]>", 1);
      draw(69, 8, "<*>", 3);
      draw(65, 6, lit ? "* ACESO *" : " CRISTAL", 3);
      path.forEach(([x, y, ch]) => draw(x, y, ch, 1));
      puzzle.mirrors.forEach(([x, y], i) => {
        const selected = i === puzzle.cursor;
        draw(x, y, puzzle.faces[i], selected ? 2 : 3);
        if (selected && !lit) {
          for (const offset of [-1, 1]) {
            draw(x + offset, y - 1, "+", 2);
            draw(x + offset, y + 1, "+", 2);
          }
        }
      });
      draw(2, 0, "ESPELHO " + (puzzle.cursor + 1) + "/6    GIROS " + puzzle.moves);
      centerOn(buf, 19, lit ? "VITORIA  *  O vitral voltou a brilhar!" : "Leve a luz de [*] ate o cristal <*>.");
      footer = " SETAS ESCOLHEM    ENTER / GIRAR TROCA O ESPELHO";
    }
    const name = ["", "", "SEMENTES", "ARQUIVO", "PRISMA"][phase];
    const title = mode === "pause" ? "PAUSA" : name;
    return paint(buf, ink, " JOGASC  /  " + title + "     VIDAS " + lives + "     TEMPO " + pad(elapsed, 4),
      puzzle.reveal ? " " + result : footer + "    R REINICIA    ESC PAUSA");
  }

  function startPuzzle() {
    cancelPlus();
    mode = "puzzle";
    if (phase !== 1) {
      startChallenge();
      sfx.mark();
      syncUI();
      return;
    }
    puzzle = { cells: Array(16).fill(0), moves: 0, stuck: false, last: -1 };
    addTile();
    addTile();
    puzzle.last = -1;
    sfx.mark();
    setStatus("BYTE 256 · Use as quatro setas ou WASD para juntar números iguais.");
    syncUI();
  }

  function addTile() {
    const empty = [];
    puzzle.cells.forEach((value, i) => { if (!value) empty.push(i); });
    const index = empty[Math.floor(Math.random() * empty.length)];
    puzzle.cells[index] = Math.random() < 0.9 ? 2 : 4;
    puzzle.last = index;
  }

  // Lê cada linha ou coluna a partir da borda para onde as peças deslizam.
  function slide(cells, direction) {
    const vertical = direction === "up" || direction === "down";
    const reverse = direction === "right" || direction === "down";
    const next = Array(16).fill(0);
    for (let line = 0; line < 4; line++) {
      const index = offset => {
        const pos = reverse ? 3 - offset : offset;
        return vertical ? pos * 4 + line : line * 4 + pos;
      };
      const values = [0, 1, 2, 3].map(i => cells[index(i)]).filter(Boolean);
      let dest = 0;
      for (let i = 0; i < values.length; i++) {
        let value = values[i];
        if (value === values[i + 1]) {
          value *= 2;
          i++;
        }
        next[index(dest++)] = value;
      }
    }
    return next.some((v, i) => cells[i] !== v) ? next : null;
  }

  function movePuzzle(direction) {
    if (phase !== 1) return moveCursor(direction);
    if (puzzle.stuck) return;
    const next = slide(puzzle.cells, direction);
    if (!next) return;
    puzzle.moves++;
    puzzle.cells = next;
    if (next.includes(256)) {
      puzzle.last = -1;
      setStatus("256 formado! Acesso ao jardim liberado.");
      win();
      return;
    }
    addTile();
    if (!next.includes(0) && !slide(next, "left") && !slide(next, "up")) {
      puzzle.stuck = true;
      sfx.bump();
      setStatus("Sem movimentos. Pressione Enter ou toque em Tentar para repetir só o desafio.");
      syncUI();
    } else {
      tone(180 + 45 * Math.log2(Math.max(...next)), 0.06, "square", 0.025);
    }
  }

  function puzzleFrame() {
    const buf = blank();
    const bestTile = Math.max(...puzzle.cells);
    const level = Math.log2(bestTile);
    const done = bestTile === 256;
    const edge = "+---------".repeat(4) + "+";
    for (let row = 0; row <= 4; row++) blit(buf, 2, 1 + row * 4, [edge]);
    puzzle.cells.forEach((value, i) => {
      const x = 2 + i % 4 * 10;
      const y = 2 + Math.floor(i / 4) * 4;
      const label = !value ? "." : i === puzzle.last ? "[" + value + "]" : String(value);
      blit(buf, x, y, ["|         |", "|         |", "|         |"]);
      blit(buf, x + 5 - Math.floor(label.length / 2), y + 1, [label]);
    });
    blit(buf, 46, 1, [
      "  ___   ___    __ ",
      " |__ \\ | __|  / / ",
      "  / /  |__ \\ / _ \\",
      " /___| |___/ \\___/",
      "",
      "SINAL  [" + "#".repeat(level) + ".".repeat(8 - level) + "]",
      "MAIOR PECA   " + bestTile,
      "MOVIMENTOS   " + puzzle.moves,
      "",
      "----------------------------",
      ...(done ? ["ACESSO LIBERADO", "LETRAS [" + wordProgress() + "]", "A SEGUIR: LUZ NO JARDIM"]
        : puzzle.stuck ? ["SEM MOVIMENTOS", "ENTER OU TENTAR", "SUAS VIDAS ESTAO A SALVO"]
        : ["DESLIZE AS PECAS", "JUNTE PARES IGUAIS", "2 + 2 = 4   ...   ATE 256"]),
      "",
      "[ ] PECA NOVA",
    ]);
    if (done) centerOn(buf, 19, result);
    const title = mode === "pause" ? "PAUSA" : "BYTE 256";
    const footer = done ? " ENTER OU SEGUIR PARA ENTRAR NO JARDIM" :
      " SETAS OU WASD MOVEM    R REINICIA O PAINEL    ESC PAUSA    C COPIA";
    return paint(buf, null, " JOGASC  /  VALE VERDE  /  " + title + "       VIDAS " + lives + "    TEMPO " + pad(elapsed, 4), footer);
  }

  function win() {
    if (mode !== "puzzle") return;
    if (phase === 1 && !puzzle?.cells.includes(256)) return;
    if (phase !== 1) {
      puzzle.reveal = 1.5;
      setStatus(["", "", "Jardim completo!", "Arquivo restaurado!", "Cristal aceso!"][phase]);
    }
    score += 1000;
    sfx.win();
    finishStage();
    if (phase < STAGES.length) {
      mode = "clear";
      clearT = phase === 1 ? 3 : 4.5;
      syncUI();
      return;
    }
    mode = "win";
    rememberBest();
    syncUI();
  }

  function updatePlay(dt) {
    if (player.grounded) coyote = COYOTE;
    else coyote -= dt;

    let dir = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA") || holding("left")) dir -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD") || holding("right")) dir += 1;

    if (jumpCut && player.vy < -7) player.vy = -7;
    jumpCut = false;

    if (jumpQueued > 0 && (player.grounded || coyote > 0)) {
      player.vy = JUMP_V;
      player.grounded = false;
      coyote = 0;
      jumpQueued = 0;
      sfx.jump();
    } else {
      jumpQueued -= dt;
    }

    const turning = dir !== 0 && player.vx !== 0 && Math.sign(player.vx) !== dir;
    const acc = turning ? ACC * 2.2 : (player.grounded ? ACC : AIR_ACC);
    if (dir !== 0) {
      player.vx += dir * acc * dt;
      player.facing = dir;
    } else if (player.grounded) {
      const drop = FRICTION * dt;
      if (Math.abs(player.vx) <= drop) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * drop;
    }
    player.vx = clamp(player.vx, -MAX_RUN, MAX_RUN);

    const blocked = moveX(player, player.vx * dt, player.grounded);
    if (blocked) player.vx = 0;
    moveY(player, true);

    if (player.y > WORLD_H + 2) hurt(true);

    enemies.forEach(function (e) {
      if (!e.alive) {
        e.squash -= dt;
        return;
      }
      if (e.x > Math.round(camX) + VIEW_W + 1) return;
      if (e.boss) {
        if (e.hurt > 0) e.hurt -= dt;
        else if (e.grounded) {
          e.hop -= dt;
          if (e.hop <= 0) {
            e.vy = -9;
            e.grounded = false;
            e.hop = 1.8;
          }
        }
      }
      if (e.grounded) {
        const dir = Math.sign(e.vx) || -1;
        const ahead = dir > 0 ? Math.floor(e.x + e.w + 0.02) : Math.floor(e.x - 0.02);
        const foot = Math.floor(e.y + e.h + 0.02);
        if (!solidAt(ahead, foot)) e.vx *= -1;
      }
      const hitWall = moveX(e, e.vx * dt, false);
      moveY(e, !!e.boss);
      if (hitWall) e.vx *= -1;
      if (e.y > WORLD_H + 4) {
        if (e.boss) {
          e.x = e.spawnX;
          e.y = e.spawnY;
          e.vy = 0;
        } else e.alive = false;
      }
    });

    if (mode === "play") {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) continue;
        if (!overlap(player, e)) continue;
        if (e.boss && e.hurt > 0) continue;
        const fromAbove = player.vy > 0 && (player.y + player.h) < e.y + e.h * 0.8;
        if (fromAbove) {
          player.grounded = false;
          player.vy = e.boss ? -16 : -14;
          if (e.boss) {
            e.hp -= 1;
            e.hurt = 0.7;
            e.vx = Math.sign(e.vx || -1) * Math.min(6.4, Math.abs(e.vx) + 1.6);
            score += 200;
            shakeT = 0.16;
            if (e.hp <= 0) {
              e.alive = false;
              e.squash = 0.9;
              spawnPop(e.x - 1, e.y - 1, "QUEBRA");
              openVitral();
            } else {
              glassBurst(e.x, e.y, 4);
              spawnPop(e.x, e.y - 1, "200");
              sfx.stomp();
            }
          } else {
            e.alive = false;
            e.squash = 0.5;
            score += 100;
            spawnPop(e.x, e.y - 1, "100");
            sfx.stomp();
          }
        } else {
          hurt();
          break;
        }
      }
    }

    if (mode === "play") {
      collectLetters();
      const x0 = Math.floor(player.x + 0.05);
      const x1 = Math.floor(player.x + player.w - 0.05);
      const y0 = Math.floor(player.y + 0.05);
      const y1 = Math.floor(player.y + player.h - 0.05);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const ch = cell(x, y);
          if (ch === "o") {
            setCell(x, y, " ");
            addCoin(1, x, y);
          } else if (ch === "+") {
            if (x > checkpoint.mark && solidAt(x, 18)) {
              checkpoint.x = x;
              checkpoint.y = 15;
              checkpoint.mark = x;
              spawnPop(x - 3, 13, "RETORNO");
              sfx.mark();
            }
          } else if (ch === "^" && player.inv <= 0) {
            hurt();
          }
        }
      }
    }

    if (mode === "play" && player.grounded && player.x + player.w > terminalX) {
      startPuzzle();
    }

    enemies = enemies.filter(function (e) { return e.alive || e.squash > 0; });
  }

  function updateFloaters(dt) {
    particles.forEach(function (p) {
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    particles = particles.filter(function (p) { return p.life > 0 && p.y < WORLD_H + 3; }).slice(0, 40);

    pops.forEach(function (p) {
      p.y += p.vy * dt;
      p.life -= dt;
    });
    pops = pops.filter(function (p) { return p.life > 0; });

    Array.from(bumps.keys()).forEach(function (key) {
      const next = bumps.get(key) - dt;
      if (next <= 0) bumps.delete(key);
      else bumps.set(key, next);
    });
  }

  function updateCamera(dt) {
    const ahead = player.facing * 8;
    let target = player.x + player.w / 2 - VIEW_W * 0.42 + ahead;
    const max = Math.max(0, WORLD_W - VIEW_W);
    target = clamp(target, 0, max);
    camX += (target - camX) * Math.min(1, dt * 5);
    camX = clamp(camX, 0, max);
  }

  function update(dt) {
    lastDt = dt;
    if (puzzle?.reveal && mode !== "pause") {
      puzzle.reveal -= dt;
      if (puzzle.reveal <= 0) puzzle = null;
    }
    if (mode === "clear") {
      clearT -= dt;
      if (clearT <= 0) startPhase(phase + 1, true);
      return;
    }
    if (mode === "puzzle") {
      if (phase === 2 && puzzle.delay > 0) {
        puzzle.delay = Math.max(0, puzzle.delay - dt);
        if (!puzzle.delay) puzzle.open = [];
      }
      return;
    }
    if (mode === "pause" || mode === "title" || mode === "win" || mode === "over") return;

    animTime += dt;

    if (shakeT > 0) {
      shakeT -= dt;
      shakeX = Math.floor(animTime * 45) % 2 === 0 ? 1 : -1;
    } else {
      shakeX = 0;
    }

    if (mode === "dead") {
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;
      deathT -= dt;
      updateFloaters(dt);
      if (deathT <= 0) {
        if (lives <= 0) {
          mode = "over";
          rememberBest();
          syncUI();
        } else {
          respawn();
        }
      }
      return;
    }

    if (player.inv > 0) player.inv -= dt;
    updatePlay(dt);
    updateFloaters(dt);
    updateCamera(dt);
  }

  function border() {
    return "+" + "-".repeat(VIEW_W) + "+";
  }

  function wrap(text) {
    const clean = String(text).replace(/[^\x20-\x7E]/g, " ");
    const cut = clean.length > VIEW_W ? clean.slice(0, VIEW_W) : clean;
    return "|" + cut + " ".repeat(VIEW_W - cut.length) + "|";
  }

  function escChar(ch) {
    if (ch === "&") return "&amp;";
    if (ch === "<") return "&lt;";
    if (ch === ">") return "&gt;";
    return ch;
  }

  function htmlLine(chars, inks) {
    let html = "";
    let i = 0;
    while (i < chars.length) {
      const tone = inks ? inks[i] : 0;
      let j = i + 1;
      while (j < chars.length && (inks ? inks[j] : 0) === tone) j++;
      let chunk = "";
      for (let k = i; k < j; k++) chunk += escChar(chars[k]);
      const inkClass = tone === 1 ? "ink2" : tone === 2 ? "ink3" : tone === 3 ? "ink4" : "";
      html += inkClass ? '<span class="' + inkClass + '">' + chunk + "</span>" : chunk;
      i = j;
    }
    return html;
  }

  function paint(buf, ink, hudText, footText) {
    const textLines = [border(), wrap(hudText), border()];
    const htmlLines = textLines.slice();
    for (let y = 0; y < VIEW_H; y++) {
      textLines.push(wrap(buf[y].join("")));
      htmlLines.push("|" + htmlLine(buf[y], ink ? ink[y] : null) + "|");
    }
    const foot = wrap(footText);
    const edge = border();
    textLines.push(edge, foot, edge);
    htmlLines.push(edge, foot, edge);
    return { text: textLines.join("\n"), html: htmlLines.join("\n") };
  }

  function blank() {
    return Array.from({ length: VIEW_H }, function () {
      return Array(VIEW_W).fill(" ");
    });
  }

  function blankInk() {
    return Array.from({ length: VIEW_H }, function () {
      return Array(VIEW_W).fill(0);
    });
  }

  function centerOn(buf, row, text) {
    const x = Math.max(0, Math.floor((VIEW_W - text.length) / 2));
    for (let i = 0; i < text.length && x + i < VIEW_W; i++) buf[row][x + i] = text[i];
  }

  function put(buf, x, y, ch) {
    if (ch === " ") return;
    if (x >= 0 && y >= 0 && x < VIEW_W && y < VIEW_H) buf[y][x] = ch;
  }

  function blit(buf, x, y, sprite) {
    const ox = Math.round(x);
    const oy = Math.round(y);
    for (let r = 0; r < sprite.length; r++) {
      const line = sprite[r];
      for (let c = 0; c < line.length; c++) put(buf, ox + c, oy + r, line[c]);
    }
  }

  const LETTERS = {
    J: ["  #  ", "  #  ", "  #  ", "# #  ", " #   "],
    O: [" ### ", "#   #", "#   #", "#   #", " ### "],
    G: [" ### ", "#    ", "# ###", "#   #", " ### "],
    A: ["  #  ", " # # ", "#####", "#   #", "#   #"],
    S: [" ####", "#    ", " ### ", "    #", "#### "],
    C: [" ### ", "#    ", "#    ", "#    ", " ### "],
  };

  function logoLines() {
    const rows = ["", "", "", "", ""];
    "JOGASC".split("").forEach(function (ch, index) {
      LETTERS[ch].forEach(function (row, i) {
        rows[i] += (index ? " " : "") + row;
      });
    });
    return rows;
  }

  function buildTitleBuffer() {
    const buf = blank();
    logoLines().forEach(function (line, i) {
      centerOn(buf, i, line);
    });
    centerOn(buf, 6, "JUNTE [J] [O] [G] [A] [S] [C] PARA GANHAR UMA VIDA");
    [
      "ENTER OU JOGAR PARA COMECAR",
      "SETAS CORREM    ESPACO OU PULAR",
      "CAIA EM CIMA DO INIMIGO",
      "TOQUE NO + PARA MARCAR O RETORNO",
      "ESC PAUSA E DEIXA O TEXTO PARADO",
    ].forEach(function (line, i) {
      centerOn(buf, 7 + i, line);
    });

    for (let x = 4; x < VIEW_W - 4; x++) {
      buf[18][x] = "=";
      buf[19][x] = "#";
    }
    blit(buf, 8, 15, STAND);
    blit(buf, 20, 16, PONTEIRO[0]);
    put(buf, 32, 16, "H");
    put(buf, 33, 16, "!");
    put(buf, 34, 16, "H");
    blit(buf, 13, 14, ["[J]"]);
    put(buf, 32, 14, "o");
    put(buf, 33, 13, "o");
    put(buf, 34, 14, "o");
    put(buf, 44, 15, "/");
    put(buf, 45, 15, "\\");
    put(buf, 44, 16, "|");
    put(buf, 45, 16, "|");
    put(buf, 44, 17, "|");
    put(buf, 45, 17, "|");
    blit(buf, 55, 12, terminalArt(1));
    return buf;
  }

  function glyph(ch, x, y) {
    if ("[].-".includes(ch)) return ch;
    if (ch === "o") {
      const frame = Math.floor(animTime * 6 + x) % 4;
      return "oO*O"[frame];
    }
    if (ch === "B") return "H";
    if (ch === "#") return "#";
    if (ch === "?" || ch === "L") return "!";
    if (ch === "X") return ":";
    if (ch === "=") return "=";
    if (ch === "^") return "^";
    if (ch === "+") return x === checkpoint.mark ? "*" : "+";
    if (ch === '"') return '"';
    if (ch === "T") {
      const left = x > 0 && (world[y][x - 1] === "T" || world[y][x - 1] === "I");
      return left ? "\\" : "/";
    }
    if (ch === "I") return "|";
    return " ";
  }

  function viewOrigin() {
    return Math.round(camX) + shakeX;
  }

  function buildWorldBuffer() {
    const buf = blank();
    const ink = blankInk();
    const origin = viewOrigin();
    const accent = phase >= 2 ? 1 : 0;

    function worldPut(wx, wy, ch, tone) {
      if (!ch || ch === " ") return;
      const sx = Math.round(wx) - origin;
      const sy = Math.round(wy);
      put(buf, sx, sy, ch);
      if (sx >= 0 && sy >= 0 && sx < VIEW_W && sy < VIEW_H) ink[sy][sx] = tone || 0;
    }

    function worldBlit(wx, wy, sprite, clear, tone) {
      const ox = Math.round(wx) - origin;
      const oy = Math.round(wy);
      for (let r = 0; r < sprite.length; r++) {
        const line = sprite[r];
        for (let c = 0; c < line.length; c++) {
          const ch = line[c];
          if (ch === " " && !clear) continue;
          const sx = ox + c;
          const sy = oy + r;
          if (sx >= 0 && sy >= 0 && sx < VIEW_W && sy < VIEW_H) {
            buf[sy][sx] = ch;
            ink[sy][sx] = ch === " " ? 0 : (tone || 0);
          }
        }
      }
    }

    if (phase === 3) {
      const shelf = ["| ||/|  || |/|| |", "|_||_|__||_|_||_|", "+---------------+"];
      for (let x = 1; x < WORLD_W; x += 20) worldBlit(x, 0, shelf);
      for (const b of BRIDGES) {
        if (cell(b.x, b.y) === ".") {
          worldBlit(b.x, 6, ["[" + b.key + "] -> ====="], false, accent);
        }
      }
    }

    clouds.forEach(function (c) {
      worldBlit(c.x, c.y, ["  __  ", " (  ) "]);
    });

    stars.forEach(function (s) {
      const twinkle = Math.floor(animTime * 2 + s.n) % 6 === 0 ? "*" : ".";
      worldPut(s.x, s.y, twinkle, s.tone || accent);
    });

    panes.forEach(function (p) {
      worldBlit(p.x, p.y, PANE, false, p.tone);
    });
    roses.forEach(function (r) {
      worldBlit(r.x, r.y, r.big ? ROSE_GRANDE : ROSE, false, r.tone);
    });
    arches.forEach(function (a) {
      worldBlit(a.x, a.y, ARCH, false, 1);
    });
    shafts.forEach(function (s) {
      for (let i = 0; i < s.len; i++) worldPut(s.x, s.y + i, "|", s.tone);
    });

    for (let sy = 0; sy < VIEW_H; sy++) {
      const wy = sy;
      if (wy < 0 || wy >= WORLD_H) continue;
      for (let sx = 0; sx < VIEW_W; sx++) {
        const wx = sx + origin;
        if (wx < 0 || wx >= WORLD_W) continue;
        const ch = world[wy][wx];
        if (ch === " ") continue;
        const g = glyph(ch, wx, wy);
        if (!g || g === " ") continue;
        let tone = 0;
        if (phase === 4) {
          if (ch === "o") tone = [1, 2, 3][wx % 3];
          else if (ch === "^" || ch === "B") tone = 2;
          else if (ch === "+" || ch === "?" || ch === "L" || ch === "X") tone = 1;
          else if (ch === "T" || ch === "I" || (ch === "=" && wy < 18)) tone = 3;
        } else if (accent && (ch === "o" || ch === "^" || ch === "+" || ch === "T")) tone = 1;
        const bumping = bumps.has(wy + "," + wx);
        if (bumping && sy > 0) {
          buf[sy - 1][sx] = g;
          ink[sy - 1][sx] = tone;
        } else {
          buf[sy][sx] = g;
          ink[sy][sx] = tone;
        }
      }
    }

    bushes.forEach(function (b) {
      worldBlit(b.x, b.y, ["(vvv)"]);
    });

    flowers.forEach(function (f) {
      worldPut(f.x, f.y, "*", f.tone != null ? f.tone : accent);
    });
    mosaic.forEach(function (m) {
      worldPut(m.x, m.y, m.ch, m.tone);
    });
    lanterns.forEach(function (l) {
      worldPut(l.x, l.y, "|", 0);
      worldPut(l.x, l.y - 1, "*", l.tone != null ? l.tone : accent);
    });
    windows.forEach(function (w) {
      worldPut(w.x, w.y, "+", w.tone != null ? w.tone : accent);
    });
    vines.forEach(function (v) {
      const tone = v.tone != null ? v.tone : 0;
      const len = v.len || 1;
      for (let i = 0; i < len; i++) worldPut(v.x, v.y + i, i === len - 1 ? "v" : "|", tone);
    });
    fireflies.forEach(function (f) {
      const x = f.x + Math.sin(animTime * 1.4 + f.p) * 1.4;
      const y = f.y + Math.cos(animTime * 1.1 + f.p) * 0.45;
      const ch = Math.floor(animTime * 5 + f.p) % 2 === 0 ? "*" : ".";
      worldPut(x, y, ch, f.tone != null ? f.tone : accent);
    });
    motes.forEach(function (m) {
      const x = m.x + Math.sin(animTime * m.s + m.p) * 2.2;
      const y = m.y + Math.cos(animTime * 0.7 + m.p) * 0.7;
      const ch = "*+."[Math.floor(animTime * 4 + m.p) % 3];
      worldPut(x, y, ch, m.tone);
    });

    for (const letter of letters) {
      if (!letter.found) worldBlit(letter.x - 1, letter.y, ["[" + letter.ch + "]"], false, accent);
    }

    if (terminalX < WORLD_W) worldBlit(terminalX, 12, terminalArt(phase), true, accent);

    particles.forEach(function (p) { worldPut(p.x, p.y, p.ch, p.tone || 0); });

    enemies.forEach(function (e) {
      if (e.boss) return;
      if (e.alive) {
        const frame = Math.floor(animTime * 6) % 2;
        worldBlit(e.x, e.y, PONTEIRO[frame], true);
      } else {
        worldBlit(e.x, e.y, PONTEIRO_FLAT, true);
      }
    });

    const blink = player.inv > 0 && Math.floor(animTime * 14) % 2 === 0;
    if (!(mode === "play" && blink)) {
      let sprite;
      if (mode === "dead") sprite = DEAD;
      else if (!player.grounded) sprite = JUMP;
      else if (Math.abs(player.vx) > 1.2) sprite = RUN[Math.floor(animTime * Math.max(8, Math.abs(player.vx))) % 2];
      else sprite = STAND;
      if (player.facing < 0) sprite = mirrorSprite(sprite);
      worldBlit(player.x - 0.5, player.y, sprite, true, 0);
    }

    pops.forEach(function (p) {
      for (let i = 0; i < p.text.length; i++) worldPut(p.x + i, p.y, p.text[i], accent);
    });

    if (phase >= 2) {
      const detail = "oO*+^[]_()<>";
      for (let y = 0; y < VIEW_H; y++) {
        for (let x = 0; x < VIEW_W; x++) {
          if (ink[y][x] === 0 && detail.indexOf(buf[y][x]) >= 0) ink[y][x] = 1;
        }
      }
      enemies.forEach(function (e) {
        if (e.boss) return;
        const ox = Math.round(e.x) - origin;
        const oy = Math.round(e.y) + 1;
        if (oy < 0 || oy >= VIEW_H) return;
        for (let c = 0; c < 3; c++) {
          const sx = ox + c;
          if (sx >= 0 && sx < VIEW_W) ink[oy][sx] = 0;
        }
      });
    }

    enemies.forEach(function (e) {
      if (!e.boss || (!e.alive && e.squash <= 0)) return;
      const frame = !e.alive ? GUARDIAO_FIM : (e.hurt > 0 ? GUARDIAO_HIT : GUARDIAO[Math.floor(animTime * 5) % 2]);
      worldBlit(e.x - 1, e.y, frame, true, e.alive && e.hurt <= 0 ? 3 : 2);
      if (e.alive) worldPut(e.x + 6, e.y + 1, String(e.hp), 2);
    });

    return { buf: buf, ink: ink };
  }

  function overlay(buf, ink, lines) {
    const innerW = Math.max.apply(null, lines.map(function (line) { return line.length; }));
    const boxW = innerW + 4;
    const boxH = lines.length + 2;
    const x0 = Math.floor((VIEW_W - boxW) / 2);
    const y0 = Math.floor((VIEW_H - boxH) / 2);
    for (let j = 0; j < boxH; j++) {
      for (let i = 0; i < boxW; i++) {
        let ch = " ";
        if (j === 0 || j === boxH - 1) ch = (i === 0 || i === boxW - 1) ? "+" : "-";
        else if (i === 0 || i === boxW - 1) ch = "|";
        const x = x0 + i;
        const y = y0 + j;
        if (x >= 0 && y >= 0 && x < VIEW_W && y < VIEW_H) {
          buf[y][x] = ch;
          if (ink) ink[y][x] = 0;
        }
      }
    }
    lines.forEach(function (line, idx) {
      const offset = Math.floor((innerW - line.length) / 2);
      for (let i = 0; i < line.length; i++) {
        const x = x0 + 2 + offset + i;
        const y = y0 + 1 + idx;
        if (x >= 0 && y >= 0 && x < VIEW_W && y < VIEW_H) {
          buf[y][x] = line[i];
          if (ink) ink[y][x] = 0;
        }
      }
    });
  }

  function hudTitle() {
    const left = " JOGASC  PLATAFORMA ASCII";
    const right = "RECORDE " + pad(best, 6);
    const gap = VIEW_W - left.length - right.length;
    if (gap < 1) return left;
    return left + " ".repeat(gap) + right;
  }

  function hudPlay() {
    const left = " JOGASC  PONTOS " + pad(score, 6) + "  MOEDAS " + pad(coins, 2) + "  VIDAS " + lives + "  TEMPO " + pad(elapsed, 4);
    let right = (practice ? "TREINO " : "") + "FASE 1-" + phase;
    if (mode === "pause" && pauseReason === "key") right = "PAUSA";
    const gap = VIEW_W - left.length - right.length;
    if (gap < 1) return left.slice(0, VIEW_W);
    return left + " ".repeat(gap) + right;
  }

  function footer() {
    const som = muted ? "OFF" : "ON";
    const word = mode === "title" ? WORD : wordProgress();
    return " [" + word + "]   SETAS MOVEM   ESPACO PULA   C COPIA   ESC PAUSA   M SOM:" + som;
  }

  function endLines(title) {
    const lines = [
      title,
      "PONTOS " + pad(score, 6),
      "MOEDAS " + pad(coins, 2),
      "LETRAS [" + wordProgress() + "]",
      "RECORDE " + pad(best, 6),
    ];
    if (mode === "win") lines.push(result);
    if (newRecord) lines.push("NOVO RECORDE DE PONTOS");
    lines.push("ENTER OU JOGAR PARA RECOMECAR");
    return lines;
  }

  function clearLines() {
    return [
      "FASE 1-" + phase + " CONCLUIDA",
      result,
      "LETRAS [" + wordProgress() + "]",
      "A SEGUIR: " + STAGES[phase].toUpperCase(),
    ];
  }

  function buildFrame() {
    if (mode === "title") return paint(buildTitleBuffer(), null, hudTitle(), footer());
    if (puzzle) return phase === 1 ? puzzleFrame() : challengeFrame();
    const view = buildWorldBuffer();
    if (mode === "clear" || (mode === "pause" && resumeMode === "clear")) {
      overlay(view.buf, view.ink, clearLines());
    }
    if (mode === "win") overlay(view.buf, view.ink, endLines("VITORIA"));
    if (mode === "over") overlay(view.buf, view.ink, endLines("FIM DE JOGO"));
    const useInk = phase >= 2 ? view.ink : null;
    return paint(view.buf, useInk, hudPlay(), footer());
  }

  function render(force) {
    if (mode === "pause" && !force) return;
    const frame = buildFrame();
    const colored = phase >= 2 && mode !== "title";
    const next = colored ? frame.html : frame.text;
    if (force || next !== lastHtml) {
      if (colored) telaEl.innerHTML = frame.html;
      else telaEl.textContent = frame.text;
      lastHtml = next;
      lastFrame = frame.text;
    }
  }

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  function syncUI() {
    const paused = mode === "pause";
    btnPausa.textContent = paused ? "Continuar" : "Pausar";
    btnPausa.disabled = mode === "title" || mode === "win" || mode === "over" || mode === "clear";
    touchPause.disabled = btnPausa.disabled;
    touchPause.textContent = paused ? "Voltar" : "Pausa";
    const label = { title: "Jogar", win: "Jogar", over: "Jogar", pause: "Voltar", clear: "Seguir" };
    actionButton.textContent = label[mode] || "Pular";
    const solving = mode === "puzzle";
    const padEl = document.querySelector(".gamepad");
    padEl.classList.toggle("solving", solving && !puzzle.stuck);
    padEl.classList.toggle("byte", solving && phase === 1);
    if (solving && phase > 1) actionButton.textContent = ACTIONS[phase];
    if (solving && puzzle.stuck) actionButton.textContent = "Tentar";
    btnReiniciar.textContent = solving ? "Reiniciar painel" : "Reiniciar";
    if (mode !== "play") resetInput();
    if (paused && pauseReason === "select") {
      setStatus("Tela parada para você selecionar o texto. Ctrl+C copia. Esc ou Continuar volta ao jogo.");
    } else if (paused) {
      setStatus("Jogo pausado. Esc ou Continuar volta. Copiar tela funciona agora.");
    }
  }

  function freezeForSelect() {
    if (mode !== "play" && mode !== "dead" && mode !== "puzzle") return;
    resumeMode = mode;
    mode = "pause";
    pauseReason = "select";
    syncUI();
  }

  function pauseGame() {
    resumeMode = mode;
    mode = "pause";
    pauseReason = "key";
    render(true);
    syncUI();
  }

  function togglePause() {
    if (mode === "play" || mode === "dead" || mode === "puzzle") {
      sfx.pause();
      pauseGame();
      return;
    }
    if (mode === "pause") {
      mode = resumeMode;
      sfx.pause();
      setStatus("");
      syncUI();
    }
  }

  async function copyScreen() {
    const text = lastFrame || telaEl.textContent || "";
    const lines = text ? text.split("\n").length : 0;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        setStatus("Tela copiada (" + lines + " linhas). Pode colar em um editor de texto.");
        return;
      }
    } catch (err) {
      /* tenta o caminho antigo */
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    area.remove();
    if (ok) {
      setStatus("Tela copiada (" + lines + " linhas). Pode colar em um editor de texto.");
      return;
    }
    selectAllScreen();
    setStatus("Não consegui copiar sozinho. A tela está selecionada: pressione Ctrl+C.");
  }

  function selectAllScreen() {
    freezeForSelect();
    const range = document.createRange();
    range.selectNodeContents(telaEl);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    if (mode !== "play" && mode !== "dead") {
      setStatus("Tela selecionada. Ctrl+C copia o texto.");
    }
  }

  function startPhase(n, keep) {
    plusHold = null;
    try { ac(); } catch (err) { /* segue sem som */ }
    puzzle = null;
    phase = n;
    telaEl.classList.toggle("library", phase === 3);
    telaEl.classList.toggle("vitral", phase === 4);
    buildWorld();
    if (!keep) {
      practice = n !== 1;
      score = 0;
      coins = 0;
      lives = 3;
      newRecord = false;
    }
    elapsed = 0;
    lostLife = false;
    animTime = 0;
    camX = 0;
    shakeT = 0;
    shakeX = 0;
    coyote = 0;
    jumpQueued = 0;
    jumpCut = false;
    clearT = 0;
    checkpoint = { x: 3, y: 15, mark: -1 };
    player = {
      x: 3,
      y: 15,
      w: 2,
      h: 3,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1,
      inv: 1.4,
    };
    mode = "play";
    resumeMode = "play";
    const hint = phase === 3 ? " — J, G e S transformam pontos em pontes."
      : phase === 4 ? " — Pise três vezes no guardião para abrir a porta."
      : "";
    setStatus("Fase 1-" + phase + " · " + STAGES[phase - 1] + hint);
    syncUI();
    render(true);
  }

  function startGame() {
    startPhase(1, false);
  }

  function queueJump() {
    if (mode === "play") jumpQueued = JUMP_BUFFER;
  }

  function holding(action) {
    for (const value of pointers.values()) if (value === action) return true;
    return false;
  }

  function resetInput() {
    keys.clear();
    pointers.clear();
    jumpQueued = 0;
    jumpCut = false;
  }

  function primaryAction() {
    if (mode === "puzzle") {
      if (phase === 2) return chooseFlower();
      if (phase === 3) return chooseLetter();
      if (phase === 4) return turnMirror();
      if (puzzle.stuck) startPuzzle();
      return;
    }
    if (mode === "clear") startPhase(phase + 1, true);
    else if (mode === "title" || mode === "win" || mode === "over") startGame();
    else if (mode === "pause") togglePause();
    else queueJump();
  }

  touchPause.addEventListener("click", function () {
    touchPause.blur();
    togglePause();
  });
  document.querySelectorAll("[data-action]").forEach(function (button) {
    const action = button.dataset.action;
    button.addEventListener("pointerdown", function (event) {
      if (event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      if (mode === "puzzle" && action !== "jump") {
        movePuzzle(action);
        return;
      }
      pointers.set(event.pointerId, action);
      if (action === "jump") primaryAction();
    });
    function release(event) {
      if (pointers.delete(event.pointerId) && action === "jump" && !holding("jump")) jumpCut = true;
    }
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
    button.addEventListener("contextmenu", event => event.preventDefault());
  });

  function isPlusKey(e) {
    return e.key === "+" || e.code === "NumpadAdd";
  }

  function onKeyDown(e) {
    if (e.code === "Space") e.preventDefault();
    if (mode !== "pause" && (e.code === "ArrowUp" || e.code === "ArrowDown" || e.code === "ArrowLeft" || e.code === "ArrowRight")) {
      e.preventDefault();
    }
    if (e.repeat) return;
    if (isPlusKey(e) && !e.ctrlKey && !e.metaKey && !plusHold) {
      if (puzzle || (phase === 1 && !stageTimes(1, false).record.best)) {
        setStatus(puzzle ? "Conclua o desafio deste terminal para avançar." : "Forme 256 no terminal do Vale Verde para liberar o treino.");
        return;
      }
      plusHold = { code: e.code, start: performance.now(), target: phase < STAGES.length ? phase + 1 : 2 };
    }

    if ((e.ctrlKey || e.metaKey) && e.code === "KeyC") {
      const selected = String(window.getSelection() || "");
      if (!selected) {
        e.preventDefault();
        copyScreen();
      }
      return;
    }

    if (e.code === "KeyC") {
      copyScreen();
      return;
    }
    if (e.code === "KeyM") {
      muted = !muted;
      render(mode === "pause");
      setStatus(muted ? "Som desligado." : "Som ligado.");
      return;
    }
    if (e.code === "Escape") {
      if (mode === "title") return;
      togglePause();
      return;
    }
    if (mode === "puzzle" && !e.ctrlKey && !e.metaKey) {
      if (directionKeys[e.code]) return movePuzzle(directionKeys[e.code]);
      if (e.code === "KeyR") return startPuzzle();
    }
    if (e.code === "Enter" || e.code === "Space") {
      if (e.code === "Enter" && (mode === "play" || e.target?.tagName === "BUTTON")) return;
      if (mode !== "pause" || e.code === "Enter") primaryAction();
      return;
    }
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "KeyZ") {
      queueJump();
    }
    if (mode === "play") keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (plusHold && e.code === plusHold.code) {
      cancelPlus();
    }
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW" || e.code === "KeyZ") {
      jumpCut = true;
    }
  }

  telaEl.addEventListener("selectstart", function () {
    freezeForSelect();
  });

  btnCopiar.addEventListener("click", function () {
    btnCopiar.blur();
    copyScreen();
  });
  btnSelecionar.addEventListener("click", function () {
    btnSelecionar.blur();
    selectAllScreen();
  });
  btnPausa.addEventListener("click", function () {
    btnPausa.blur();
    if (mode === "title") return;
    if (mode === "win" || mode === "over" || mode === "clear") return;
    togglePause();
  });
  btnReiniciar.addEventListener("click", function () {
    btnReiniciar.blur();
    if (mode === "puzzle") startPuzzle();
    else startGame();
  });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  function loseFocus() {
    resetInput();
    lastT = 0;
    cancelPlus();
    if (mode === "play" || mode === "dead" || mode === "puzzle" || mode === "clear") {
      pauseGame();
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) loseFocus();
  });

  function cancelPlus() {
    if (plusHold && statusEl.textContent.startsWith("Fase " + plusHold.target + " em ")) setStatus("");
    plusHold = null;
  }

  function watchPlus() {
    if (!plusHold) return;
    const held = performance.now() - plusHold.start;
    if (held >= 5000) {
      startPhase(plusHold.target, false);
      return;
    }
    const msg = "Fase " + plusHold.target + " em " + Math.ceil((5000 - held) / 1000) + "s";
    if (statusEl.textContent !== msg) setStatus(msg);
  }

  let lastT = 0;
  function loop(t) {
    const dt = lastT ? (t - lastT) / 1000 : 0;
    lastT = t;
    watchPlus();
    if (mode === "play" || mode === "dead" || mode === "puzzle") elapsed += dt;
    update(Math.min(0.033, dt));
    render(false);
    requestAnimationFrame(loop);
  }

  window.addEventListener("blur", loseFocus);

  showRecords();
  syncUI();
  render(true);
  requestAnimationFrame(loop);
})();
