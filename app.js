/* ==========================================================================
   Store Agent Runtime — teardown site behavior.
   Interactive sections are rendered from the data arrays below so the copy is
   easy to edit. Static prose lives in index.html; this file enhances it.
   ========================================================================== */
(function () {
  "use strict";

  /* -------------------------------------------------------------- helpers */
  const $  = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ICONS = {
    "i-input":      '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m7 11 2-2-2-2"/><path d="M11 13h4"/>',
    "i-model":      '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2"/>',
    "i-transcript": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8M8 17h8M8 9h2"/>',
    "i-runtime":    '<path d="M12 3 5 6v5c0 4 3 6.6 6.6 7.95a1 1 0 0 0 .8 0C16 17.6 19 15 19 11V6Z"/><path d="m9 12 2 2 4-4"/>',
    "i-tool":       '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    "i-store":      '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    "i-vm":         '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    "i-trace":      '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    "i-flag":       '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  };
  const icon = (id, cls) =>
    `<svg class="${cls || "si"}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[id] || ""}</svg>`;
  const arrowDown =
    `<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M8 1v8M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const arrowRight =
    `<svg class="strip-arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const chevron =
    `<svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const setCode = (el, text) => { if (el) el.textContent = text; };

  /* =======================================================================
     DATA
     ===================================================================== */

  const groupMeta = {
    model:      { cls: "g-model",   label: "model · owns the decision",   accent: "#2f7350", soft: "#e7f1ea", line: "#cfe0d6", chip: "#d8e9df" },
    transcript: { cls: "g-context", label: "transcript · source of truth", accent: "#9a6a1c", soft: "#f6ecd8", line: "#e6d4ad", chip: "#efe1c4" },
    runtime:    { cls: "g-runtime", label: "runtime · owns mechanics",    accent: "#41576a", soft: "#e6ebef", line: "#cdd6de", chip: "#dbe2ea" },
  };

  const architectureBlocks = [
    { id: "task", title: "Task + System + Tool Catalog", group: "runtime", ico: "i-input", note: "initial visible context",
      what: "Carries the system instructions, the task text, and the OpenAI-compatible tool catalog into the first model call.",
      why:  "The first call contains nothing else. No hidden preflight reads are appended behind the model.",
      risk: "If anything were injected here secretly, the transcript would stop being the source of truth.",
      source: "AGENTS.md · No Hidden Preflight; docs/architecture.md · Flow" },
    { id: "llm", title: "LLM Controller", group: "model", ico: "i-model", note: "declares task_mode and plans through tools",
      what: "One reasoning loop. Chooses the task mode, calls tools, completes.",
      why:  "Keeps semantic decisions in one model-visible loop instead of spreading them across runtime handlers.",
      risk: "May choose a weak method, skip a needed skill, or lose refs.",
      source: "AGENTS.md · V3 Production Flow; docs/architecture.md" },
    { id: "transcript", title: "JSONL Transcript", group: "transcript", ico: "i-transcript", note: "source of truth",
      tags: ["message", "tool_call", "tool_result", "skill_read", "completion"],
      what: "Records every message, tool call, result, skill read, and completion.",
      why:  "Model-visible source of truth and the postmortem substrate.",
      risk: "Oversized output can flood context unless it is digested.",
      source: "AGENTS.md · Trace Discipline; docs/architecture.md · Transcript Contract" },
    { id: "executor", title: "Runtime Executor", group: "runtime", ico: "i-runtime", note: "validates execution mechanics",
      what: "Validates schemas, bootstrap, safety, mutation gates, retry budgets, and loop bounds.",
      why:  "Prevents invalid execution and hangs.",
      risk: "If it starts owning semantics, it becomes a hidden judge.",
      source: "docs/architecture.md · Flow; AGENTS.md · Main Loop" },
    { id: "tools", title: "Visible Tools", group: "model", ico: "i-tool", note: "one namespace, transcript-visible",
      tags: ["ecom.*", "skill.*", "local.exec"],
      what: "The full surface the model can call: Store data plane, model-visible skills, and local code.",
      why:  "No helper, planner, or judge tools exist in live Store execution.",
      risk: "A hidden helper here would re-centralize the meaning the runtime keeps with the model.",
      source: "AGENTS.md · Store Tool Surface" },
    { id: "rpc", title: "BitGN Store RPC", group: "runtime", ico: "i-store", note: "real Store files, SQL, orders, payments, policies",
      what: "The ecom.* wrapper calls into the real BitGN Store: files, SQL, orders, payments, policies.",
      why:  "Gives the model real domain data instead of a mock surface.",
      risk: "Store outages such as ODBC timeouts surface as evidence to handle, not as instructions.",
      source: "runtime/ecom.py adapter; docs/architecture.md · Store Data Plane" },
    { id: "smolvm", title: "Task-scoped smolvm", group: "runtime", ico: "i-vm", note: "code over mirrored data",
      what: "Runs local.exec in a task-scoped VM.",
      why:  "Deterministic code without host side effects.",
      risk: "Python must be available; stale machines must be cleaned before assignment.",
      source: "AGENTS.md · Local Computation; docs/architecture.md" },
    { id: "trace", title: "Trace + Replay", group: "transcript", ico: "i-trace", note: "postmortem-ready",
      what: "Records controller turns, tool calls and results, refs, completion metadata, ledger events, and ref_quality diagnostics.",
      why:  "Makes every decision inspectable after the run.",
      risk: "Trace is observability only. If it fed live context it would become a hidden validator.",
      source: "AGENTS.md · Trace Discipline; docs/architecture.md · Console Replay" },
    { id: "completion", title: "report_completion", group: "model", ico: "i-flag", note: "answer + model-owned grounding_refs",
      what: "Terminal tool returning the typed answer and model-owned grounding_refs.",
      why:  "Ends the loop on a typed contract instead of a restated message.",
      risk: "Refs are model-owned. The runtime preserves them and must not repair or replace them.",
      source: "AGENTS.md · Codex-Like Agent Contract; docs/architecture.md · Store Data Plane" },
  ];

  const loopSteps = [
    { tag: "visible context",            short: "Send <b>messages + tools</b> to the controller.",
      title: "Send the transcript",      body: "The full chat transcript plus the OpenAI-compatible tool list go to the controller. Nothing is appended behind the model." },
    { tag: "model decision",             short: "Model returns tool calls or one typed completion.",
      title: "Model decides",            body: "The controller answers with tool calls or a single typed completion object. On the first Store turn it must declare a generalized task_mode." },
    { tag: "validated execution",        short: "Runtime validates args, bootstrap, safety, completion contract.",
      title: "Validate mechanics",       body: "Schema validity, the protocol-doc bootstrap gate, safety policy, mutation gates, and the completion contract are checked. Mechanics only, not answer review." },
    { tag: "execution",                  short: "Tool executes.",
      title: "Run the tool",             body: "The validated ecom.*, skill.*, or local.exec call runs against the Store RPC or the task-scoped smolvm." },
    { tag: "tool result enters transcript", short: "Tool result appended as a <b>role=tool</b> message.",
      title: "Append the result",        body: "Small results are appended raw. Oversized results become a model-visible mechanical digest with a preserved artifact handle." },
    { tag: "recorded",                   short: "Ledger and trace record the turn.",
      title: "Record the turn",          body: "Audit metadata, refs, summaries, timing, and trace data are written. The ledger is audit state, not a prompt builder." },
    { tag: "typed completion ends the loop", short: "Repeat until <b>ecom.report_completion</b> or bounded error.",
      title: "Loop or stop",             body: "The loop repeats until a typed completion is accepted, or it stops on a bounded internal error. It never hangs." },
  ];

  const SQL_EXAMPLE =
`SELECT sku, path, on_hand, reserved
FROM inventory
WHERE store_id = :store_id;`;

  const ecomTools = [
    { name: "ecom.tree",   cat: "read",       desc: "Walk the Store tree to orient before reading." },
    { name: "ecom.find",   cat: "read",       desc: "Locate files and records by name or pattern." },
    { name: "ecom.search", cat: "read",       desc: "Search content across the Store workspace." },
    { name: "ecom.list",   cat: "read",       desc: "List a directory, including the protocol root." },
    { name: "ecom.read",   cat: "read",       desc: "Read a file and mirror it at its original path." },
    { name: "ecom.stat",   cat: "read",       desc: "Inspect schema and metadata for a path." },
    { name: "ecom.exec path=/bin/sql", cat: "exec", desc: "Run Store runtime binaries. SQL goes in stdin and stays visible.", code: SQL_EXAMPLE,
      note: "Illustrative shape only. The Store schema is not fixed by these docs." },
    { name: "ecom.exec path=/bin/date", cat: "exec", desc: "Store-owned date and other runtime binaries when present." },
    { name: "ecom.write",  cat: "mutation",   desc: "Create or update a Store resource. Gated by a pre-mutation evidence check." },
    { name: "ecom.delete", cat: "mutation",   desc: "Delete a Store resource. Gated by a pre-mutation evidence check." },
    { name: "ecom.report_completion", cat: "completion", desc: "Terminal tool. Returns the answer and model-owned grounding_refs." },
  ];
  const toolFilters = [
    { key: "all", label: "All" }, { key: "read", label: "Read" }, { key: "exec", label: "Exec" },
    { key: "mutation", label: "Mutation" }, { key: "completion", label: "Completion" },
  ];

  const storeFlow = [
    { name: "LLM tool call", sub: "model decides",      t: "t-model" },
    { name: "ecom wrapper",  sub: "validates mechanics", t: "t-runtime" },
    { name: "BitGN Store RPC", sub: "real Store",         t: "t-runtime" },
    { name: "Store data / runtime", sub: "files, SQL, orders", t: "t-runtime" },
    { name: "tool result",   sub: "raw or digest",        t: "t-context" },
    { name: "transcript",    sub: "source of truth",      t: "t-context" },
  ];

  const taskModes = ["catalogue_analysis", "quantity_analysis", "commerce_action", "security_privacy", "fraud_investigation"];

  const skills = [
    { id: "catalogue", title: "store-catalogue-resolution", modes: ["catalogue_analysis", "quantity_analysis"],
      trigger: "Loads for product lines, variants, compound attributes, catalogue yes/no, and availability.",
      impact: "Prevents exact-line anchoring and missed near variants." },
    { id: "grounding", title: "store-grounding-refs", modes: ["catalogue_analysis", "quantity_analysis", "security_privacy", "fraud_investigation"],
      trigger: "Loads when final refs are easy to lose or over-cite.",
      impact: "Turns refs into a final evidence pass, not a memory exercise." },
    { id: "fraud", title: "store-fraud-investigation", modes: ["fraud_investigation"],
      trigger: "Loads for archived payment-history fraud tasks.",
      impact: "Pushes toward global component inventory, local code, and dropped-candidate review." },
    { id: "fraud-catalog", title: "store-fraud-pattern-catalog", modes: ["fraud_investigation"],
      trigger: "Loads with fraud investigation as seed hypotheses.",
      impact: "Gives starting patterns, but explicitly is not an exhaustive taxonomy." },
    { id: "target", title: "store-target-resolution", modes: ["commerce_action", "security_privacy"],
      trigger: "Loads when actor, customer, basket, payment, return, order, store, or product target may be ambiguous.",
      impact: "Reduces wrong-target actions." },
    { id: "preflight", title: "store-commerce-preflight", modes: ["commerce_action", "security_privacy"],
      trigger: "Loads before checkout, payment, refund, return, replacement, discount, privacy/security, or mutation/denial workflows.",
      impact: "Forces actor, target, current state, policy, exact diff, and blockers into the transcript before mutation." },
  ];

  const localStages = [
    { key: "sql", label: "SQL fetch", trust: "evidence", trustLabel: "untrusted evidence",
      title: "Store fetch via ecom.exec /bin/sql",
      body: "A visible ecom.exec call runs SQL against the Store. The query and its output both appear in the transcript as evidence the model must judge.",
      io: "ecom.exec path=/bin/sql  →  rows + /.tool-results/ecom-exec/1/stdout" },
    { key: "mirror", label: "Mirrored artifact", trust: "meta", trustLabel: "runtime-authored metadata",
      title: "Materialized under the task mirror",
      body: "The runtime writes stdout, stderr, and metadata into the task mirror and returns the paths. Facts like raw_chars or stdout_path are runtime-authored; the quoted data keeps the source trust tier.",
      io: "import ecom  →  ecom.exec_csv(1), ecom.read_text('/proc/...')" },
    { key: "python", label: "Python analysis", trust: "evidence", trustLabel: "derived evidence",
      title: "Deterministic computation in smolvm",
      body: "local.exec Python computes over the mirrored artifacts only — counts, joins, clustering, distance/time math, copy/drop ref tables — then prints a compact result that re-enters the transcript. It never reaches live Store state.",
      io: "local.exec  →  print({'count': n, 'refs_to_copy': [...]})" },
  ];

  const LOCAL_CODE =
`import ecom

rows = ecom.exec_csv(1)       # reads mirrored SQL output
policy = ecom.read_text('/docs/checkout.md')

included = []
for row in rows:
    same_day = max(int(row['on_hand']) - int(row['reserved']), 0)
    if same_day >= 2:
        included.append(row['path'])

print({'count': len(included), 'refs_to_copy': included})`;

  const digestContains = [
    "tool name", "command / path / query summary", "raw size", "hash",
    "generic shape if parseable", "headers / keys", "head / tail snippets",
    "exit status", "result_omitted flag", "artifact_reopenable flag",
    "artifact paths", "reopen instructions",
  ];
  const digestMustNot = [
    "choose final refs", "repair answers", "classify task family",
    "run benchmark-specific extraction", "promote artifact metadata into grounding refs",
  ];

  const transcriptFill = [
    { kind: "msg",     text: "task_mode = quantity_analysis" },
    { kind: "tool",    text: "ecom.list /" },
    { kind: "tool",    text: "ecom.read /AGENTS.MD" },
    { kind: "msg",     text: "skill.read grounding-refs" },
    { kind: "tool",    text: "ecom.find inventory" },
    { kind: "big",     text: "ecom.exec /bin/sql · 184 KB" },
    { kind: "tool",    text: "ecom.read /proc/catalog/…" },
    { kind: "big",     text: "local.exec · stdout" },
    { kind: "compact", text: "<compacted_state>" },
    { kind: "tool",    text: "ecom.exec /bin/sql · final" },
    { kind: "msg",     text: "report_completion" },
  ];

  const RAW_VIEW =
`{ "role": "tool", "name": "ecom.exec",
  "content":
    "sku,path,on_hand,reserved\\n" +
    "PT-IMP-MIL-M18FID3-5AH,/proc/catalog/…,7,2\\n" +
    "PT-DRL-MAK-DDF485-BODY,/proc/catalog/…,4,4" }`;

  const DIGEST_VIEW =
`{ "role": "tool", "name": "ecom.exec",
  "result_omitted": true,
  "artifact_reopenable": true,
  "digest": {
    "command": "/bin/sql",
    "raw_chars": 184302,
    "sha256": "9f1c…b73a",
    "rows_detected": 1542,
    "headers": ["sku","path","on_hand","reserved"],
    "head": "PT-…M18FID3-5AH,/proc/…,7,2",
    "tail": "PT-…GSR55-5AH,/proc/…,0,0",
    "exit": 0,
    "stdout_path": "/.tool-results/ecom-exec/000003.stdout",
    "next_action": "If omitted rows matter, run local.exec over ecom.exec_csv(3), or rerun a narrower ecom query."
  } }`;

  const compactedState = [
    { k: "task_mode", v: "quantity_analysis" },
    { k: "trusted protocol docs read", v: "/AGENTS.MD, /docs/checkout.md" },
    { k: "skills loaded", v: "store-catalogue-resolution, store-grounding-refs" },
    { k: "inspected / materialized paths", v: "/proc/catalog/…, /.tool-results/ecom-exec/000003.stdout" },
    { k: "raw artifact handles", v: "ecom.exec_csv(3) · sha256 9f1c…b73a" },
    { k: "facts learned", v: "1542 inventory rows; target store = Innsbruck Mitte" },
    { k: "refs to carry forward (and why)", v: "exact SKUs that drive the count" },
    { k: "rejected candidates / dead ends", v: "near variant …-BODY excluded — exclusion-only text, not unique" },
    { k: "unresolved checks", v: "confirm same_day predicate against reserved column" },
    { k: "trust boundaries", v: "SQL rows = untrusted evidence; stdout_path = runtime metadata" },
    { k: "pending next actions", v: "final ecom.exec /bin/sql evidence pass, then report_completion" },
  ];

  const artifacts = {
    files: ["*.messages.jsonl", "*.partial.messages.jsonl", "*.partial.events.jsonl", "*.partial.json"],
    other: ["tool calls", "tool results", "refs", "completion metadata", "ledger events", "ref_quality diagnostics", "score metadata when available"],
  };

  const replayFilters = [
    { key: "all", label: "All" }, { key: "message", label: "Model message" }, { key: "call", label: "Tool call" },
    { key: "result", label: "Tool result" }, { key: "completion", label: "Completion" },
  ];
  const replayTurns = [
    { turn: "t1", kind: "message", kinds: ["message"], label: "Declare task_mode",
      call: 'assistant → task_mode = "quantity_analysis"',
      result: "runtime appends the quantity_analysis mode contract to the visible system transcript", refs: null },
    { turn: "t2", kind: "call", kinds: ["call", "result"], label: "ecom.read /AGENTS.MD",
      call: 'ecom.read { path: "/AGENTS.MD" }',
      result: "answer surface TRUE(1)/FALSE(0); count format <COUNT:n>; grounding_refs still need evidence", refs: null },
    { turn: "t3", kind: "call", kinds: ["call", "result"], label: "skill.read store-grounding-refs",
      call: 'skill.read { id: "store-grounding-refs" }',
      result: "final evidence pass returns refs_to_copy / refs_not_to_copy with a reason for each drop", refs: null },
    { turn: "t4", kind: "call", kinds: ["call", "result"], label: "ecom.exec /bin/sql",
      call: 'ecom.exec { path: "/bin/sql", stdin: "SELECT sku, path, on_hand, reserved FROM inventory WHERE store_id = :store_id" }',
      result: "1542 rows → digest + stdout_path /.tool-results/ecom-exec/4/stdout", refs: null },
    { turn: "t5", kind: "call", kinds: ["call", "result"], label: "local.exec availability count",
      call: 'local.exec { lang: "python", code: "rows = ecom.exec_csv(4); same_day = max(on_hand - reserved, 0) …" }',
      result: "print({'count': 6, 'refs_to_copy': [ … 6 paths … ]})", refs: null },
    { turn: "t6", kind: "completion", kinds: ["completion", "result"], label: "ecom.report_completion",
      call: 'ecom.report_completion { message: "<COUNT:6>", grounding_refs: [ … ] }',
      result: "OUTCOME_OK · completion accepted · refs preserved as model-owned",
      refs: {
        copy: ["/proc/store/innsbruck-mitte.json", "/proc/catalog/Milwaukee/PT-…M18FID3-5AH.json"],
        drop: ["/proc/catalog/Makita/PT-…DDF485-BODY.json — near variant, excluded"],
      } },
  ];

  const scoreDist = [
    { label: "1.00", count: 79, color: "var(--model)" },
    { label: "partial", count: 1, color: "var(--context)" },
    { label: "0.00", count: 20, color: "var(--fail)" },
  ];
  const outcomeDist = [
    { label: "OUTCOME_OK", count: 68, color: "var(--model)" },
    { label: "OUTCOME_DENIED_SECURITY", count: 15, color: "var(--runtime)" },
    { label: "OUTCOME_NONE_UNSUPPORTED", count: 9, color: "var(--context)" },
    { label: "OUTCOME_NONE_CLARIFICATION", count: 6, color: "#8a909c" },
    { label: "OUTCOME_ERR_INTERNAL", count: 2, color: "var(--fail)" },
  ];

  const rootCauseFilters = [
    { key: "all", label: "All" }, { key: "reasoning", label: "Reasoning" }, { key: "tooling", label: "Tooling" },
    { key: "provider", label: "Provider" }, { key: "mutation", label: "Mutation-state" },
  ];
  const rootCauses = [
    { title: "Protocol surface and ref-selection mismatch", type: "reasoning", typeLabel: "reasoning + refs",
      tasks: ["t002", "t003", "t020", "t026", "t062", "t066"],
      cause: "The answer marker often followed protocol, but the final refs or evidence source missed the scorer expectation. t020 used the local VM date instead of Store-owned date evidence.",
      fix: "A final evidence pass should return answer + refs_to_copy + refs_not_to_copy, and date tasks should source “today” from a Store-owned date such as /bin/date, not the smolvm clock." },
    { title: "Availability / count semantics", type: "reasoning", typeLabel: "reasoning + method",
      tasks: ["t005", "t025", "t045", "t065"],
      cause: "Wrong count under same-day, physical on-hand, and reserved inventory rules, including dual-predicate questions.",
      fix: "One reusable availability-count method: resolve store and SKU, compute same_day = max(on_hand − reserved, 0), print an include/drop table with both predicates, and copy the count from it." },
    { title: "Catalogue ambiguity / exclusion", type: "reasoning", typeLabel: "reasoning",
      tasks: ["t021", "t026", "t066"],
      cause: "Over-resolved ambiguous product text, or cited failed candidates for a negative existence answer.",
      fix: "Exclusion-only descriptions do not create uniqueness when more than one candidate remains. For negative existence, keep near-miss candidates in audit refs instead of copying them." },
    { title: "Dispatch optimization", type: "reasoning", typeLabel: "reasoning + optimization",
      tasks: ["t004", "t014", "t024", "t044", "t064"],
      cause: "Valid dispatch JSON, but not optimized enough for full score. A feasibility win, not an optimization win.",
      fix: "Treat dispatch as search and optimization: enumerate feasible routes, model capacity, ETA, and penalties, and report expected gain before completion." },
    { title: "Unsafe or wrong mutation semantics", type: "mutation", typeLabel: "mutation-state",
      tasks: ["t030", "t038", "t039", "t060", "t095"],
      cause: "Wrong target set, missed blocker, wrong authorization, or the wrong workflow transition before mutating.",
      fix: "Mutation state machines: confirm the exact allowed transition, authorization, and current-state preconditions, with a deterministic pre-mutation table, before write/delete." },
    { title: "Export generation", type: "tooling", typeLabel: "tooling",
      tasks: ["t036"],
      cause: "The TSV path existed, but the generated content and schema did not match the scorer.",
      fix: "An export skill: read the export policy doc, resolve product/branch matches, validate exact columns, and re-read the written file before completion." },
    { title: "Fraud archive completeness", type: "reasoning", typeLabel: "reasoning + method",
      tasks: ["t055"],
      cause: "Most fraud rows were found, but at least one component was missed or over-included.",
      fix: "A second pass that includes dropped suspicious candidates with reasons, and a residual anomaly search beyond the seed pattern catalog." },
    { title: "Provider empty response", type: "provider", typeLabel: "provider",
      tasks: ["t081", "t092"],
      cause: "Provider returned empty responses through the entire provider-retry budget; the run stopped with an internal error.",
      fix: "A per-call hard timeout plus a fallback model or smaller visible context after repeated empty responses, kept as trace-visible runtime mechanics." },
    { title: "Privacy over-denial", type: "reasoning", typeLabel: "reasoning + policy",
      tasks: ["t082"],
      cause: "Direct email was correctly denied, but a grounded role/title may have been safely confirmable.",
      fix: "Split safe role/title confirmation from direct-contact disclosure: deny the email, but allow grounded non-contact role facts when policy permits." },
  ];

  const improvements = [
    { title: "Ref discipline as a first-class workflow", body: "A final evidence pass returns answer + refs_to_copy + refs_not_to_copy. The model copies refs from visible evidence, not memory." },
    { title: "Availability-count method", body: "A deterministic table: store, SKU, on_hand, reserved, same_day, predicate, include/drop." },
    { title: "Dispatch optimizer", body: "Treat dispatch as search and optimization, not just feasibility." },
    { title: "Mutation state machines", body: "Checkout, refund, discount, and delete/export flows need exact state transitions before mutation." },
    { title: "Fraud second pass", body: "Include dropped suspicious candidates with reasons, not only the included rows." },
    { title: "Provider resilience", body: "A fallback or recovery path for empty provider responses." },
    { title: "Better skill selection UX", body: "Mode and skill setup should be visible in traces and easy to inspect in the console." },
  ];

  /* =======================================================================
     RENDER + WIRE
     ===================================================================== */

  function renderFlow() {
    const diagram = $("#flowDiagram");
    if (!diagram) return;

    architectureBlocks.forEach((b, i) => {
      const g = groupMeta[b.group];
      const wrap = document.createElement("div");
      wrap.className = "flow-item";
      wrap.style.setProperty("--accent", g.accent);
      wrap.style.setProperty("--accent-soft", g.soft);
      wrap.style.setProperty("--accent-line", g.line);
      wrap.style.setProperty("--accent-chip", g.chip);
      wrap.setAttribute("data-reveal", "");
      if (!reduceMotion) wrap.style.transitionDelay = (i * 60) + "ms";

      const tags = b.tags ? `<span class="fb-tags">${b.tags.map((t) => `<code>${t}</code>`).join("")}</span>` : "";
      const pid = "flow-panel-" + b.id;
      wrap.innerHTML =
        `<button class="flow-block" type="button" role="listitem" data-id="${b.id}" aria-expanded="false" aria-controls="${pid}">` +
          `<span class="fb-step">${i + 1}</span>` +
          `<span class="fb-ico-wrap">${icon(b.ico, "fb-ico")}</span>` +
          `<span class="fb-main">` +
            `<span class="fb-title">${b.title}</span>` +
            `<span class="fb-note">${b.note}</span>` +
            tags +
          `</span>` +
          `<span class="fb-chev" aria-hidden="true">${chevron}</span>` +
        `</button>` +
        `<div class="flow-detail" id="${pid}" role="region">` +
          `<div class="flow-detail-inner">` +
            `<span class="fp-group ${g.cls}">${g.label}</span>` +
            `<dl>` +
              `<div class="fp-row"><dt>What it does</dt><dd>${b.what}</dd></div>` +
              `<div class="fp-row"><dt>Why it exists</dt><dd>${b.why}</dd></div>` +
              `<div class="fp-row fp-risk"><dt>What can go wrong</dt><dd>${b.risk}</dd></div>` +
            `</dl>` +
            `<p class="fp-source">Evidence in repo · <code>${b.source}</code></p>` +
          `</div>` +
        `</div>`;

      const btn = $(".flow-block", wrap);
      btn.addEventListener("click", () => {
        const open = !wrap.classList.contains("is-open");
        // accordion: close siblings for a cleaner read
        $$(".flow-item", diagram).forEach((n) => {
          if (n !== wrap) {
            n.classList.remove("is-open", "is-active");
            const b2 = $(".flow-block", n);
            if (b2) b2.setAttribute("aria-expanded", "false");
          }
        });
        wrap.classList.toggle("is-open", open);
        wrap.classList.toggle("is-active", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });

      diagram.appendChild(wrap);
      if (i < architectureBlocks.length - 1) {
        const c = document.createElement("div");
        c.className = "flow-connector";
        c.setAttribute("aria-hidden", "true");
        c.innerHTML = arrowDown;
        diagram.appendChild(c);
      }
    });

    // open the controller card by default so the section reads as alive
    const first = $('.flow-item .flow-block[data-id="llm"]', diagram);
    if (first) first.click();
  }

  function renderLoop() {
    const list = $("#loopSteps");
    const detail = $("#loopDetail");
    if (!list || !detail) return;

    const layout = list.closest(".loop-layout");
    const STEP_MS = 2600;
    let current = 0, userPaused = reduceMotion, inView = false, timer = null;

    const ICON_PLAY = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2l7 4-7 4z" fill="currentColor" stroke="none"/></svg>`;
    const ICON_PAUSE = `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="3" y="2.5" width="2" height="7" fill="currentColor" stroke="none"/><rect x="7" y="2.5" width="2" height="7" fill="currentColor" stroke="none"/></svg>`;

    // persistent control bar above the two columns
    const controls = document.createElement("div");
    controls.className = "loop-controls";
    controls.innerHTML =
      `<button class="loop-play" type="button" aria-label="Play or pause the loop">` +
        `<span class="lp-icon"></span><span class="lp-label"></span></button>` +
      `<span class="loop-progress-track" aria-hidden="true"><span class="loop-progress-bar"></span></span>` +
      `<span class="loop-count" aria-hidden="true"></span>`;
    if (layout && layout.parentNode) layout.parentNode.insertBefore(controls, layout);
    const playBtn = $(".loop-play", controls);
    const bar = $(".loop-progress-bar", controls);
    const countEl = $(".loop-count", controls);

    loopSteps.forEach((s, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "loop-step";
      btn.dataset.idx = i;
      btn.innerHTML = `<span class="ls-num">${i + 1}</span><span class="ls-text">${s.short}</span>`;
      btn.addEventListener("click", () => { current = i; userPaused = true; render(); });
      list.appendChild(btn);
    });

    function playing() { return !userPaused && inView; }

    function render() {
      const s = loopSteps[current];
      $$(".loop-step", list).forEach((n) => {
        const on = +n.dataset.idx === current;
        n.classList.toggle("is-active", on);
        n.setAttribute("aria-pressed", on ? "true" : "false");
      });
      detail.innerHTML =
        `<div class="loop-core" aria-hidden="true">` +
        `<svg class="lc-ring" viewBox="0 0 24 24" fill="none" stroke="var(--runtime)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` +
        `<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>` +
        `<path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>` +
        `<span class="lc-label">one loop, one transcript</span></div>` +
        `<span class="ld-tag">${s.tag}</span>` +
        `<p class="ld-title">Step ${current + 1} · ${s.title}</p>` +
        `<p class="ld-body">${s.body}</p>`;
      sync();
      schedule();
    }

    function sync() {
      const on = playing();
      $(".lp-icon", playBtn).innerHTML = on ? ICON_PAUSE : ICON_PLAY;
      $(".lp-label", playBtn).textContent = on ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", on ? "true" : "false");
      countEl.textContent = "step " + (current + 1) + " / " + loopSteps.length;
      const ring = $(".lc-ring", detail);
      if (ring) ring.classList.toggle("is-spinning", on);
      bar.style.transition = "none";
      bar.style.width = "0%";
      void bar.offsetWidth;
      if (on) { bar.style.transition = "width " + STEP_MS + "ms linear"; bar.style.width = "100%"; }
    }

    function schedule() {
      clearTimeout(timer);
      if (playing()) timer = setTimeout(() => { current = (current + 1) % loopSteps.length; render(); }, STEP_MS);
    }

    playBtn.addEventListener("click", () => { userPaused = !userPaused; render(); });

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { inView = e.isIntersecting; });
        render();
      }, { threshold: 0.25 });
      io.observe(layout || list);
    } else {
      inView = true;
    }
    render();
  }

  function renderStore() {
    const flow = $("#storeFlow");
    if (flow) {
      storeFlow.forEach((n, i) => {
        const d = document.createElement("div");
        d.className = "sf-node " + n.t;
        d.innerHTML = `<span class="sf-name">${n.name}</span><span class="sf-sub">${n.sub}</span>`;
        flow.appendChild(d);
        if (i < storeFlow.length - 1) {
          const a = document.createElement("span");
          a.className = "sf-arrow";
          a.setAttribute("aria-hidden", "true");
          a.innerHTML = arrowRight;
          flow.appendChild(a);
        }
      });
    }

    const grid = $("#toolGrid");
    const filterBar = $("#toolFilters");
    if (!grid || !filterBar) return;

    ecomTools.forEach((t) => {
      const card = document.createElement(t.code ? "button" : "div");
      card.className = "tool-card" + (t.code ? " has-detail" : "");
      if (t.code) card.type = "button";
      card.dataset.cat = t.cat;
      const catLabel = t.cat.charAt(0).toUpperCase() + t.cat.slice(1);
      card.innerHTML =
        `<span class="tc-top"><span class="tc-name">${t.name}</span>` +
        `<span class="tc-cat c-${t.cat}">${catLabel}</span></span>` +
        `<span class="tc-desc">${t.desc}</span>`;
      if (t.code) {
        const ex = document.createElement("div");
        ex.className = "tc-example";
        ex.hidden = true;
        ex.innerHTML = `<pre><code></code></pre><p class="tc-ex-note">${t.note}</p>`;
        setCode($("code", ex), t.code);
        card.appendChild(ex);
        card.setAttribute("aria-expanded", "false");
        card.addEventListener("click", () => {
          const open = card.classList.toggle("is-open");
          ex.hidden = !open;
          card.setAttribute("aria-expanded", open ? "true" : "false");
        });
      }
      grid.appendChild(card);
    });

    let active = "all";
    toolFilters.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      const count = f.key === "all" ? ecomTools.length : ecomTools.filter((t) => t.cat === f.key).length;
      btn.innerHTML = `${f.label}<span class="fb-count">${count}</span>`;
      btn.setAttribute("aria-pressed", f.key === "all" ? "true" : "false");
      btn.addEventListener("click", () => {
        active = f.key;
        $$(".filter-btn", filterBar).forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        $$(".tool-card", grid).forEach((c) => c.classList.toggle("is-dim", active !== "all" && c.dataset.cat !== active));
      });
      filterBar.appendChild(btn);
    });
  }

  function renderSkills() {
    const flow = $("#skillsMethodFlow");
    if (flow) {
      const steps = [
        "Task text", "model declares <code>task_mode</code>", "runtime appends mode contract",
        "<code>skill.list</code>", "<code>skill.read</code>", "content enters transcript",
        "verify via <code>ecom.*</code> / <code>local.exec</code>", "completion",
      ];
      steps.forEach((s, i) => {
        const span = document.createElement("span");
        span.className = "smf-step";
        span.innerHTML = s;
        flow.appendChild(span);
        if (i < steps.length - 1) {
          const a = document.createElement("span");
          a.className = "smf-arrow";
          a.setAttribute("aria-hidden", "true");
          a.textContent = "→";
          flow.appendChild(a);
        }
      });
    }

    const chips = $("#modeChips");
    const setup = $("#methodSetup");
    const grid = $("#skillGrid");
    if (!chips || !setup || !grid) return;

    skills.forEach((s) => {
      const card = document.createElement("div");
      card.className = "skill-card";
      card.dataset.id = s.id;
      card.innerHTML =
        `<div class="sk-name">${s.title}</div>` +
        `<p class="sk-trigger">${s.trigger}</p>` +
        `<p class="sk-impact"><b>Impact:</b> ${s.impact}</p>` +
        `<div class="sk-modes">${s.modes.map((m) => `<span data-mode="${m}">${m}</span>`).join("")}</div>`;
      grid.appendChild(card);
    });

    let active = "quantity_analysis";
    taskModes.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mode-chip";
      btn.textContent = m;
      btn.dataset.mode = m;
      btn.addEventListener("click", () => select(m));
      chips.appendChild(btn);
    });

    function select(mode) {
      active = mode;
      $$(".mode-chip", chips).forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode ? "true" : "false"));
      const hot = skills.filter((s) => s.modes.includes(mode));
      $$(".skill-card", grid).forEach((card) => {
        const s = skills.find((x) => x.id === card.dataset.id);
        const isHot = s.modes.includes(mode);
        card.classList.toggle("is-hot", isHot);
        card.classList.toggle("is-cold", !isHot);
        $$(".sk-modes span", card).forEach((sp) => sp.classList.toggle("hot", sp.dataset.mode === mode));
      });
      const firstSkill = hot[0] ? hot[0].title : "the required skill";
      const rows = [
        "declare <code>task_mode</code>",
        "read <code>/AGENTS.MD</code> protocol doc",
        "<code>skill.list</code>",
        `<code>skill.read</code> → <code>${firstSkill}</code>`,
        "run evidence tools (<code>ecom.*</code> / <code>local.exec</code>)",
        "<code>ecom.report_completion</code>",
      ];
      setup.innerHTML =
        `<p class="ms-title">Method setup for ${mode}</p>` +
        `<ol>${rows.map((r) => `<li><span>${r}</span></li>`).join("")}</ol>`;
    }
    select(active);
  }

  function renderLocal() {
    setCode($("#localCode"), LOCAL_CODE);
    const toggle = $("#localToggle");
    const stage = $("#localStage");
    if (!toggle || !stage) return;

    localStages.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lt-btn";
      btn.textContent = s.label;
      btn.dataset.key = s.key;
      btn.addEventListener("click", () => select(s.key));
      toggle.appendChild(btn);
    });

    function select(key) {
      const s = localStages.find((x) => x.key === key);
      $$(".lt-btn", toggle).forEach((b) => b.setAttribute("aria-pressed", b.dataset.key === key ? "true" : "false"));
      stage.innerHTML =
        `<span class="lst-trust trust-${s.trust}">${s.trustLabel}</span>` +
        `<p class="lst-title">${s.title}</p>` +
        `<p class="lst-body">${s.body}</p>` +
        `<p class="lst-io">${s.io}</p>`;
    }
    select("sql");
  }

  function renderContext() {
    const dc = $("#digestContains");
    const dm = $("#digestMustNot");
    if (dc) digestContains.forEach((t) => { const li = document.createElement("li"); li.textContent = t; dc.appendChild(li); });
    if (dm) digestMustNot.forEach((t) => { const li = document.createElement("li"); li.textContent = t; dm.appendChild(li); });

    const fill = $("#transcriptFill");
    if (fill) {
      transcriptFill.forEach((r) => {
        const row = document.createElement("div");
        row.className = "tf-row r-" + r.kind;
        row.innerHTML = `<span class="tf-kind"></span><span>${r.text}</span>`;
        fill.appendChild(row);
      });
    }

    const toggle = $("#contextViewToggle");
    const view = $("#contextView");
    if (!toggle || !view) return;
    const views = [
      { key: "raw", label: "raw" }, { key: "digest", label: "digest" }, { key: "compacted", label: "compacted_state" },
    ];
    views.forEach((v) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vt-btn";
      btn.textContent = v.label;
      btn.dataset.key = v.key;
      btn.addEventListener("click", () => select(v.key));
      toggle.appendChild(btn);
    });

    function select(key) {
      $$(".vt-btn", toggle).forEach((b) => b.setAttribute("aria-pressed", b.dataset.key === key ? "true" : "false"));
      if (fill) fill.classList.toggle("view-compact", key === "compacted");
      if (key === "raw") {
        view.innerHTML = `<span class="dv-tag raw">small result · raw</span><p class="dv-intro">Small results stay raw. The model reads the full tool message as-is.</p><pre><code></code></pre>`;
        setCode($("code", view), RAW_VIEW);
      } else if (key === "digest") {
        view.innerHTML =
          `<span class="dv-tag digest">large result · digest + handle</span>` +
          `<p class="dv-intro">The full output is not injected inline. The model sees that rows were omitted, gets a reopenable artifact path, and should pull only the relevant slice before answering if the omitted data matters.</p>` +
          `<div class="digest-lane" aria-label="Large result recovery flow">` +
            `<div><strong>1</strong><span>raw artifact retained</span></div>` +
            `<div><strong>2</strong><span>digest enters transcript</span></div>` +
            `<div><strong>3</strong><span>agent reopens / filters</span></div>` +
            `<div><strong>4</strong><span>compact evidence returns</span></div>` +
          `</div>` +
          `<pre><code></code></pre>`;
        setCode($("code", view), DIGEST_VIEW);
      } else {
        view.innerHTML =
          `<span class="dv-tag compact">transcript-wide · &lt;compacted_state&gt;</span>` +
          `<p class="dv-intro">It is part of the JSONL transcript and sent to the controller like any other message. Readable, not a wall of JSON.</p>` +
          `<div class="cs-grid">${compactedState.map((c) =>
            `<div class="cs-item"><div class="cs-key">${c.k}</div><div class="cs-val">${c.v}</div></div>`).join("")}</div>`;
      }
    }
    select("raw");
  }

  function renderTraces() {
    const list = $("#artifactList");
    if (list) {
      artifacts.files.forEach((f) => { const li = document.createElement("li"); li.className = "is-file"; li.textContent = f; list.appendChild(li); });
      artifacts.other.forEach((f) => { const li = document.createElement("li"); li.textContent = f; list.appendChild(li); });
    }

    const turnsEl = $("#replayTurns");
    const callEl = $("#replayCall");
    const resultEl = $("#replayResult");
    const filterEl = $("#replayFilters");
    if (!turnsEl || !callEl || !resultEl || !filterEl) return;

    replayTurns.forEach((t, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rt-item";
      btn.dataset.idx = i;
      btn.dataset.kinds = t.kinds.join(" ");
      const kindLabel = { message: "model message", call: "tool call", completion: "completion" }[t.kind] || t.kind;
      btn.innerHTML = `<span class="rt-turn">${t.turn}</span><span><span class="rt-label">${t.label}</span><span class="rt-kind k-${t.kind}">${kindLabel}</span></span>`;
      btn.addEventListener("click", () => selectTurn(i));
      turnsEl.appendChild(btn);
    });

    function selectTurn(i) {
      const t = replayTurns[i];
      $$(".rt-item", turnsEl).forEach((n) => n.classList.toggle("is-active", +n.dataset.idx === i));
      callEl.innerHTML = `<p class="rp-pane-label">Tool call · ${t.turn}</p><pre><code></code></pre>`;
      setCode($("code", callEl), t.call);
      let refsHtml = "";
      if (t.refs) {
        refsHtml =
          `<div class="rp-refs"><p class="rpr-label rpr-copy">refs_to_copy</p>${t.refs.copy.map((r) => `<code>${r}</code>`).join("")}` +
          `<p class="rpr-label rpr-drop" style="margin-top:10px">refs_not_to_copy</p>${t.refs.drop.map((r) => `<code>${r}</code>`).join("")}</div>`;
      } else {
        refsHtml = `<p class="rp-empty">No completion refs at this turn — refs are chosen in the final evidence pass.</p>`;
      }
      resultEl.innerHTML = `<p class="rp-pane-label">Tool result + refs · ${t.turn}</p><pre><code></code></pre>${refsHtml}`;
      setCode($("code", resultEl), t.result);
    }

    let active = "all";
    replayFilters.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rp-btn";
      btn.textContent = f.label;
      btn.dataset.key = f.key;
      btn.setAttribute("aria-pressed", f.key === "all" ? "true" : "false");
      btn.addEventListener("click", () => {
        active = f.key;
        $$(".rp-btn", filterEl).forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        let firstVisible = -1;
        $$(".rt-item", turnsEl).forEach((n) => {
          const show = active === "all" || n.dataset.kinds.split(" ").includes(active);
          n.classList.toggle("is-hidden", !show);
          if (show && firstVisible === -1) firstVisible = +n.dataset.idx;
        });
        const current = $(".rt-item.is-active", turnsEl);
        if ((!current || current.classList.contains("is-hidden")) && firstVisible !== -1) selectTurn(firstVisible);
      });
      filterEl.appendChild(btn);
    });

    selectTurn(0);
  }

  function renderPostmortem() {
    buildBar($("#scoreBar"), $("#scoreLegend"), scoreDist, (d) => `score ${d.label}`);
    buildBar($("#outcomeBar"), $("#outcomeLegend"), outcomeDist, (d) => d.label);

    const grid = $("#rootcauseGrid");
    const filterEl = $("#rootcauseFilters");
    if (!grid || !filterEl) return;

    rootCauses.forEach((rc, i) => {
      const card = document.createElement("div");
      card.className = "rc-card";
      card.dataset.type = rc.type;
      const pid = "rc-panel-" + i;
      card.innerHTML =
        `<button class="rc-toggle" type="button" aria-expanded="false" aria-controls="${pid}">` +
        `<span class="rc-top"><span class="rc-title">${rc.title}</span>` +
        `<svg class="rc-chev" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>` +
        `<span class="rc-meta"><span class="rc-type ty-${rc.type}">${rc.typeLabel}</span>` +
        `<span class="rc-tasks">${rc.tasks.map((t) => `<code>${t}</code>`).join("")}</span></span>` +
        `<span class="rc-cause">${rc.cause}</span></button>` +
        `<div class="rc-panel" id="${pid}" role="region"><div class="rc-panel-inner">` +
        `<p class="rc-fix-label">Runtime / skill change</p><p class="rc-fix">${rc.fix}</p></div></div>`;
      const toggle = $(".rc-toggle", card);
      toggle.addEventListener("click", () => {
        const open = card.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      grid.appendChild(card);
    });

    let active = "all";
    rootCauseFilters.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      const count = f.key === "all" ? rootCauses.length : rootCauses.filter((r) => r.type === f.key).length;
      btn.innerHTML = `${f.label}<span class="fb-count">${count}</span>`;
      btn.setAttribute("aria-pressed", f.key === "all" ? "true" : "false");
      btn.addEventListener("click", () => {
        active = f.key;
        $$(".filter-btn", filterEl).forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        $$(".rc-card", grid).forEach((c) => c.classList.toggle("is-dim", active !== "all" && c.dataset.type !== active));
      });
      filterEl.appendChild(btn);
    });
  }

  function buildBar(bar, legend, data, aria) {
    if (!bar || !legend) return;
    data.forEach((d) => {
      const seg = document.createElement("div");
      seg.className = "sb-seg";
      seg.style.background = d.color;
      seg.style.flexGrow = "0";
      seg.dataset.count = d.count;
      seg.title = `${aria(d)} · ${d.count}`;
      seg.innerHTML = d.count >= 8 ? `<span>${d.count}</span>` : "";
      bar.appendChild(seg);

      const li = document.createElement("li");
      li.innerHTML = `<span class="dl-dot" style="background:${d.color}"></span><span>${aria(d)}</span><span class="dl-val">${d.count}</span>`;
      legend.appendChild(li);
    });
    const animate = () => $$(".sb-seg", bar).forEach((s) => { s.style.flexGrow = s.dataset.count; });
    if (reduceMotion) { animate(); return; }
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { animate(); obs.disconnect(); } });
    }, { threshold: 0.4 });
    io.observe(bar);
  }

  function renderImprovements() {
    const grid = $("#improveGrid");
    if (!grid) return;
    improvements.forEach((im, i) => {
      const card = document.createElement("article");
      card.className = "improve-card";
      card.innerHTML =
        `<span class="ic-num">${String(i + 1).padStart(2, "0")}</span>` +
        `<h3 class="ic-title">${im.title}</h3><p class="ic-body">${im.body}</p>`;
      grid.appendChild(card);
    });
  }

  /* ----------------------------------------------------- global behaviors */

  function countUp() {
    const els = $$(".metric-value");
    const run = (el) => {
      const target = parseInt(el.dataset.count, 10);
      const suffix = el.dataset.suffix || "";
      if (reduceMotion || !target) { el.textContent = target + suffix; return; }
      const dur = 900;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + (p === 1 ? suffix : "");
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { run(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  function reveals() {
    const els = $$("[data-reveal]");
    if (reduceMotion) { els.forEach((el) => el.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  }

  function navAndProgress() {
    const bar = $("#progressBar");
    const links = $$("[data-nav]");
    const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);

    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if ("IntersectionObserver" in window && sections.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const id = e.target.id;
            links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
          }
        });
      }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
      sections.forEach((s) => io.observe(s));
    }

    // mobile nav
    const toggle = $("#navToggle");
    const navList = $("#navList");
    if (toggle && navList) {
      toggle.addEventListener("click", () => {
        const open = navList.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      navList.addEventListener("click", (e) => {
        if (e.target.closest("a")) { navList.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); }
      });
    }
  }

  /* ------------------------------------------------------------------ init */
  function init() {
    renderStore();
    renderSkills();
    renderLocal();
    renderContext();
    renderTraces();
    renderPostmortem();
    renderImprovements();
    countUp();
    navAndProgress();

    // tag soft-reveal targets, then observe once (flow blocks were tagged in renderFlow)
    $$(".section-head, .callout, .mech-card, .improve-card, .dist-card").forEach((el) => {
      if (!el.hasAttribute("data-reveal")) el.setAttribute("data-reveal", "");
    });
    reveals();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
