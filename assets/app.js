/* ============================================================
   IT8RIGHT 95 — desktop shell
   boot, window manager, start menu, terminal, webgl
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
    ["dos", "contacts", "gl"].forEach((id) => { try { openWin(id); } catch (e) {} });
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

  /* ---------------- webgl: point-cloud galaxy ---------------- */
  function glRun() {
    const cv = $("#gl"); if (cv.dataset.init) return; cv.dataset.init = "1";
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false });
    if (!gl) { $("#glWrap").innerHTML = '<span class="mono" style="color:#fff">webgl unavailable</span>'; return; }

    /* --- build the galaxy once, on the CPU, then never touch it again --- */
    const N = 26000;                       // stars (one draw call)
    const R0 = 0.46, R1 = 1.9;             // inner void, outer edge
    const ARMS = 2, TWIST = 2.1;
    const pos = new Float32Array(N * 3);
    const br  = new Float32Array(N);
    let seed = 19950101 >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.5;
    for (let i = 0; i < N; i++) {
      const r = R0 + (R1 - R0) * Math.pow(rnd(), 1.25);          // denser toward the inner void
      const t = (r - R0) / (R1 - R0);
      const arm = Math.floor(rnd() * ARMS) * (Math.PI * 2 / ARMS);
      const ang = arm + r * TWIST + gauss() * 0.55 + (rnd() - 0.5) * 1.4;
      pos[i * 3]     = Math.cos(ang) * r;
      pos[i * 3 + 1] = gauss() * (0.05 + 0.05 * (1 - t));        // a thin disc
      pos[i * 3 + 2] = Math.sin(ang) * r;
      br[i] = (0.05 + 0.11 * rnd()) * (1 - 0.68 * t * t);        // dimmer, sparser outward
    }

    const vs =
      "attribute vec3 aPos;" +
      "attribute float aBright;" +
      "uniform mat4 uMVP;uniform float uSize;uniform float uInner;uniform float uOuter;" +
      "varying float vI;" +
      "void main(){" +
      "  gl_Position=uMVP*vec4(aPos,1.0);" +
      "  float r=length(aPos.xz);" +
      "  float fall=1.0-0.55*clamp((r-uInner)/(uOuter-uInner),0.0,1.0);" +
      "  vI=aBright*fall;" +
      "  gl_PointSize=uSize*(1.5/(0.9+r*0.5));" +
      "}";
    const fs =
      "precision mediump float;varying float vI;" +
      "void main(){" +
      "  vec2 d=gl_PointCoord-vec2(0.5);" +
      "  float a=smoothstep(0.5,0.1,length(d));" +
      "  gl_FragColor=vec4(1.0,1.0,1.0,a*vI);" +
      "}";
    function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, br, gl.STATIC_DRAW);
    const aBright = gl.getAttribLocation(prog, "aBright");
    gl.enableVertexAttribArray(aBright);
    gl.vertexAttribPointer(aBright, 1, gl.FLOAT, false, 0, 0);

    const mvp = gl.getUniformLocation(prog, "uMVP");
    gl.uniform1f(gl.getUniformLocation(prog, "uInner"), R0);
    gl.uniform1f(gl.getUniformLocation(prog, "uOuter"), R1);
    gl.uniform1f(gl.getUniformLocation(prog, "uSize"), 1.5 * (cv.height / 180));

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);     // additive glow
    gl.clearColor(0, 0, 0, 1);

    function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
    function persp(f, a) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0]); }
    function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
    function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
    function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }

    let pitch = 0.61, yaw = 0.35, drag = false, px = 0, py = 0;   // ~35° above the disc plane
    const SPIN = 0.22;                       // rad/s
    const wrap = $("#glWrap");
    wrap.addEventListener("pointerdown", (e) => { drag = true; px = e.clientX; py = e.clientY; wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener("pointermove", (e) => {
      if (!drag) return;
      yaw += (e.clientX - px) * 0.01;
      pitch = Math.max(-1.35, Math.min(1.35, pitch + (e.clientY - py) * 0.01));
      px = e.clientX; py = e.clientY;
    });
    const end = (e) => { drag = false; try { wrap.releasePointerCapture(e.pointerId); } catch (_) {} };
    wrap.addEventListener("pointerup", end); wrap.addEventListener("pointercancel", end);

    gl.viewport(0, 0, cv.width, cv.height);
    let last = performance.now(), frames = 0, fAcc = 0, ang = 0;
    (function loop(now) {
      const dt = (now - last) / 1000;
      const w = wins.gl;
      if (w && w.open && !w.min) {
        ang += SPIN * dt;
        const proj = persp(Math.PI / 3, cv.width / cv.height);
        const model = mul(trans(0, 0, -2.8), mul(rotX(pitch), rotY(yaw + ang)));
        gl.uniformMatrix4fv(mvp, false, mul(proj, model));
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, N);
        frames++; fAcc += now - last;
        if (fAcc > 500) { $("#fps").textContent = Math.round(frames * 1000 / fAcc) + " fps"; frames = 0; fAcc = 0; }
      }
      last = now;
      requestAnimationFrame(loop);
    })(performance.now());
  }

  /* ---------------- go ---------------- */
  runBoot();
})();
