/* ==========================================================================
   Runtime Player — a cinematic, self-running walkthrough of one task moving
   through the BitGN Store agent runtime. Merges "Full System Flow" and
   "Agent Runtime Loop" into one animated stage with a stepper rail, a
   loop-back arc, and transport controls (play / prev / next / speed).
   ========================================================================== */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----------------------------------------------------------- step data */
  // loopBackFrom / loopBackTo (0-indexed) draw the dashed "repeat" arc.
  const LOOP_FROM = 7; // "Loop"
  const LOOP_TO   = 3; // "Plan"

  const STEPS = [
    {
      id: "task", label: "Task", kind: "task",
      title: "Task arrives", file: "runtime/main.py",
      caption: "The task text, system instructions, and the tool catalog enter the first model call. That is the only initial context.",
    },
    {
      id: "mode", label: "Mode", kind: "mode",
      title: "Declare task_mode", file: "AGENTS.md",
      caption: "The model declares a generalized mode. The runtime appends the visible mode contract — there is no task-id classification.",
    },
    {
      id: "skills", label: "Skills", kind: "skills",
      title: "Load skills", file: "skill.list · skill.read",
      caption: "skill.list lists playbooks; skill.read pulls the needed ones into the transcript. Skills are visible context, not hidden answers.",
    },
    {
      id: "plan", label: "Plan", kind: "plan",
      title: "Model decides", file: "gpt-5.5-high",
      caption: "The controller reads the transcript and emits a tool call or a typed completion. This is the only place semantics are decided.",
    },
    {
      id: "validate", label: "Validate", kind: "validate",
      title: "Validate mechanics", file: "runtime/executor.py",
      caption: "Schema, the protocol-doc bootstrap gate, safety policy, and mutation gates are checked. Mechanics only — never answer review.",
    },
    {
      id: "execute", label: "Execute", kind: "execute",
      title: "Run the tool", file: "runtime/ecom.py",
      caption: "ecom.exec runs /bin/sql against the real Store RPC. The query and its rows both stay visible in the transcript.",
    },
    {
      id: "append", label: "Append", kind: "append",
      title: "Append to transcript", file: "runtime/transcript.py",
      caption: "Small results append raw. Large results keep raw artifacts out of inline context, append a digest plus handle, and let the agent reopen or narrow the data visibly.",
    },
    {
      id: "loop", label: "Loop", kind: "loop",
      title: "Loop or stop", file: "runtime/loop.py",
      caption: "Until a typed completion or a bounded error, the turn repeats — back to the model with the grown transcript.",
    },
    {
      id: "done", label: "Done", kind: "done",
      title: "report_completion", file: "ecom.report_completion",
      caption: "A typed completion ends the loop with a model-owned answer and grounding refs. OUTCOME_OK · refs preserved.",
    },
  ];

  const SCENES = {
    task: () =>
      `<div class="sc sc-task">
         <div class="sc-card sc-pop">
           <div class="sc-card-bar"><span class="sc-tag tag-ctx">incoming task</span><span class="sc-file">role: user</span></div>
           <div class="sc-prompt"><span class="sc-caret">›</span> Find same-day availability for the M18 impact driver at the Innsbruck Mitte store.</div>
         </div>
         <div class="sc-chips">
           <span class="sc-chip d0">system instructions</span>
           <span class="sc-chip d1">task text</span>
           <span class="sc-chip d2">tool catalog</span>
         </div>
         <p class="sc-meta">→ first model call · nothing appended behind the model</p>
       </div>`,

    mode: () => {
      const modes = ["catalogue_analysis", "quantity_analysis", "commerce_action", "security_privacy", "fraud_investigation"];
      const chips = modes.map((m, i) =>
        `<span class="sc-mode-chip ${m === "quantity_analysis" ? "is-pick" : ""} d${i}">${m}</span>`).join("");
      return `<div class="sc sc-mode">
         <div class="sc-mode-row">${chips}</div>
         <div class="sc-arrow-down sc-fade-late">↓</div>
         <div class="sc-contract sc-fade-late">
           <span class="sc-tag tag-run">mode contract appended</span>
           <code>task_mode = "quantity_analysis"</code>
         </div>
       </div>`;
    },

    skills: () =>
      `<div class="sc sc-skills">
         <div class="sc-col">
           <p class="sc-col-h">skill.list</p>
           <div class="sc-list">
             <span class="sc-li d0">store-catalogue-resolution</span>
             <span class="sc-li d1">store-grounding-refs</span>
             <span class="sc-li d2 dim">store-target-resolution</span>
             <span class="sc-li d3 dim">store-commerce-preflight</span>
           </div>
         </div>
         <div class="sc-pipe-h" aria-hidden="true"><span class="sc-dot-run"></span></div>
         <div class="sc-col">
           <p class="sc-col-h">→ enters transcript</p>
           <div class="sc-list">
             <span class="sc-read d2"><span class="sc-tag tag-mdl">skill_read</span> store-catalogue-resolution</span>
             <span class="sc-read d3"><span class="sc-tag tag-mdl">skill_read</span> store-grounding-refs</span>
           </div>
         </div>
       </div>`,

    plan: () =>
      `<div class="sc sc-plan">
         <div class="sc-nodes">
           <div class="sc-box box-blue">Your runtime<span class="sc-box-sub">sends transcript + tools</span></div>
           <div class="sc-wire" aria-hidden="true"><span class="sc-dot-run"></span></div>
           <div class="sc-box box-gold is-think">Controller · gpt-5.5-high<span class="sc-box-sub sc-think">thinking<span class="sc-ell">…</span></span></div>
         </div>
         <div class="sc-emit sc-fade-late">
           <span class="sc-tag tag-mdl">tool_call</span>
           <code>ecom.exec { path: "/bin/sql", stdin: "SELECT … FROM inventory" }</code>
         </div>
       </div>`,

    validate: () => {
      const gates = ["schema valid", "protocol bootstrap read", "safety policy", "mutation gate"];
      return `<div class="sc sc-validate">
         <p class="sc-col-h">runtime executor · mechanics only</p>
         <div class="sc-checks">
           ${gates.map((g, i) => `<div class="sc-check d${i}"><span class="sc-tick">✓</span>${g}</div>`).join("")}
         </div>
         <p class="sc-meta sc-fade-late">passes mechanics → the call is allowed to run</p>
       </div>`;
    },

    execute: () =>
      `<div class="sc sc-exec">
         <div class="sc-flow">
           <div class="sc-fnode">ecom.exec<span class="sc-box-sub">/bin/sql</span></div>
           <div class="sc-wire" aria-hidden="true"><span class="sc-dot-run"></span></div>
           <div class="sc-fnode fnode-run">BitGN Store RPC<span class="sc-box-sub">real Store</span></div>
           <div class="sc-wire" aria-hidden="true"><span class="sc-dot-run d1"></span></div>
           <div class="sc-fnode fnode-ctx">rows<span class="sc-box-sub">1542 · materialized</span></div>
         </div>
         <pre class="sc-sql sc-fade-late"><code>SELECT sku, path, on_hand, reserved
FROM inventory WHERE store_id = :store_id;</code></pre>
         <p class="sc-meta sc-fade-late">query + output stay visible · /.tool-results/ecom-exec/4/stdout</p>
       </div>`,

    append: () =>
      `<div class="sc sc-append">
         <div class="sc-transcript">
           <div class="sc-trow d0"><span class="k k-mdl"></span>task_mode = quantity_analysis</div>
           <div class="sc-trow d1"><span class="k k-run"></span>ecom.read /AGENTS.MD</div>
           <div class="sc-trow d2"><span class="k k-mdl"></span>skill_read · grounding-refs</div>
           <div class="sc-trow sc-new d3"><span class="k k-ctx"></span>role=tool · ecom.exec → <span class="sc-digest">omitted=true · digest · reopen ecom.exec_csv(4)</span></div>
         </div>
         <p class="sc-meta sc-fade-late">raw retained → digest visible → agent reopens / filters only what matters</p>
       </div>`,

    loop: () =>
      `<div class="sc sc-loop">
         <div class="sc-loop-ring" aria-hidden="true">
           <svg viewBox="0 0 120 120" fill="none" stroke="var(--g)" stroke-width="3" stroke-linecap="round">
             <path d="M60 18 a42 42 0 1 1 -30 12"/><path d="M22 28 l10 4 -4 10"/>
           </svg>
         </div>
         <div class="sc-loop-counter"><span class="sc-tag tag-run">turn</span><span class="sc-turnn" id="rtTurn">3</span><span class="sc-arrow-inline">→</span><span class="sc-turnn next">4</span></div>
         <p class="sc-meta">the transcript grows; nothing is rewritten · back to the model</p>
       </div>`,

    done: () =>
      `<div class="sc sc-done">
         <div class="sc-card sc-pop done-card">
           <div class="sc-card-bar"><span class="sc-tag tag-mdl">report_completion</span><span class="sc-ok">OUTCOME_OK</span></div>
           <div class="sc-answer"><span class="sc-k">message</span><code>"&lt;COUNT:6&gt;"</code></div>
           <div class="sc-refs">
             <span class="sc-k">grounding_refs</span>
             <code class="ref-copy">/proc/store/innsbruck-mitte.json</code>
             <code class="ref-copy">/proc/catalog/Milwaukee/PT-…M18FID3-5AH.json</code>
           </div>
         </div>
         <p class="sc-meta sc-fade-late">refs are model-owned · the runtime preserves them, never repairs</p>
       </div>`,
  };

  /* ----------------------------------------------------------------- run */
  function init() {
    const player = $("#rtPlayer");
    const rail = $("#rtRail");
    const stage = $("#rtStage");
    const head = $("#rtStageHead");
    const caption = $("#rtCaption");
    const controls = $("#rtControls");
    if (!player || !rail || !stage) return;

    let current = 0;
    let playing = false;
    let inView = false;
    let userPaused = reduceMotion;
    let speed = 1;
    let timer = null;
    const BASE_MS = 3400;

    /* rail nodes + connectors */
    const nodes = [];
    STEPS.forEach((s, i) => {
      if (i > 0) {
        const line = document.createElement("span");
        line.className = "rt-line";
        line.dataset.i = i;
        rail.appendChild(line);
      }
      const node = document.createElement("button");
      node.type = "button";
      node.className = "rt-node";
      node.dataset.i = i;
      node.setAttribute("role", "tab");
      node.innerHTML = `<span class="rt-dot"><span class="rt-num">${i + 1}</span></span><span class="rt-label">${s.label}</span>`;
      node.addEventListener("click", () => { go(i); pause(); });
      rail.appendChild(node);
      nodes.push(node);
    });

    /* loop-back arc overlay */
    const arc = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arc.setAttribute("class", "rt-arc");
    arc.setAttribute("aria-hidden", "true");
    arc.innerHTML = `<path class="rt-arc-path" fill="none" stroke-dasharray="5 6"/>`;
    rail.appendChild(arc);

    function layoutArc() {
      const from = nodes[LOOP_FROM], to = nodes[LOOP_TO];
      if (!from || !to) return;
      const railBox = rail.getBoundingClientRect();
      const fb = from.querySelector(".rt-dot").getBoundingClientRect();
      const tb = to.querySelector(".rt-dot").getBoundingClientRect();
      const x1 = fb.left + fb.width / 2 - railBox.left;
      const x2 = tb.left + tb.width / 2 - railBox.left;
      const y = fb.bottom - railBox.top + 2;
      const dip = Math.min(46, Math.abs(x1 - x2) * 0.26 + 18);
      const w = rail.scrollWidth, h = y + dip + 8;
      arc.setAttribute("viewBox", `0 0 ${w} ${h}`);
      arc.style.height = h + "px";
      arc.querySelector(".rt-arc-path").setAttribute("d", `M ${x1} ${y} C ${x1} ${y + dip}, ${x2} ${y + dip}, ${x2} ${y}`);
    }

    /* transport controls */
    const ICON_PLAY = `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5l7 4.5-7 4.5z" fill="currentColor" stroke="none"/></svg>`;
    const ICON_PAUSE = `<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3.5" y="3" width="2.2" height="8" fill="currentColor" stroke="none"/><rect x="8.3" y="3" width="2.2" height="8" fill="currentColor" stroke="none"/></svg>`;
    const ICON_PREV = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>`;
    const ICON_NEXT = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>`;
    controls.innerHTML =
      `<div class="rt-transport">
         <button class="rt-ctl rt-prev" type="button" aria-label="Previous step">${ICON_PREV}</button>
         <button class="rt-ctl rt-play-btn" type="button" aria-label="Play or pause">${ICON_PLAY}</button>
         <button class="rt-ctl rt-next" type="button" aria-label="Next step">${ICON_NEXT}</button>
       </div>
       <div class="rt-counter"><span id="rtStepNum">1</span> / ${STEPS.length}</div>
       <div class="rt-speeds" role="group" aria-label="Playback speed">
         ${[0.5, 1, 2].map((s) => `<button class="rt-speed ${s === 1 ? "is-on" : ""}" type="button" data-s="${s}">${s}x</button>`).join("")}
       </div>`;
    const playBtn = $(".rt-play-btn", controls);
    const stepNum = $("#rtStepNum", controls);

    $(".rt-prev", controls).addEventListener("click", () => { go((current - 1 + STEPS.length) % STEPS.length); pause(); });
    $(".rt-next", controls).addEventListener("click", () => { go((current + 1) % STEPS.length); pause(); });
    playBtn.addEventListener("click", () => { userPaused ? play() : pause(); });
    $$(".rt-speed", controls).forEach((b) => b.addEventListener("click", () => {
      speed = parseFloat(b.dataset.s);
      $$(".rt-speed", controls).forEach((x) => x.classList.toggle("is-on", x === b));
      if (playing) schedule();
    }));

    /* render a step */
    function go(i) {
      current = i;
      const s = STEPS[i];
      nodes.forEach((n, j) => {
        n.classList.toggle("is-active", j === i);
        n.classList.toggle("is-done", j < i);
        n.setAttribute("aria-selected", j === i ? "true" : "false");
      });
      $$(".rt-line", rail).forEach((l) => l.classList.toggle("is-done", +l.dataset.i <= i));
      arc.classList.toggle("is-live", i === LOOP_FROM);

      head.innerHTML =
        `<div class="rt-sh-left"><span class="rt-sh-num">${i + 1}</span><h3 class="rt-sh-title">${s.title}</h3></div>` +
        `<span class="rt-sh-file">${s.file}</span>`;
      stage.innerHTML = SCENES[s.kind]();
      caption.textContent = s.caption;
      stepNum.textContent = i + 1;
      syncPlayUI();
      schedule();
    }

    function syncPlayUI() {
      const on = playing;
      playBtn.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
      playBtn.classList.toggle("is-playing", on);
    }

    function schedule() {
      clearTimeout(timer);
      if (!playing) return;
      // give the "done" card a longer beat before restarting the loop
      const dur = (current === STEPS.length - 1 ? BASE_MS * 1.5 : BASE_MS) / speed;
      timer = setTimeout(() => go((current + 1) % STEPS.length), dur);
    }

    function play() {
      userPaused = false;
      if (!inView) return;
      playing = true;
      syncPlayUI();
      schedule();
    }
    function pause() {
      userPaused = true;
      playing = false;
      clearTimeout(timer);
      syncPlayUI();
    }

    /* autoplay when the section is in view */
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          inView = e.isIntersecting;
          if (inView && !userPaused) { playing = true; syncPlayUI(); schedule(); }
          else { playing = false; clearTimeout(timer); syncPlayUI(); }
        });
      }, { threshold: 0.35 });
      io.observe(player);
    } else {
      inView = true;
    }

    let rAf;
    window.addEventListener("resize", () => { cancelAnimationFrame(rAf); rAf = requestAnimationFrame(layoutArc); }, { passive: true });

    go(0);
    requestAnimationFrame(layoutArc);
    setTimeout(layoutArc, 120);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
