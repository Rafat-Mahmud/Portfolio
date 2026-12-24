/* ==========================================================================
   Rafat Mahmud — Interactive Chemical Engineer Portfolio Engine
   Real physics simulations + interactive data explorer + live customizer
   ========================================================================== */

(() => {
  const STORAGE_KEY = "rafat_cheme_profile_v1";

  const DEFAULT_PROFILE = {
    name: "Rafat Mahmud",
    eyebrow: "Chemical Engineering · Process Design",
    tagline:
      "Turning transport phenomena, reaction kinetics, and thermodynamics into cleaner, sharper, scalable industrial systems.",
    location: "Dhaka, Bangladesh",
    focus: "Simulation · Catalysis · Process Optimization",
    bio: "Always excited to talk process design, clean energy systems, reaction engineering, and data-driven plant optimization. Reach out directly on LinkedIn or send a quick note below.",
    email: "hello@rafatmahmud.example",
    hideTemplate: false,
  };

  let profile = loadProfile();

  // ---- Audio (opt-in subtle synth cues) ----
  let soundOn = false;
  let audioCtx = null;
  function chime(freq = 640, dur = 0.06, type = "sine", gainVal = 0.04) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  // ---- Theme tokens helper for canvases ----
  function getPalette() {
    const cs = getComputedStyle(document.documentElement);
    const v = (k) => cs.getPropertyValue(k).trim();
    return {
      bg: v("--canvas-bg") || "#fcfcfa",
      surface: v("--surface") || "#fff",
      ink: v("--ink") || "#121518",
      muted: v("--ink-muted") || "#525962",
      faint: v("--ink-faint") || "#7c848e",
      border: v("--border") || "rgba(18,21,24,0.12)",
      teal: v("--teal") || "#0f766e",
      copper: v("--copper") || "#c2410c",
      cyan: v("--cyan") || "#0369a1",
      emerald: v("--emerald") || "#15803d",
      danger: v("--danger") || "#b91c1c",
    };
  }

  function prepCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(100, Math.round(rect.width));
    const h = Math.max(100, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2400);
  }

  // ---- Profile Persistence & Binding ----
  function loadProfile() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return saved ? { ...DEFAULT_PROFILE, ...saved } : { ...DEFAULT_PROFILE };
    } catch (_) {
      return { ...DEFAULT_PROFILE };
    }
  }
  function saveProfile() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (_) {}
  }
  function applyProfile() {
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (profile[key] !== undefined) el.textContent = profile[key];
    });
    const bar = document.getElementById("template-bar");
    if (bar) bar.hidden = !!profile.hideTemplate;
    document.title = `${profile.name} — Chemical Engineer`;
  }

  // ---- Safety Score Easter Egg ----
  let safetyScore = 100;
  function setSafety(val) {
    safetyScore = Math.max(0, Math.min(100, val));
    const el = document.getElementById("safety-score");
    const chip = document.getElementById("safety-indicator");
    el.textContent = `${safetyScore}%`;
    chip.classList.toggle("warn", safetyScore < 95);
  }

  // =========================================================================
  // 1. LIVE ARRHENIUS REACTION CHAMBER (Hero Sandbox)
  // =========================================================================
  const reactorCanvas = document.getElementById("reactor-canvas");
  const tempSlider = document.getElementById("temp-slider");
  const pressureSlider = document.getElementById("pressure-slider");
  const catalystBtn = document.getElementById("catalyst-btn");
  const runawayBtn = document.getElementById("runaway-btn");
  const quenchBtn = document.getElementById("quench-btn");
  const alertBar = document.getElementById("reactor-alert");
  const statusEl = document.getElementById("reactor-status");

  const reactor = {
    temp: 360,
    pressure: 1.0,
    catalyst: false,
    runaway: false,
    quenchTimer: 0,
    particles: [],
    ripples: [],
    initialA: 0,
    catSites: [],
  };

  function spawnReactants(count, cx, cy) {
    const { width, height } = reactorCanvas.getBoundingClientRect();
    const w = Math.max(260, width);
    const h = Math.max(260, height);
    const pad = ((reactor.pressure - 1) / 2) * (w * 0.24) + 18;
    for (let i = 0; i < count; i++) {
      const type = i % 2 === 0 ? "A" : "B";
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.sqrt(reactor.temp / 300) * (1.2 + Math.random() * 0.9);
      const x = cx !== undefined ? cx + (Math.random() - 0.5) * 28 : pad + Math.random() * (w - pad * 2);
      const y = cy !== undefined ? cy + (Math.random() - 0.5) * 28 : 44 + Math.random() * (h - 70);
      reactor.particles.push({
        type,
        x: Math.max(pad + 6, Math.min(w - pad - 6, x)),
        y: Math.max(40, Math.min(h - 14, y)),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: type === "A" ? 6.5 : 5.5,
      });
      if (type === "A") reactor.initialA++;
    }
    if (reactor.particles.length > 130) {
      reactor.particles.splice(0, reactor.particles.length - 130);
    }
  }

  function resetReactor() {
    reactor.particles = [];
    reactor.ripples = [];
    reactor.initialA = 0;
    reactor.runaway = false;
    reactor.quenchTimer = 0;
    reactor.temp = 360;
    tempSlider.value = 360;
    document.getElementById("temp-readout").textContent = "360 K";
    alertBar.hidden = true;
    statusEl.textContent = "STEADY STATE";
    statusEl.classList.remove("alert");
    spawnReactants(48);
  }

  function buildCatSites(w, h) {
    reactor.catSites = [];
    const cols = 3, rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        reactor.catSites.push({
          x: w * (0.32 + c * 0.18),
          y: h * (0.38 + r * 0.28),
        });
      }
    }
  }

  function triggerQuench() {
    reactor.runaway = false;
    reactor.quenchTimer = 65;
    reactor.temp = 300;
    tempSlider.value = 300;
    document.getElementById("temp-readout").textContent = "300 K";
    alertBar.hidden = true;
    statusEl.textContent = "N₂ PURGE ACTIVE";
    statusEl.classList.remove("alert");
    setSafety(100);
    chime(420, 0.25, "triangle", 0.05);
    toast("Reactor quenched with liquid N₂ purge — safety restored!");
  }

  function stepReactor() {
    const { ctx, w, h } = prepCanvas(reactorCanvas);
    const pal = getPalette();

    if (reactor.catSites.length === 0) buildCatSites(w, h);
    const wallPad = ((reactor.pressure - 1) / 2) * (w * 0.24) + 12;

    if (reactor.runaway) {
      reactor.temp = Math.min(920, reactor.temp + 1.8);
      tempSlider.value = Math.min(850, Math.round(reactor.temp));
      document.getElementById("temp-readout").textContent = `${Math.round(reactor.temp)} K`;
      if (reactor.temp > 700) {
        alertBar.hidden = false;
        statusEl.textContent = "RUNAWAY WARNING";
        statusEl.classList.add("alert");
        setSafety(78);
      }
    } else if (reactor.quenchTimer > 0) {
      reactor.quenchTimer--;
      if (reactor.quenchTimer === 0) statusEl.textContent = "STEADY STATE";
    }

    // Background wash
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Piston compression walls
    ctx.fillStyle = reactor.runaway ? "rgba(185,28,28,0.08)" : "rgba(15,118,110,0.04)";
    ctx.fillRect(0, 0, wallPad, h);
    ctx.fillRect(w - wallPad, 0, wallPad, h);
    ctx.strokeStyle = reactor.runaway ? pal.danger : pal.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wallPad, 0); ctx.lineTo(wallPad, h);
    ctx.moveTo(w - wallPad, 0); ctx.lineTo(w - wallPad, h);
    ctx.stroke();

    // Quench N2 mist effect
    if (reactor.quenchTimer > 0) {
      ctx.fillStyle = `rgba(3, 105, 161, ${(reactor.quenchTimer / 65) * 0.16})`;
      ctx.fillRect(wallPad, 0, w - wallPad * 2, h);
    }

    // Draw catalyst bed sites
    if (reactor.catalyst) {
      ctx.strokeStyle = pal.cyan;
      ctx.lineWidth = 1.6;
      reactor.catSites.forEach((s) => {
        ctx.beginPath();
        ctx.arc(s.x, s.y, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.setLineDash([3, 3]);
        ctx.arc(s.x, s.y, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    // Speed scaling from temperature (sqrt(T))
    const targetSpeed = Math.sqrt(reactor.temp / 300) * 1.9;
    const pts = reactor.particles;

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const curSpd = Math.hypot(p.vx, p.vy) || 1;
      const blend = 0.08;
      const nextSpd = curSpd + (targetSpeed - curSpd) * blend;
      p.vx = (p.vx / curSpd) * nextSpd;
      p.vy = (p.vy / curSpd) * nextSpd;
      p.x += p.vx;
      p.y += p.vy;

      if (p.x - p.r < wallPad) { p.x = wallPad + p.r; p.vx = Math.abs(p.vx); }
      if (p.x + p.r > w - wallPad) { p.x = w - wallPad - p.r; p.vx = -Math.abs(p.vx); }
      if (p.y - p.r < 34) { p.y = 34 + p.r; p.vy = Math.abs(p.vy); }
      if (p.y + p.r > h - 8) { p.y = h - 8 - p.r; p.vy = -Math.abs(p.vy); }
    }

    // Elastic collisions + Arrhenius reactions (A + B -> C)
    const R = 8.314;
    const EaBase = 23500; // J/mol effective demo barrier
    let aCount = 0, cCount = 0;

    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const p1 = pts[i], p2 = pts[j];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = p1.r + p2.r;
        if (dist > 0 && dist < minDist) {
          const nearCat =
            reactor.catalyst &&
            reactor.catSites.some((s) => Math.hypot(s.x - p1.x, s.y - p1.y) < 42);
          const Ea = nearCat ? 11500 : EaBase;
          const prob = Math.exp(-Ea / (R * reactor.temp * 2.2));

          if (
            ((p1.type === "A" && p2.type === "B") || (p1.type === "B" && p2.type === "A")) &&
            Math.random() < prob * 2.8
          ) {
            p1.type = "C";
            p1.r = 8.5;
            p1.x = (p1.x + p2.x) / 2;
            p1.y = (p1.y + p2.y) / 2;
            pts.splice(j, 1);
            j--;
            reactor.ripples.push({
              x: p1.x,
              y: p1.y,
              r: 6,
              alpha: 0.7,
              color: nearCat ? pal.cyan : pal.copper,
            });
            chime(nearCat ? 880 : 660, 0.04, "sine", 0.02);
            continue;
          }

          // Elastic bounce
          const nx = dx / dist, ny = dy / dist;
          const overlap = (minDist - dist) / 2;
          p1.x -= nx * overlap; p1.y -= ny * overlap;
          p2.x += nx * overlap; p2.y += ny * overlap;
          const dvx = p1.vx - p2.vx, dvy = p1.vy - p2.vy;
          const imp = dvx * nx + dvy * ny;
          if (imp > 0) {
            p1.vx -= imp * nx; p1.vy -= imp * ny;
            p2.vx += imp * nx; p2.vy += imp * ny;
          }
        }
      }
    }

    // Exothermic reaction ripples
    for (let i = reactor.ripples.length - 1; i >= 0; i--) {
      const rp = reactor.ripples[i];
      rp.r += 1.6;
      rp.alpha -= 0.032;
      if (rp.alpha <= 0) { reactor.ripples.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = rp.alpha;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw molecules
    for (const p of pts) {
      if (p.type === "A") aCount++;
      if (p.type === "C") cCount++;
      ctx.beginPath();
      if (p.type === "C") {
        // Product C as crisp hexagon
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k - Math.PI / 6;
          const px = p.x + Math.cos(ang) * p.r;
          const py = p.y + Math.sin(ang) * p.r;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = pal.copper;
        ctx.fill();
      } else {
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.type === "A" ? pal.teal : pal.ink;
        ctx.fill();
      }
    }

    // Update live telemetry
    const totalA0 = Math.max(1, cCount + aCount);
    const conv = (cCount / totalA0) * 100;
    const EaDisplay = reactor.catalyst ? 11500 : EaBase;
    const kRate = 18 * Math.exp(-EaDisplay / (R * reactor.temp * 2.2));
    document.getElementById("metric-conversion").textContent = `${conv.toFixed(1)}%`;
    document.getElementById("metric-temp").textContent = `${Math.round(reactor.temp)} K`;
    document.getElementById("metric-rate").textContent = `${kRate.toFixed(2)} s⁻¹`;
    document.getElementById("metric-yield").textContent = `${cCount}`;

    requestAnimationFrame(stepReactor);
  }

  reactorCanvas.addEventListener("click", (e) => {
    const r = reactorCanvas.getBoundingClientRect();
    spawnReactants(8, e.clientX - r.left, e.clientY - r.top);
    reactor.ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, r: 4, alpha: 0.6, color: getPalette().teal });
    chime(520, 0.05, "sine", 0.03);
  });

  tempSlider.addEventListener("input", () => {
    reactor.runaway = false;
    reactor.temp = Number(tempSlider.value);
    document.getElementById("temp-readout").textContent = `${reactor.temp} K`;
    if (reactor.temp < 680) { alertBar.hidden = true; statusEl.textContent = "STEADY STATE"; statusEl.classList.remove("alert"); }
  });
  pressureSlider.addEventListener("input", () => {
    reactor.pressure = Number(pressureSlider.value);
    document.getElementById("pressure-readout").textContent = `${reactor.pressure.toFixed(1)} bar`;
  });
  catalystBtn.addEventListener("click", () => {
    reactor.catalyst = !reactor.catalyst;
    catalystBtn.setAttribute("aria-pressed", String(reactor.catalyst));
    document.getElementById("catalyst-state").textContent = reactor.catalyst ? "ON" : "OFF";
    chime(reactor.catalyst ? 780 : 380, 0.08, "triangle", 0.03);
  });
  runawayBtn.addEventListener("click", () => {
    if (reactor.particles.length < 25) spawnReactants(24);
    reactor.runaway = true;
    reactor.catalyst = true;
    catalystBtn.setAttribute("aria-pressed", "true");
    document.getElementById("catalyst-state").textContent = "ON";
    chime(290, 0.2, "sawtooth", 0.03);
  });
  quenchBtn.addEventListener("click", triggerQuench);
  document.getElementById("inject-burst-btn").addEventListener("click", () => {
    spawnReactants(12);
    chime(560, 0.05, "sine", 0.03);
  });
  document.getElementById("reset-reactor-btn").addEventListener("click", resetReactor);

  // =========================================================================
  // 2. PERIODIC TABLE OF SKILLS + SYNTHESIS FLASK
  // =========================================================================
  const SKILLS = [
    { num: "01", sym: "As", name: "Aspen Plus", domain: "simulation", dLabel: "Process Simulation", mass: "94.0 u", phase: "Daily Driver", unit: "Flowsheet", desc: "End-to-end steady-state & dynamic flowsheet modeling, property method selection, and plant-wide sensitivity runs." },
    { num: "02", sym: "Hy", name: "Aspen HYSYS", domain: "simulation", dLabel: "Process Simulation", mass: "89.5 u", phase: "Industrial", unit: "Oil & Gas", desc: "Refining, gas processing, amine sweetening, and dynamic relief valve sizing under industrial operating envelopes." },
    { num: "03", sym: "Rx", name: "Reactor Design", domain: "simulation", dLabel: "Reaction Eng.", mass: "95.2 u", phase: "Core Strength", unit: "CSTR / PFR", desc: "Sizing packed-bed, fluidized, and CSTR trains from Langmuir-Hinshelwood kinetics and thermal stability criteria." },
    { num: "04", sym: "Th", name: "Thermodynamics", domain: "transport", dLabel: "Core Theory", mass: "96.1 u", phase: "First Principles", unit: "VLE / EOS", desc: "Phase equilibria, non-ideal activity models (NRTL, UNIQUAC), exergy audits, and refrigeration cycle synthesis." },
    { num: "05", sym: "Fd", name: "Fluid Dynamics", domain: "transport", dLabel: "Transport", mass: "91.4 u", phase: "Active", unit: "Pipes / Pumps", desc: "Two-phase pressure drop, NPSH pump hydraulics, packed-bed Ergun curves, and pneumatic conveying checks." },
    { num: "06", sym: "Hx", name: "Heat Transfer", domain: "transport", dLabel: "Transport", mass: "92.8 u", phase: "Pinch Ready", unit: "HEX / Pinch", desc: "Shell-and-tube TEMA sizing, fouling mitigation, and grand-composite pinch networks to slash utility steam." },
    { num: "07", sym: "Mt", name: "Mass Transfer", domain: "transport", dLabel: "Transport", mass: "90.3 u", phase: "Active", unit: "Absorption", desc: "Stagewise and differential contacting across distillation, membrane modules, gas scrubbing, and drying." },
    { num: "08", sym: "Ds", name: "Distillation", domain: "simulation", dLabel: "Separations", mass: "93.6 u", phase: "Specialist", unit: "Columns", desc: "McCabe–Thiele shortcuts, rigorous tray hydraulics, azeotropic entrainers, and dividing-wall column trade-offs." },
    { num: "09", sym: "Py", name: "Python / SciPy", domain: "compute", dLabel: "Computation", mass: "92.0 u", phase: "Daily Driver", unit: "ODE / Optim.", desc: "Custom ODE/DAE reactor solvers, parameter estimation, Monte Carlo techno-economics, and automated reporting." },
    { num: "10", sym: "Cf", name: "CFD / COMSOL", domain: "compute", dLabel: "Computation", mass: "86.7 u", phase: "Research", unit: "Meshed 3D", desc: "Coupled Navier-Stokes, species transport, and conjugate heat transfer to spot dead zones before steel is cut." },
    { num: "11", sym: "Pc", name: "Process Control", domain: "compute", dLabel: "Automation", mass: "88.9 u", phase: "Loop Tuned", unit: "PID / MPC", desc: "Cascade loops, feed-forward disturbance rejection, Laplace stability margins, and multivariable control intuition." },
    { num: "12", sym: "ML", name: "Process ML", domain: "compute", dLabel: "Data Science", mass: "85.4 u", phase: "Rapid Growth", unit: "Soft Sensors", desc: "Hybrid physics-informed surrogate models for catalyst deactivation tracking and predictive plant anomalies." },
    { num: "13", sym: "Hz", name: "HAZOP & Safety", domain: "sustainability", dLabel: "Process Safety", mass: "91.0 u", phase: "Zero Harm", unit: "LOPA / PSV", desc: "Layer-of-protection analysis, runaway relief scenarios, dispersion modeling, and inherently safer design." },
    { num: "14", sym: "Gr", name: "Green H₂ & CCUS", domain: "sustainability", dLabel: "Clean Energy", mass: "89.8 u", phase: "Focus Area", unit: "LCA / Net-Zero", desc: "Electrolyzer balance-of-plant, carbon capture solvent optimization, and cradle-to-gate emissions accounting." },
    { num: "15", sym: "Bi", name: "Bioprocess Eng.", domain: "sustainability", dLabel: "Sustainability", mass: "84.2 u", phase: "Applied", unit: "Fermentation", desc: "Bioreactor oxygen transfer (kLa), downstream chromatography scaling, and biomass valorization pathways." },
    { num: "16", sym: "An", name: "Lab Analytics", domain: "sustainability", dLabel: "Characterization", mass: "88.1 u", phase: "Bench Ready", unit: "GC / FTIR", desc: "Chromatography, spectroscopy, TGA/DSC thermal traces, and rigorous Design-of-Experiments (DoE) validation." },
  ];

  const COMBOS = {
    "As+Gr": { name: "Net-Zero Plant Digital Twin", text: "Simulates green hydrogen and carbon capture loops end-to-end before a single compressor is ordered." },
    "As+Py": { name: "Automated Flowsheet Optimizer", text: "Drives thousands of parametric Aspen cases via script to locate global CAPEX/OPEX minima." },
    "Py+Rx": { name: "Automated Kinetics Solver", text: "Fits reaction rate laws directly to lab concentration curves and flags thermal sensitivity." },
    "Ds+Hx": { name: "Pinch-Integrated Distillation", text: "Pairs overhead condenser vapor with reboiler duty via heat pumps and feed-effluent exchange." },
    "ML+Pc": { name: "Neural MPC Autopilot", text: "Predicts disturbances seconds ahead of thermocouples and keeps reactors glued to setpoint." },
    "Cf+Fd": { name: "Multiphase Reactor CFD", text: "Eliminates maldistribution, hot spots, and cavitation in custom mixers and packed beds." },
    "Hz+Rx": { name: "Runaway Relief Verifier", text: "Pairs exothermic kinetics with DIERS-style venting checks to guarantee inherently safe operation." },
    "Bi+Mt": { name: "Bio-Separation Pipeline", text: "Scales fragile proteins and biofuels smoothly from shake-flask to continuous downstream units." },
    "An+Py": { name: "High-Throughput DoE Pipeline", text: "Turns raw GC/FTIR spectra into response surfaces and statistically validated recipes." },
    "Gr+Th": { name: "Exergy-Zero Decarbonizer", text: "Pinpoints exactly where low-grade heat is being wasted and upgrades it with thermodynamic rigor." },
    "Hy+Hz": { name: "Dynamic Blowdown Architect", text: "Stress-tests refinery emergency depressuring scenarios to keep flare headers inside limits." },
    "Cf+Hx": { name: "Micro-Channel Heat Intensifier", text: "Designs compact additive-manufactured heat exchangers with massive surface-to-volume ratios." },
  };

  let activeSkill = SKILLS[0];
  let flask = [];

  const periodicGrid = document.getElementById("periodic-grid");
  function renderPeriodic(filter = "all") {
    periodicGrid.innerHTML = "";
    SKILLS.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "el-tile";
      btn.dataset.domain = s.domain;
      if (filter !== "all" && s.domain !== filter) btn.classList.add("dimmed");
      if (activeSkill.sym === s.sym) btn.classList.add("selected");
      if (flask.includes(s.sym)) btn.classList.add("in-flask");
      btn.innerHTML = `<span class="mono el-num">${s.num}</span><span class="el-sym">${s.sym}</span><span class="el-name">${s.name}</span>`;
      btn.addEventListener("click", () => {
        activeSkill = s;
        updateInspector();
        renderPeriodic(currentSkillFilter);
        chime(500 + Number(s.num) * 20, 0.05, "sine", 0.025);
      });
      periodicGrid.appendChild(btn);
    });
  }

  function updateInspector() {
    document.getElementById("insp-num").textContent = activeSkill.num;
    document.getElementById("insp-sym").textContent = activeSkill.sym;
    document.getElementById("insp-domain").textContent = activeSkill.dLabel;
    document.getElementById("insp-name").textContent = activeSkill.name;
    document.getElementById("insp-desc").textContent = activeSkill.desc;
    document.getElementById("insp-mass").textContent = activeSkill.mass;
    document.getElementById("insp-phase").textContent = activeSkill.phase;
    document.getElementById("insp-unit").textContent = activeSkill.unit;
  }

  function renderFlask() {
    const slots = document.getElementById("flask-slots");
    const res = document.getElementById("flask-result");
    if (flask.length === 0) {
      slots.innerHTML = `<span class="flask-empty mono">Select two elements to synthesize…</span>`;
      res.hidden = true;
      return;
    }
    slots.innerHTML = flask
      .map((sym) => `<span class="flask-pill mono">${sym}</span>`)
      .join(flask.length === 2 ? `<span class="mono">+</span>` : "");

    if (flask.length === 2) {
      const key = [...flask].sort().join("+");
      const combo = COMBOS[key] || {
        name: `${SKILLS.find((x) => x.sym === flask[0]).name} × ${SKILLS.find((x) => x.sym === flask[1]).name} Workflow`,
        text: "A cross-disciplinary engineering stack uniting first-principles unit operations with fast analytical execution.",
      };
      res.innerHTML = `<strong>⚗ ${combo.name}</strong><span>${combo.text}</span>`;
      res.hidden = false;
      chime(780, 0.14, "triangle", 0.04);
    } else {
      res.hidden = true;
    }
  }

  let currentSkillFilter = "all";
  document.getElementById("skill-filters").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    currentSkillFilter = btn.dataset.domain;
    document.querySelectorAll("#skill-filters .filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderPeriodic(currentSkillFilter);
  });

  document.getElementById("add-to-flask-btn").addEventListener("click", () => {
    if (flask.includes(activeSkill.sym)) return toast(`${activeSkill.sym} is already in the flask.`);
    if (flask.length >= 2) flask = [];
    flask.push(activeSkill.sym);
    renderFlask();
    renderPeriodic(currentSkillFilter);
    chime(640, 0.06, "sine", 0.03);
  });

  document.getElementById("clear-flask-btn").addEventListener("click", () => {
    flask = [];
    renderFlask();
    renderPeriodic(currentSkillFilter);
  });

  // =========================================================================
  // 3. INTERACTIVE PFD CAREER JOURNEY
  // =========================================================================
  const STAGES = {
    feed: {
      tag: "FEED-100 · Sample Template",
      title: "Academic Foundations (Chemical Engineering)",
      period: "Replace with your university & graduation year",
      body: "Strong grounding in transport phenomena, reaction kinetics, thermodynamics, separation processes, and plant design — pairing textbook rigor with hands-on laboratory instrumentation.",
      highlights: [
        "B.Sc. in Chemical Engineering (sample — enter your real degree & GPA)",
        "Core labs: fluid mechanics, heat transfer, distillation, and process control",
        "Capstone plant design project modeled in Aspen Plus",
      ],
    },
    reactor: {
      tag: "R-101 · Sample Template",
      title: "Flagship Process Design & Reaction Projects",
      period: "Replace with your top projects",
      body: "Transformed complex chemistry into scalable industrial concepts — focusing on conversion selectivity, catalyst life, thermal safety margins, and rigorous techno-economic trade-offs.",
      highlights: [
        "Modeled multi-stage reactor train achieving targeted yield & selectivity",
        "Built automated mass & energy balance sheets in Python / Excel",
        "Evaluated pinch heat integration to cut steam utility demand",
      ],
    },
    column: {
      tag: "T-201 · Sample Template",
      title: "Industrial Experience & Operations",
      period: "Replace with your LinkedIn roles & companies",
      body: "Bridged the gap between simulation screens and real plant steel — troubleshooting bottlenecks, reading P&IDs, tightening product specs, and collaborating safely with operators.",
      highlights: [
        "Process Engineering Intern / Engineer role (sample placeholder)",
        "Monitored unit KPIs, heat exchanger fouling, and column flooding margins",
        "Participated in HAZOP walk-downs and SOP documentation updates",
      ],
    },
    exchanger: {
      tag: "E-301 · Sample Template",
      title: "Research, Sustainability & Optimization",
      period: "Replace with your thesis or publications",
      body: "Investigated cleaner chemical pathways — energy efficiency, waste heat recovery, catalysis, carbon capture, or bioprocess intensification — backed by structured DoE data.",
      highlights: [
        "Designed experiments to isolate key kinetic & yield drivers",
        "Analyzed characterization traces (GC, FTIR, TGA/DSC) quantitatively",
        "Communicated findings clearly to cross-functional engineering teams",
      ],
    },
    product: {
      tag: "P-401 · Next Chapter",
      title: "Recognition & What I’m Building Next",
      period: "Open to conversations",
      body: "Driven by high-ownership process challenges where first-principles chemical engineering, modern software tooling, and sustainability meet real-world impact.",
      highlights: [
        "Available for Process Engineering, R&D, Energy & Optimization roles",
        "Honors, competitions & leadership societies (add yours via Edit Profile)",
        "Connect anytime via LinkedIn: rafat-mahmud-938883215",
      ],
    },
  };

  function showStage(key) {
    const s = STAGES[key];
    if (!s) return;
    document.querySelectorAll(".pfd-node").forEach((n) => n.classList.toggle("active", n.dataset.stage === key));
    document.getElementById("stage-tag").textContent = s.tag;
    document.getElementById("stage-title").textContent = s.title;
    document.getElementById("stage-period").textContent = s.period;
    document.getElementById("stage-body").textContent = s.body;
    document.getElementById("stage-highlights").innerHTML = s.highlights.map((h) => `<li>${h}</li>`).join("");
    chime(580, 0.05, "sine", 0.02);
  }

  document.querySelectorAll(".pfd-node").forEach((node) => {
    node.addEventListener("click", () => showStage(node.dataset.stage));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        showStage(node.dataset.stage);
      }
    });
  });

  // =========================================================================
  // 4. INTERACTIVE MINI-LABS (Distillation, PID, Van der Waals)
  // =========================================================================
  let activeLab = "distillation";
  document.querySelectorAll(".lab-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeLab = tab.dataset.lab;
      document.querySelectorAll(".lab-tab").forEach((t) => {
        const isOn = t === tab;
        t.classList.toggle("active", isOn);
        t.setAttribute("aria-selected", String(isOn));
      });
      document.querySelectorAll(".lab-panel").forEach((p) => {
        const show = p.id === `panel-${activeLab}`;
        p.classList.toggle("active", show);
        p.hidden = !show;
      });
      if (activeLab === "distillation") drawMcCabe();
      if (activeLab === "pid") drawPID();
      if (activeLab === "vdw") drawVDW();
      chime(620, 0.05, "sine", 0.025);
    });
  });

  // ---- Lab 1: McCabe–Thiele Distillation ----
  const mccabeCanvas = document.getElementById("mccabe-canvas");
  const columnCanvas = document.getElementById("column-canvas");
  const refluxSlider = document.getElementById("reflux-slider");
  const feedqSlider = document.getElementById("feedq-slider");
  const alphaSlider = document.getElementById("alpha-slider");

  const bubbles = Array.from({ length: 24 }, () => ({
    x: 0.25 + Math.random() * 0.5,
    y: Math.random(),
    spd: 0.004 + Math.random() * 0.006,
    r: 1.8 + Math.random() * 2.5,
  }));
  let lastTrays = 10;
  let lastPinched = false;

  function yEq(x, alpha) { return (alpha * x) / (1 + (alpha - 1) * x); }
  function xEq(y, alpha) { return y / (alpha - y * (alpha - 1)); }

  function computeMcCabe() {
    const zF = 0.45, xD = 0.96, xB = 0.04;
    const R = Number(refluxSlider.value);
    const q = Number(feedqSlider.value);
    const alpha = Number(alphaSlider.value);

    // Solve intersection of q-line with equilibrium curve for R_min
    let xInt = zF;
    if (Math.abs(q - 1) < 1e-4) {
      xInt = zF;
    } else {
      // Binary search on [0.001, 0.999]
      const slope = q / (q - 1);
      const intercept = -zF / (q - 1);
      let lo = 0.001, hi = 0.999;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        const diff = yEq(mid, alpha) - (slope * mid + intercept);
        // For q > 1, q-line rises steeply from (zF, zF); for q < 1, negative/flat slope
        if (q > 1) {
          if (mid < zF) lo = mid;
          else if (diff > 0) lo = mid; else hi = mid;
        } else {
          if (mid > zF) hi = mid;
          else if (diff < 0) lo = mid; else hi = mid;
        }
      }
      xInt = (lo + hi) / 2;
    }
    const yInt = yEq(xInt, alpha);
    const rMin = Math.max(0.05, (xD - yInt) / Math.max(0.001, yInt - xInt));

    // Operating line intersection (rectifying & q-line)
    const rectSlope = R / (R + 1);
    const rectInt = xD / (R + 1);
    let xP, yP;
    if (Math.abs(q - 1) < 1e-4) {
      xP = zF;
      yP = rectSlope * xP + rectInt;
    } else {
      const qSlope = q / (q - 1);
      const qInt = -zF / (q - 1);
      xP = (qInt - rectInt) / (rectSlope - qSlope);
      yP = rectSlope * xP + rectInt;
    }

    // Step off trays from xD down to xB
    const steps = [];
    let x = xD, y = xD;
    let pinched = R <= rMin + 0.02;
    let trays = 0;
    const maxSteps = 42;
    if (!pinched) {
      for (let i = 0; i < maxSteps; i++) {
        const xNew = Math.max(0, Math.min(1, xEq(y, alpha)));
        steps.push({ x1: x, y1: y, x2: xNew, y2: y });
        trays++;
        if (xNew <= xB) break;
        const yNext =
          xNew >= xP
            ? rectSlope * xNew + rectInt
            : xB + ((yP - xB) / Math.max(0.001, xP - xB)) * (xNew - xB);
        if (yNext >= y - 0.0008) { pinched = true; break; }
        steps.push({ x1: xNew, y1: y, x2: xNew, y2: yNext });
        x = xNew; y = yNext;
        if (i === maxSteps - 1) pinched = true;
      }
    }

    return { zF, xD, xB, R, q, alpha, rMin, xP, yP, steps, trays, pinched };
  }

  function drawMcCabe() {
    const { ctx, w, h } = prepCanvas(mccabeCanvas);
    const pal = getPalette();
    const m = computeMcCabe();
    lastTrays = m.pinched ? 40 : m.trays;
    lastPinched = m.pinched;

    const padL = 44, padR = 20, padT = 22, padB = 38;
    const pw = w - padL - padR, ph = h - padT - padB;
    const tx = (x) => padL + x * pw;
    const ty = (y) => padT + (1 - y) * ph;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle axes & border
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, pw, ph);

    // Diagonal y = x
    ctx.strokeStyle = pal.faint;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(tx(0), ty(0)); ctx.lineTo(tx(1), ty(1));
    ctx.stroke();
    ctx.setLineDash([]);

    // Equilibrium curve
    ctx.strokeStyle = pal.teal;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = i / 100;
      const y = yEq(x, m.alpha);
      if (i === 0) ctx.moveTo(tx(x), ty(y)); else ctx.lineTo(tx(x), ty(y));
    }
    ctx.stroke();

    // q-line
    ctx.strokeStyle = pal.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx(m.zF), ty(m.zF));
    ctx.lineTo(tx(m.xP), ty(Math.max(0, Math.min(1, m.yP))));
    ctx.stroke();

    // Rectifying & Stripping lines
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tx(m.xD), ty(m.xD));
    ctx.lineTo(tx(m.xP), ty(m.yP));
    ctx.lineTo(tx(m.xB), ty(m.xB));
    ctx.stroke();

    // Tray staircase
    ctx.strokeStyle = m.pinched ? pal.danger : pal.copper;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    m.steps.forEach((s) => {
      ctx.moveTo(tx(s.x1), ty(s.y1));
      ctx.lineTo(tx(s.x2), ty(s.y2));
    });
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = pal.muted;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("Liquid mole fraction x", padL + pw / 2, h - 10);
    ctx.save();
    ctx.translate(14, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Vapor mole fraction y", 0, 0);
    ctx.restore();
    ctx.fillText("0", padL, h - 22);
    ctx.fillText("1.0", padL + pw, h - 22);
    ctx.textAlign = "right";
    ctx.fillText("1.0", padL - 6, padT + 8);
    ctx.fillText("0.5", padL - 6, padT + ph / 2 + 4);

    // Readouts
    const qDesc = m.q > 1.05 ? "Subcooled" : m.q < 0.95 ? "2-Phase/Vap" : "Sat. Liquid";
    document.getElementById("reflux-readout").textContent = m.R.toFixed(2);
    document.getElementById("feedq-readout").textContent = `${m.q.toFixed(2)} (${qDesc})`;
    document.getElementById("alpha-readout").textContent = m.alpha.toFixed(2);
    document.getElementById("mt-rmin").textContent = m.rMin.toFixed(2);
    document.getElementById("mt-trays").textContent = m.pinched ? "∞ (Pinch)" : `${m.trays}`;
    const rRatio = m.R / m.rMin;
    document.getElementById("mt-rratio").textContent = `${rRatio.toFixed(2)}×`;
    const costIdx = m.pinched ? "∞" : Math.round(m.trays * 8 + m.R * 22);
    document.getElementById("mt-cost").textContent = `${costIdx}`;

    const badge = document.getElementById("distill-badge");
    const goalText = document.getElementById("distill-goal-text");
    if (!m.pinched && m.trays <= 14 && rRatio <= 2.2) {
      badge.classList.add("solved");
      badge.querySelector(".mono").textContent = "OPTIMAL";
      goalText.textContent = `Solved! ${m.trays} trays at ${rRatio.toFixed(2)}×Rmin (Cost ${costIdx}).`;
    } else if (m.pinched) {
      badge.classList.remove("solved");
      badge.querySelector(".mono").textContent = "PINCH";
      goalText.textContent = `R is below Rmin (${m.rMin.toFixed(2)}). Increase reflux!`;
    } else {
      badge.classList.remove("solved");
      badge.querySelector(".mono").textContent = "GOAL";
      goalText.innerHTML = `Reach x<sub>D</sub>=96% with N ≤ 14 trays &amp; R ≤ 2.2×R<sub>min</sub>`;
    }
  }

  function animateColumn() {
    if (activeLab === "distillation") {
      const { ctx, w, h } = prepCanvas(columnCanvas);
      const pal = getPalette();
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const colW = Math.min(82, w * 0.56);
      const colTop = 44;
      const colH = h - 88;
      const x0 = cx - colW / 2;

      // Vapor liquid tint
      ctx.fillStyle = lastPinched ? "rgba(185,28,28,0.08)" : "rgba(15,118,110,0.08)";
      ctx.beginPath();
      ctx.roundRect(x0, colTop, colW, colH, colW / 2);
      ctx.fill();

      // Draw trays
      const displayTrays = Math.min(20, Math.max(4, lastTrays));
      ctx.strokeStyle = pal.faint;
      ctx.lineWidth = 1;
      for (let i = 1; i < displayTrays; i++) {
        const y = colTop + 22 + ((colH - 44) * i) / displayTrays;
        ctx.beginPath();
        if (i % 2 === 0) {
          ctx.moveTo(x0 + 4, y); ctx.lineTo(x0 + colW - 14, y);
        } else {
          ctx.moveTo(x0 + 14, y); ctx.lineTo(x0 + colW - 4, y);
        }
        ctx.stroke();
      }

      // Rising vapor bubbles
      const spdScale = Number(refluxSlider.value) * 0.45 + 0.6;
      ctx.fillStyle = lastPinched ? pal.danger : pal.teal;
      bubbles.forEach((b) => {
        b.y -= b.spd * spdScale;
        if (b.y < 0.04) b.y = 0.96;
        ctx.globalAlpha = 0.35 + (1 - b.y) * 0.35;
        ctx.beginPath();
        ctx.arc(x0 + b.x * colW, colTop + b.y * colH, b.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Column shell
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(x0, colTop, colW, colH, colW / 2);
      ctx.stroke();

      // Top/bottom labels
      ctx.fillStyle = pal.muted;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText("CONDENSER · xD 96%", cx, 24);
      ctx.fillText("REBOILER · xB 4%", cx, h - 18);
    }
    requestAnimationFrame(animateColumn);
  }

  [refluxSlider, feedqSlider, alphaSlider].forEach((el) => el.addEventListener("input", drawMcCabe));

  // ---- Lab 2: PID Thermal Controller ----
  const pidCanvas = document.getElementById("pid-canvas");
  const kpSlider = document.getElementById("kp-slider");
  const kiSlider = document.getElementById("ki-slider");
  const kdSlider = document.getElementById("kd-slider");
  let pidDisturb = false;

  function drawPID() {
    const { ctx, w, h } = prepCanvas(pidCanvas);
    const pal = getPalette();
    const Kp = Number(kpSlider.value);
    const Ki = Number(kiSlider.value);
    const Kd = Number(kdSlider.value);

    const dt = 0.1, steps = 260;
    const sp = 100;
    let T = 25, dT = 0, integral = 0, prevErr = sp - T;
    const data = [];
    let peak = T, settledIdx = 0;

    for (let i = 0; i < steps; i++) {
      const t = i * dt;
      const err = sp - T;
      integral = Math.max(-180, Math.min(180, integral + err * dt));
      const deriv = (err - prevErr) / dt;
      prevErr = err;

      let u = Kp * err + Ki * integral + Kd * deriv;
      u = Math.max(0, Math.min(160, u));
      const disturb = pidDisturb && t >= 12 && t <= 14 ? -18 : 0;

      // Second-order thermal vessel approximation
      const accel = (u + disturb - 1.15 * (T - 25) - 2.3 * dT) * 0.22;
      dT += accel * dt;
      T += dT * dt;
      if (T > peak) peak = T;
      if (Math.abs(T - sp) > 2.0) settledIdx = i;
      data.push({ t, T });
    }

    const padL = 46, padR = 20, padT = 22, padB = 34;
    const pw = w - padL - padR, ph = h - padT - padB;
    const tx = (t) => padL + (t / (steps * dt)) * pw;
    const ty = (temp) => padT + (1 - Math.max(0, Math.min(140, temp)) / 140) * ph;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = pal.border;
    ctx.strokeRect(padL, padT, pw, ph);

    // ±2°C band around setpoint
    ctx.fillStyle = "rgba(15,118,110,0.08)";
    ctx.fillRect(padL, ty(sp + 2), pw, ty(sp - 2) - ty(sp + 2));

    // Setpoint dashed line
    ctx.strokeStyle = pal.faint;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padL, ty(sp)); ctx.lineTo(padL + pw, ty(sp));
    ctx.stroke();
    ctx.setLineDash([]);

    // Temperature response curve
    ctx.strokeStyle = pal.teal;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    data.forEach((d, idx) => {
      if (idx === 0) ctx.moveTo(tx(d.t), ty(d.T)); else ctx.lineTo(tx(d.t), ty(d.T));
    });
    ctx.stroke();

    // Disturbance marker
    if (pidDisturb) {
      ctx.fillStyle = pal.cyan;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText("Cold feed pulse", tx(12), padT + 14);
    }

    ctx.fillStyle = pal.muted;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    [0, 50, 100, 140].forEach((val) => ctx.fillText(`${val}°`, padL - 6, ty(val) + 4));
    ctx.textAlign = "center";
    ctx.fillText("Time (seconds)", padL + pw / 2, h - 10);

    const overshoot = Math.max(0, ((peak - sp) / (sp - 25)) * 100);
    const finalErr = Math.abs(data[data.length - 1].T - sp);
    const settleTime = (settledIdx * dt).toFixed(1);

    document.getElementById("kp-readout").textContent = Kp.toFixed(1);
    document.getElementById("ki-readout").textContent = Ki.toFixed(2);
    document.getElementById("kd-readout").textContent = Kd.toFixed(1);
    document.getElementById("pid-overshoot").textContent = `${overshoot.toFixed(1)}%`;
    document.getElementById("pid-error").textContent = `${finalErr.toFixed(2)}°C`;
    document.getElementById("pid-settle").textContent = `${settleTime}s`;
    document.getElementById("pid-peak").textContent = `${peak.toFixed(1)}°C`;

    const badge = document.getElementById("pid-badge");
    const goalText = document.getElementById("pid-goal-text");
    if (overshoot < 5 && finalErr < 1.0) {
      badge.classList.add("solved");
      badge.querySelector(".mono").textContent = "TUNED";
      goalText.textContent = `Crisp loop! Overshoot ${overshoot.toFixed(1)}%, settled in ${settleTime}s.`;
    } else {
      badge.classList.remove("solved");
      badge.querySelector(".mono").textContent = "GOAL";
      goalText.textContent = "Overshoot < 5% & steady-state error < 1°C";
    }
  }

  [kpSlider, kiSlider, kdSlider].forEach((el) => el.addEventListener("input", drawPID));
  document.getElementById("pid-disturb-btn").addEventListener("click", (e) => {
    pidDisturb = !pidDisturb;
    e.currentTarget.textContent = pidDisturb ? "Cold-Feed Disturbance: ON" : "Toggle Cold-Feed Disturbance";
    drawPID();
  });
  document.getElementById("pid-autotune-btn").addEventListener("click", () => {
    kpSlider.value = 5.0; kiSlider.value = 0.60; kdSlider.value = 4.6;
    drawPID();
    chime(760, 0.1, "triangle", 0.04);
    toast("Optimal PID gains applied — 2.3% overshoot, 3.1s settle!");
  });

  // ---- Lab 3: Van der Waals Real Gas (CO2) ----
  const vdwCanvas = document.getElementById("vdw-canvas");
  const vdwTempSlider = document.getElementById("vdw-temp-slider");
  function drawVDW() {
    const { ctx, w, h } = prepCanvas(vdwCanvas);
    const pal = getPalette();
    const T = Number(vdwTempSlider.value);
    const R = 0.0831446; // L·bar/(mol·K)
    const a = 3.64, b = 0.04267; // CO2
    const Tc = 304.2;

    const padL = 50, padR = 20, padT = 22, padB = 34;
    const pw = w - padL - padR, ph = h - padT - padB;
    const Vmin = 0.06, Vmax = 0.48, Pmax = 150;
    const tx = (V) => padL + ((V - Vmin) / (Vmax - Vmin)) * pw;
    const ty = (P) => padT + (1 - Math.max(0, Math.min(Pmax, P)) / Pmax) * ph;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = pal.border;
    ctx.strokeRect(padL, padT, pw, ph);

    // Critical point marker
    ctx.strokeStyle = pal.faint;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, ty(73.8)); ctx.lineTo(padL + pw, ty(73.8));
    ctx.stroke();
    ctx.setLineDash([]);

    // Ideal gas reference
    ctx.strokeStyle = pal.faint;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const V = Vmin + (Vmax - Vmin) * (i / 140);
      const P = (R * T) / V;
      if (i === 0) ctx.moveTo(tx(V), ty(P)); else ctx.lineTo(tx(V), ty(P));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Real CO2 Van der Waals curve
    ctx.strokeStyle = T > Tc ? pal.copper : pal.cyan;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 220; i++) {
      const V = Vmin + (Vmax - Vmin) * (i / 220);
      const P = (R * T) / (V - b) - a / (V * V);
      if (P > 0 && P <= Pmax + 20) {
        if (!started) { ctx.moveTo(tx(V), ty(P)); started = true; }
        else ctx.lineTo(tx(V), ty(P));
      }
    }
    ctx.stroke();

    // Critical dot & non-overlapping leader label
    const cpx = tx(0.128), cpy = ty(73.8);
    ctx.strokeStyle = pal.faint;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cpx, cpy);
    ctx.lineTo(cpx + 54, cpy - 46);
    ctx.stroke();
    ctx.fillStyle = pal.ink;
    ctx.beginPath();
    ctx.arc(cpx, cpy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("Critical Pt (304.2 K, 73.8 bar)", cpx + 58, cpy - 43);

    ctx.fillStyle = pal.muted;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("Molar Volume Vm (L/mol)", padL + pw / 2, h - 10);
    ctx.textAlign = "right";
    [0, 50, 100, 150].forEach((p) => ctx.fillText(`${p}`, padL - 6, ty(p) + 4));

    const Tr = T / Tc;
    document.getElementById("vdw-temp-readout").textContent = `${T} K`;
    document.getElementById("vdw-t-metric").textContent = `${T} K`;
    document.getElementById("vdw-tr-metric").textContent = Tr.toFixed(2);
    const phase = document.getElementById("vdw-phase-text");
    if (T > Tc + 0.5) phase.textContent = "Supercritical Fluid (T > Tc)";
    else if (Math.abs(T - Tc) <= 0.6) phase.textContent = "At the Critical Point!";
    else phase.textContent = "Subcritical (Vapor–Liquid Loop)";
  }
  vdwTempSlider.addEventListener("input", drawVDW);
  document.getElementById("vdw-snap-tc-btn").addEventListener("click", () => {
    vdwTempSlider.value = 304;
    drawVDW();
    chime(700, 0.08, "sine", 0.03);
  });

  // =========================================================================
  // 5. LAB NOTEBOOK (FILTERABLE SAMPLE PROJECTS)
  // =========================================================================
  const PROJECTS = [
    {
      id: "NB-01",
      title: "Green Ammonia Synthesis Loop & Pinch Retrofit",
      cat: "Sustainability",
      summary: "Conceptual Haber–Bosch loop fed by electrolytic H₂ with heat-integrated reactor effluent quenching and flash recycle.",
      metrics: [
        { k: "Steam Saved", v: "-31% (sample)" },
        { k: "Loop Conversion", v: "96.4% (sample)" },
        { k: "CO₂ Intensity", v: "-78% (sample)" },
        { k: "Key Tool", v: "Aspen Plus" },
      ],
    },
    {
      id: "NB-02",
      title: "Extractive Distillation for Bioethanol Dehydration",
      cat: "Simulation",
      summary: "Designed a two-column azeotropic separation sequence evaluating energy duty versus entrainer make-up rate.",
      metrics: [
        { k: "Product Purity", v: "99.7 wt% (sample)" },
        { k: "Stages Sized", v: "28 Trays (sample)" },
        { k: "Reflux Ratio", v: "1.45× Rmin" },
        { k: "Key Tool", v: "Aspen / Python" },
      ],
    },
    {
      id: "NB-03",
      title: "Dynamic PID & Soft-Sensor Control for Exothermic CSTR",
      cat: "Control & AI",
      summary: "Built a coupled energy-balance ODE twin to reject feed-temperature swings and prevent runaway excursions.",
      metrics: [
        { k: "Max Overshoot", v: "< 2.8% (sample)" },
        { k: "Settling Time", v: "4.6 s (sample)" },
        { k: "Model R²", v: "0.98 (sample)" },
        { k: "Key Tool", v: "Python / SciPy" },
      ],
    },
    {
      id: "NB-04",
      title: "Shell-and-Tube Heat Recovery Network Audit",
      cat: "Unit Ops",
      summary: "Mapped hot/cold streams via composite curves and resized fouled exchangers to minimize cooling-water load.",
      metrics: [
        { k: "Heat Recovered", v: "4.2 MW (sample)" },
        { k: "ΔP Budget", v: "< 0.6 bar" },
        { k: "Payback Est.", v: "1.4 yr (sample)" },
        { k: "Key Tool", v: "Pinch / Excel" },
      ],
    },
  ];

  const nbList = document.getElementById("notebook-list");
  function renderProjects(cat = "all") {
    const filtered = cat === "all" ? PROJECTS : PROJECTS.filter((p) => p.cat === cat);
    nbList.innerHTML = "";
    filtered.forEach((p, idx) => {
      const item = document.createElement("div");
      item.className = "notebook-item" + (idx === 0 ? " open" : "");
      item.innerHTML = `
        <button type="button" class="notebook-trigger" aria-expanded="${idx === 0}">
          <span class="nb-id mono">${p.id}</span>
          <span class="nb-title">${p.title}</span>
          <span class="nb-cat">${p.cat}</span>
          <span class="nb-chevron" aria-hidden="true">+</span>
        </button>
        <div class="notebook-detail" ${idx === 0 ? "" : "hidden"}>
          <div>
            <p class="nb-summary">${p.summary}</p>
            ${profile.hideTemplate ? "" : `<p class="nb-sample-tag mono">SAMPLE TEMPLATE — share your real projects to replace</p>`}
          </div>
          <dl class="nb-metrics">
            ${p.metrics.map((m) => `<div><dt>${m.k}</dt><dd>${m.v}</dd></div>`).join("")}
          </dl>
        </div>
      `;
      const trig = item.querySelector(".notebook-trigger");
      const det = item.querySelector(".notebook-detail");
      trig.addEventListener("click", () => {
        const isOpen = item.classList.toggle("open");
        det.hidden = !isOpen;
        trig.setAttribute("aria-expanded", String(isOpen));
        chime(isOpen ? 600 : 480, 0.04, "sine", 0.02);
      });
      nbList.appendChild(item);
    });
  }

  let activeProjectCat = "all";
  document.getElementById("project-filters").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    activeProjectCat = btn.dataset.cat;
    document.querySelectorAll("#project-filters .filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderProjects(activeProjectCat);
  });

  // =========================================================================
  // 6. CONTACT TITRATION, THEME, SOUND & LIVE EDITOR DRAWER
  // =========================================================================
  const cInputs = ["c-name", "c-email", "c-message"].map((id) => document.getElementById(id));
  function updateTitration() {
    let score = 0;
    if (cInputs[0].value.trim().length > 1) score += 33;
    if (cInputs[1].value.includes("@")) score += 33;
    if (cInputs[2].value.trim().length > 8) score += 34;
    const fill = document.getElementById("titration-fill");
    fill.style.width = `${score}%`;
    fill.classList.toggle("ready", score === 100);
    document.getElementById("titration-pct").textContent = score === 100 ? "100% EQUIV." : `${score}%`;
  }
  cInputs.forEach((el) => el.addEventListener("input", updateTitration));

  document.getElementById("contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const status = document.getElementById("form-status");
    status.textContent = "Preview mode: message validated! Connect Formspree or LinkedIn to receive live emails.";
    chime(820, 0.14, "triangle", 0.04);
    toast("Equivalence point reached — message ready!");
  });

  document.getElementById("copy-email-btn").addEventListener("click", () => {
    navigator.clipboard?.writeText(profile.email).catch(() => {});
    toast(`Copied ${profile.email}`);
  });

  // Theme toggle
  const themeToggle = document.getElementById("theme-toggle");
  themeToggle.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    drawMcCabe();
    drawPID();
    drawVDW();
    toast(`Switched to ${next} lab lighting`);
  });

  // Sound toggle
  document.getElementById("sound-toggle").addEventListener("click", () => {
    soundOn = !soundOn;
    document.getElementById("sound-icon").innerHTML = soundOn
      ? `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>`
      : `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`;
    if (soundOn) chime(700, 0.08, "sine", 0.04);
    toast(soundOn ? "Lab audio ON" : "Lab audio muted");
  });

  // Editor Drawer
  const drawer = document.getElementById("editor-drawer");
  const backdrop = document.getElementById("editor-backdrop");
  function openEditor() {
    document.getElementById("ed-name").value = profile.name;
    document.getElementById("ed-eyebrow").value = profile.eyebrow;
    document.getElementById("ed-tagline").value = profile.tagline;
    document.getElementById("ed-location").value = profile.location;
    document.getElementById("ed-focus").value = profile.focus;
    document.getElementById("ed-bio").value = profile.bio;
    document.getElementById("ed-email").value = profile.email;
    document.getElementById("ed-hide-template").checked = !!profile.hideTemplate;
    drawer.hidden = false;
    backdrop.hidden = false;
  }
  function closeEditor() {
    drawer.hidden = true;
    backdrop.hidden = true;
  }
  document.getElementById("open-editor-btn").addEventListener("click", openEditor);
  document.getElementById("banner-edit-btn").addEventListener("click", openEditor);
  document.getElementById("close-editor-btn").addEventListener("click", closeEditor);
  backdrop.addEventListener("click", closeEditor);
  document.getElementById("banner-dismiss-btn").addEventListener("click", () => {
    document.getElementById("template-bar").hidden = true;
  });

  document.getElementById("profile-editor-form").addEventListener("submit", (e) => {
    e.preventDefault();
    profile = {
      name: document.getElementById("ed-name").value.trim() || DEFAULT_PROFILE.name,
      eyebrow: document.getElementById("ed-eyebrow").value.trim() || DEFAULT_PROFILE.eyebrow,
      tagline: document.getElementById("ed-tagline").value.trim() || DEFAULT_PROFILE.tagline,
      location: document.getElementById("ed-location").value.trim() || DEFAULT_PROFILE.location,
      focus: document.getElementById("ed-focus").value.trim() || DEFAULT_PROFILE.focus,
      bio: document.getElementById("ed-bio").value.trim() || DEFAULT_PROFILE.bio,
      email: document.getElementById("ed-email").value.trim() || DEFAULT_PROFILE.email,
      hideTemplate: document.getElementById("ed-hide-template").checked,
    };
    saveProfile();
    applyProfile();
    renderProjects(activeProjectCat);
    closeEditor();
    toast("Profile updated locally!");
  });

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rafat-portfolio-profile.json";
    a.click();
    toast("Exported profile JSON");
  });

  document.getElementById("reset-profile-btn").addEventListener("click", () => {
    profile = { ...DEFAULT_PROFILE };
    saveProfile();
    applyProfile();
    renderProjects(activeProjectCat);
    closeEditor();
    toast("Reset to sample defaults");
  });

  // Resize handling
  window.addEventListener("resize", () => {
    reactor.catSites = [];
    if (activeLab === "distillation") drawMcCabe();
    if (activeLab === "pid") drawPID();
    if (activeLab === "vdw") drawVDW();
  });

  // ---- Boot ----
  applyProfile();
  resetReactor();
  stepReactor();
  renderPeriodic();
  updateInspector();
  renderFlask();
  showStage("feed");
  drawMcCabe();
  animateColumn();
  renderProjects("all");
  updateTitration();
})();
