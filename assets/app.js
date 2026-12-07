/* ============================================================
   IT8RIGHT 95 — desktop shell
   boot, window manager, start menu, terminal, snake, webgl
   ============================================================ */
(function () {
  "use strict";
  const $  = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  /* ---------------- boot ---------------- */
  const bootLines = [
    "IT8RIGHT BIOS (C) 1995 it8right corp.",
    "Memory Test : 131072K OK",
    "",
    "Detecting drives ...",
    "  Primary Master   : IT8RIGHT-HDD",
    "  Primary Slave    : NONE",
    "",
    "Starting IT8RIGHT 95 ..."
  ];
  const bootEl = $("#boot"), bootText = $("#bootText");
  const splash = $("#splash"), desktop = $("#desktop");
  let booted = false;

  function runBoot() {
    let i = 0;
    (function line() {
      if (i >= bootLines.length) { toSplash(); return; }
      bootText.textContent += bootLines[i] + "\n";
      i++;
      bootEl.scrollTop = bootEl.scrollHeight;
      setTimeout(line, 130);
    })();
  }
  function toSplash() {
    bootEl.classList.add("hidden");
    splash.classList.remove("hidden");
    setTimeout(showDesktop, 2600);
  }
  function showDesktop() {
    if (booted) return;
    booted = true;
    splash.classList.add("hidden");
    desktop.classList.remove("hidden");
    ["dos", "gl", "snake"].forEach(openWin);
    requestAnimationFrame(() => setTimeout(clampAll, 30));
  }
  bootEl.addEventListener("click", () => toSplash());
  splash.addEventListener("click", showDesktop);

  /* ---------------- clock ---------------- */
  function tick() {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, "0");
    const m = String(d.getMinutes()).padStart(2, "0");
    $("#clock").textContent = h + ":" + m;
  }
  tick(); setInterval(tick, 10000);

  /* ---------------- window manager ---------------- */
  const wins = {};
  let z = 10;

  $$(".window").forEach((el) => {
    const id = el.dataset.win;
    wins[id] = { el, open: false, min: false, max: false, task: null, title: el.dataset.title, icon: el.dataset.icon };
    el.classList.add("hidden"); // everything starts closed; openWin() reveals
    $$(".tbtn", el).forEach((b) =>
      b.addEventListener("pointerdown", (e) => e.stopPropagation())
    );
    $$(".tbtn", el).forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const a = b.dataset.act;
        if (a === "close") closeWin(id);
        else if (a === "min") minWin(id);
        else if (a === "max") maxWin(id);
      })
    );
    el.addEventListener("pointerdown", () => focusWin(id));
    dragify(el, id);
  });

  function focusWin(id) {
    const w = wins[id]; if (!w || !w.open) return;
    w.el.style.zIndex = ++z;
    for (const k in wins) wins[k].el.classList.toggle("off", k !== id);
    for (const k in wins) if (wins[k].task) wins[k].task.classList.toggle("on", k === id && !wins[k].min);
  }
  function openWin(id) {
    const w = wins[id]; if (!w) return;
    if (w.min) { w.min = false; w.el.classList.remove("hidden"); }
    if (!w.open) { w.open = true; w.el.style.display = ""; }
    w.el.classList.remove("hidden");
    focusWin(id);
    if (!w.task) addTask(w, id);
    syncTasks();
    if (id === "dos") typeTerminal();
    if (id === "snake") snakeRun();
    if (id === "gl") glRun();
  }
  function closeWin(id) {
    const w = wins[id]; if (!w) return;
    w.open = false; w.min = false; w.el.classList.add("hidden"); w.el.classList.remove("max");
    if (w.task) { w.task.remove(); w.task = null; }
    syncTasks();
  }
  function minWin(id) {
    const w = wins[id]; if (!w) return;
    w.min = true; w.el.classList.add("hidden");
    syncTasks();
  }
  function maxWin(id) {
    const w = wins[id]; if (!w) return;
    w.max = !w.max; w.el.classList.toggle("max", w.max);
  }
  function addTask(w, id) {
    const b = document.createElement("button");
    b.className = "btn task";
    b.innerHTML = '<svg class="tico"><use href="#' + w.icon + '"/></svg><span>' + w.title + "</span>";
    b.addEventListener("click", () => {
      if (!w.min && b.classList.contains("on")) minWin(id);
      else openWin(id);
    });
    w.task = b;
    $("#tasks").appendChild(b);
  }
  function syncTasks() {
    for (const k in wins) {
      const w = wins[k];
      if (w.task) w.task.classList.toggle("on", w.open && !w.min && isTop(k));
    }
  }
  function isTop(id) {
    let top = null, mz = -1;
    for (const k in wins) { const a = wins[k]; if (a.open && !a.min) { const v = +a.el.style.zIndex || 0; if (v > mz) { mz = v; top = k; } } }
    return top === id;
  }

  function dragify(el, id) {
    const bar = $(".titlebar", el);
    let sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;
    bar.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".tbtn")) return;
      const w = wins[id];
      if (w && w.max) return;
      dragging = true;
      sx = e.clientX; sy = e.clientY;
      const r = el.getBoundingClientRect();
      ox = r.left; oy = r.top;
      el.style.left = ox + "px"; el.style.top = oy + "px";
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      let nx = ox + e.clientX - sx, ny = oy + e.clientY - sy;
      ny = Math.max(0, Math.min(ny, innerHeight - 30 - 22));
      nx = Math.max(-el.offsetWidth + 60, Math.min(nx, innerWidth - 60));
      el.style.left = nx + "px"; el.style.top = ny + "px";
    });
    function up(e) { dragging = false; try { bar.releasePointerCapture(e.pointerId); } catch (_) {} }
    bar.addEventListener("pointerup", up);
    bar.addEventListener("pointercancel", up);
  }
  function clampAll() {
    $$(".window").forEach((el) => {
      if (el.classList.contains("hidden") || el.classList.contains("max")) return;
      const r = el.getBoundingClientRect();
      if (r.right > innerWidth) el.style.left = Math.max(0, innerWidth - r.width) + "px";
      if (r.bottom > innerHeight - 30) el.style.top = Math.max(0, innerHeight - 30 - r.height) + "px";
    });
  }
  addEventListener("resize", clampAll);

  /* ---------------- desktop icons + start menu ---------------- */
  $$("#icons .icon").forEach((ic) => {
    ic.addEventListener("click", () => {
      $$("#icons .icon").forEach((x) => x.classList.remove("sel"));
      ic.classList.add("sel");
      if (ic.dataset.open) openWin(ic.dataset.open);
    });
  });

  const menu = $("#startmenu");
  $("#start").addEventListener("click", (e) => { e.stopPropagation(); menu.classList.toggle("hidden"); $("#start").classList.toggle("on", !menu.classList.contains("hidden")); });
  $$("#startmenu li").forEach((li) => li.addEventListener("click", () => {
    menu.classList.add("hidden"); $("#start").classList.remove("on");
    if (li.dataset.open) openWin(li.dataset.open);
    if (li.dataset.act === "shutdown") shutdown();
  }));
  document.addEventListener("pointerdown", (e) => {
    if (!menu.classList.contains("hidden") && !e.target.closest("#startmenu") && !e.target.closest("#start")) {
      menu.classList.add("hidden"); $("#start").classList.remove("on");
    }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") { menu.classList.add("hidden"); } });

  function shutdown() {
    desktop.classList.add("hidden");
    $("#shut").classList.remove("hidden");
  }
  $("#reboot").addEventListener("click", () => location.reload());

  /* ---------------- terminal ---------------- */
  const termScript = [
    "IT8RIGHT 95 [Version 1.0.1995]",
    "(C) 1995 it8right corp. All rights reserved.",
    "",
    "C:\\IT8RIGHT>whoami",
    "it8right",
    "C:\\IT8RIGHT>skills --short",
    "html  css  python  javascript  webgl",
    "C:\\IT8RIGHT>contact",
    "telegram : @it8right",
    "e-mail   : nextupdeveloper@proton.me",
    "C:\\IT8RIGHT>"
  ];
  let termDone = false;
  function typeTerminal() {
    if (termDone) return; termDone = true;
    const el = $("#term");
    el.textContent = "";
    let li = 0;
    (function line() {
      if (li >= termScript.length) { el.insertAdjacentHTML("beforeend", '<span class="caret"></span>'); return; }
      const text = termScript[li];
      let ci = 0;
      (function ch() {
        if (ci >= text.length) { el.textContent += "\n"; li++; setTimeout(line, 90); return; }
        el.textContent += text[ci++];
        el.scrollTop = el.scrollHeight;
        setTimeout(ch, 13);
      })();
    })();
  }

  /* ---------------- snake: 5x5, 3 cells, never grows ---------------- */
  const N = 5, CELL = 30;
  const sc = $("#snake"), sctx = sc.getContext("2d");
  let snake, dir, nextDir, food, eaten, manual, lastKey, sTimer = null, sRunning = false;

  function snakeReset() {
    snake = [[1, 2], [2, 2], [3, 2]];   // head first
    dir = [-1, 0]; nextDir = [-1, 0];
    eaten = 0; manual = false; lastKey = 0;
    spawnFood();
    drawSnake();
    $("#eaten").textContent = "0";
  }
  function spawnFood() {
    const free = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++)
      if (!snake.some((s) => s[0] === x && s[1] === y)) free.push([x, y]);
    food = free[Math.floor(Math.random() * free.length)];
  }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function autoDir() {
    // BFS on the BOUNDED grid (walls are walls): find a route to the apple
    // that never crosses a wall, and take its first step.
    const k = (x, y) => x * N + y;
    const blocked = new Set([k(snake[1][0], snake[1][1])]);   // neck: no reverse
    const seen = new Set([k(snake[0][0], snake[0][1])]);
    const q = [[snake[0][0], snake[0][1], -1]];               // x, y, first step index
    for (let qi = 0; qi < q.length; qi++) {
      const x = q[qi][0], y = q[qi][1], first = q[qi][2];
      for (let i = 0; i < 4; i++) {
        const nx = x + DIRS[i][0], ny = y + DIRS[i][1];
        if (nx < 0 || nx >= N || ny < 0 || ny >= N) continue;  // wall: never pass
        if (blocked.has(k(nx, ny)) || seen.has(k(nx, ny))) continue;
        const fd = first < 0 ? i : first;
        if (nx === food[0] && ny === food[1]) return DIRS[fd];  // step along the path
        seen.add(k(nx, ny));
        q.push([nx, ny, fd]);
      }
    }
    return wallCross();   // truly cornered: cross a wall as a last resort
  }
  function wallCross() {
    const hx = snake[0][0], hy = snake[0][1], neck = snake[1];
    let best = null, bd = 1e9;
    for (const d of DIRS) {
      const nx = (hx + d[0] + N) % N, ny = (hy + d[1] + N) % N;
      if (nx === neck[0] && ny === neck[1]) continue;          // no reverse
      const dx = Math.min(Math.abs(nx - food[0]), N - Math.abs(nx - food[0]));
      const dy = Math.min(Math.abs(ny - food[1]), N - Math.abs(ny - food[1]));
      if (dx + dy < bd) { bd = dx + dy; best = d; }
    }
    return best || dir;
  }
  function snakeStep() {
    if (manual && performance.now() - lastKey > 4000) manual = false;
    $("#auto").textContent = manual ? "MANUAL" : "AUTO";
    if (manual) { dir = nextDir; } else { dir = autoDir(); nextDir = dir; }
    const [hx, hy] = snake[0];
    const nx = (hx + dir[0] + N) % N, ny = (hy + dir[1] + N) % N;
    const grown = (nx === food[0] && ny === food[1]);
    // length is LOCKED at 3 — eating never grows it
    snake = [[nx, ny], snake[0], snake[1]];
    if (grown) { eaten++; $("#eaten").textContent = eaten; spawnFood(); }
    drawSnake();
  }
  function drawSnake() {
    sctx.fillStyle = "#000"; sctx.fillRect(0, 0, N * CELL, N * CELL);
    sctx.strokeStyle = "#303030"; sctx.lineWidth = 1;
    for (let i = 1; i < N; i++) {
      sctx.beginPath(); sctx.moveTo(i * CELL + .5, 0); sctx.lineTo(i * CELL + .5, N * CELL); sctx.stroke();
      sctx.beginPath(); sctx.moveTo(0, i * CELL + .5); sctx.lineTo(N * CELL, i * CELL + .5); sctx.stroke();
    }
    if (food) { sctx.fillStyle = "#808080"; sctx.fillRect(food[0] * CELL + 9, food[1] * CELL + 9, 12, 12); sctx.fillStyle = "#fff"; sctx.fillRect(food[0] * CELL + 9, food[1] * CELL + 9, 6, 6); }
    snake.forEach((s, i) => {
      const head = i === 0;
      sctx.fillStyle = head ? "#ffffff" : "#c0c0c0";
      sctx.fillRect(s[0] * CELL + 2, s[1] * CELL + 2, CELL - 4, CELL - 4);
      sctx.fillStyle = head ? "#000" : "#808080";
      sctx.fillRect(s[0] * CELL + 4, s[1] * CELL + 4, CELL - 8, CELL - 8);
      sctx.fillStyle = head ? "#fff" : "#c0c0c0";
      sctx.fillRect(s[0] * CELL + 6, s[1] * CELL + 6, CELL - 12, CELL - 12);
    });
  }
  function snakeRun() {
    if (sRunning) return;
    sRunning = true;
    if (!snake) snakeReset();
    sTimer = setInterval(() => { const w = wins.snake; if (w && w.open && !w.min) snakeStep(); }, 200);
  }
  addEventListener("keydown", (e) => {
    const w = wins.snake; if (!w || !w.open || w.min) return;
    const k = e.key.toLowerCase();
    const map = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (map[k]) {
      const d = map[k];
      if (!(d[0] === -dir[0] && d[1] === -dir[1])) { nextDir = d; manual = true; lastKey = performance.now(); }
      e.preventDefault();
    }
  });

  /* ---------------- webgl: wireframe icosahedron ---------------- */
  function glRun() {
    const cv = $("#gl"); if (cv.dataset.init) return; cv.dataset.init = "1";
    const gl = cv.getContext("webgl", { antialias: true, alpha: false });
    if (!gl) { $("#glWrap").innerHTML = '<span class="mono" style="color:#fff">webgl unavailable</span>'; return; }

    const vs = "attribute vec3 p;uniform mat4 mvp;void main(){gl_Position=mvp*vec4(p,1.0);}";
    const fs = "precision mediump float;void main(){gl_FragColor=vec4(1.0);}";
    function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);

    const t = (1 + Math.sqrt(5)) / 2;
    let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    const norm = Math.hypot(1, t); V = V.map((v) => v.map((c) => c / norm));
    const idx = [];
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
      const dx = V[i][0] - V[j][0], dy = V[i][1] - V[j][1], dz = V[i][2] - V[j][2];
      if (Math.abs(Math.hypot(dx, dy, dz) - 1.05) < 0.06) idx.push(i, j);  // ~unit edges
    }
    const pos = new Float32Array(idx.map((i) => V[i]).flat());
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p"), mvp = gl.getUniformLocation(prog, "mvp");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 1);

    function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
    function persp(f, a) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0]); }
    function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
    function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
    function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }

    let rx = -0.45, ry = 0.62, drag = false, px = 0, py = 0, spin = 0.009;
    const wrap = $("#glWrap");
    wrap.addEventListener("pointerdown", (e) => { drag = true; px = e.clientX; py = e.clientY; wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener("pointermove", (e) => { if (!drag) return; ry += (e.clientX - px) * 0.01; rx += (e.clientY - py) * 0.01; px = e.clientX; py = e.clientY; });
    const end = (e) => { drag = false; try { wrap.releasePointerCapture(e.pointerId); } catch (_) {} };
    wrap.addEventListener("pointerup", end); wrap.addEventListener("pointercancel", end);

    gl.viewport(0, 0, cv.width, cv.height);
    let last = performance.now(), frames = 0, fAcc = 0;
    (function loop(now) {
      const w = wins.gl; if (w && w.open && !w.min) {
        if (!drag) { ry += spin; rx += spin * 0.35; }
        const proj = persp(Math.PI / 3, cv.width / cv.height);
        const model = mul(trans(0, 0, -2.8), mul(rotX(rx), rotY(ry)));
        gl.uniformMatrix4fv(mvp, false, mul(proj, model));
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.LINES, 0, idx.length);
        frames++; fAcc += now - last; last = now;
        if (fAcc > 500) { $("#fps").textContent = Math.round(frames * 1000 / fAcc) + " fps"; frames = 0; fAcc = 0; }
      }
      requestAnimationFrame(loop);
    })(performance.now());
  }

  /* ---------------- go ---------------- */
  runBoot();
})();
