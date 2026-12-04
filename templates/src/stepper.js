/* ===== Stepper page: renders page-data JSON into one-step-at-a-time UI and collects answers ===== */
const data = JSON.parse(document.getElementById("page-data").textContent);
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const KIND = {
  wizard: { icon: "checklist", eyebrow: "問い" },
  lesson: { icon: "school", eyebrow: "ステップ" },
  review: { icon: "rate_review", eyebrow: "レビューステップ" },
  tour: { icon: "explore", eyebrow: "立ち寄り" },
}[data.kind] ?? { icon: "checklist", eyebrow: "ステップ" };
document.title = data.title;
document.getElementById("appTitle").textContent = data.title;
document.getElementById("kindIcon").textContent = KIND.icon;

const steps = [...(data.intro ? [{ id: "_intro", label: "はじめに", title: data.title, body: data.intro }] : []),
  ...data.steps, { id: "_finish", label: "送信", title: data.finish?.title ?? "回答を送信", body: data.finish?.body ?? "", finish: true }];
const answers = {};          // qid -> { value: string[] | string, other, note }
const checked = new Set();   // qids already graded
let current = 0, maxReached = 0;

function renderTable(t) {
  return `<h3 class="md-title-medium">${esc(t.caption ?? "")}</h3><div class="md-table-wrap"><table class="md-table">
  <thead><tr>${t.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
  <tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function renderCode(c) {
  const lines = String(c.text).split("\n").map((l) => {
    const cls = c.diff ? (l.startsWith("+") ? "add" : l.startsWith("-") ? "del" : "") : "";
    return cls ? `<span class="${cls}">${esc(l)}</span>` : esc(l) + "\n";
  }).join("");
  return `<div class="code-block"><div class="file md-label-large"><span class="material-symbols-outlined">code</span>${esc(c.file ?? "")}</div><pre><code>${lines}</code></pre></div>`;
}
function renderQuestion(q) {
  const opts = (q.options ?? []).map((o) => `
    <label class="option md-state" data-value="${esc(o.value)}">
      <input type="${q.type === "multi" ? "checkbox" : "radio"}" name="${esc(q.id)}" value="${esc(o.value)}">
      <div><div class="label md-body-large">${esc(o.label)}${o.recommended ? ' <span class="badge"><span class="material-symbols-outlined">thumb_up</span>推奨</span>' : ""}</div>
      ${o.description ? `<div class="desc md-body-medium">${esc(o.description)}</div>` : ""}</div>
    </label>`).join("");
  const other = q.allowOther ? `
    <label class="option md-state" data-value="__other">
      <input type="${q.type === "multi" ? "checkbox" : "radio"}" name="${esc(q.id)}" value="__other">
      <div><div class="label md-body-large">その他</div><div class="desc md-body-medium">どれもしっくりこない場合</div></div>
    </label>
    <div class="md-text-field" data-other-for="${esc(q.id)}" hidden><textarea rows="2" data-other="${esc(q.id)}"></textarea><label>その他の内容</label></div>` : "";
  const text = q.type === "text" ? `<div class="md-text-field"><textarea rows="4" data-text="${esc(q.id)}"></textarea><label>回答</label></div>` : "";
  const note = q.notes ? `<div class="md-text-field"><textarea rows="2" data-note="${esc(q.id)}"></textarea><label>補足メモ（任意）</label></div>` : "";
  return `<div class="question" data-qid="${esc(q.id)}">
    <p class="prompt md-title-medium">${esc(q.prompt)}${q.required ? "" : ' <span class="md-label-medium" style="color:var(--md-sys-color-on-surface-variant)">任意</span>'}</p>
    ${q.help ? `<div class="help md-body-medium">${q.help}</div>` : ""}
    ${q.options ? `<div class="options" role="${q.type === "multi" ? "group" : "radiogroup"}">${opts}${other}</div>` : ""}
    ${text}${note}<div class="feedback"></div></div>`;
}
function renderStep(s, i) {
  const n = steps.filter((x) => !x.id.startsWith("_")).indexOf(s) + 1;
  return `<section class="step" data-index="${i}" aria-labelledby="h-${i}">
    ${s.id.startsWith("_") ? "" : `<div class="step-eyebrow md-label-large">${KIND.eyebrow} ${n}</div>`}
    <h2 id="h-${i}" class="md-headline-small">${esc(s.title)}</h2>
    <div class="step-body md-body-large">${s.body ?? ""}</div>
    ${(s.tables ?? []).map(renderTable).join("")}
    ${(s.diagrams ?? []).map((d) => diagramHTML(d.mermaid, d.caption)).join("")}
    ${(s.code ?? []).map(renderCode).join("")}
    ${(s.questions ?? []).map(renderQuestion).join("")}
    ${s.finish ? '<div id="summary"></div>' : ""}
  </section>`;
}
document.getElementById("steps").innerHTML = steps.map(renderStep).join("");
document.getElementById("pills").innerHTML = steps.map((s, i) =>
  `<button class="step-pill md-state" data-go="${i}"><span class="num">${i + 1}</span>${esc(s.label ?? s.title)}</button>`).join("");

const allQuestions = steps.flatMap((s) => s.questions ?? []);
const qById = Object.fromEntries(allQuestions.map((q) => [q.id, q]));

function readQuestion(qid) {
  const box = document.querySelector(`.question[data-qid="${CSS.escape(qid)}"]`);
  const q = qById[qid], a = {};
  if (q.options) a.value = [...box.querySelectorAll(`input[name="${CSS.escape(qid)}"]:checked`)].map((i) => i.value);
  if (q.type === "text") a.value = box.querySelector(`[data-text]`).value.trim();
  const other = box.querySelector(`[data-other]`); if (other && a.value?.includes("__other")) a.other = other.value.trim();
  const note = box.querySelector(`[data-note]`); if (note?.value.trim()) a.note = note.value.trim();
  box.querySelector(`[data-other-for]`)?.toggleAttribute("hidden", !a.value?.includes("__other"));
  answers[qid] = a; return a;
}
const isAnswered = (q) => { const a = answers[q.id] ?? readQuestion(q.id);
  if (q.type === "text") return !!a.value; if (!a.value?.length) return false; return !a.value.includes("__other") || !!a.other; };
const stepComplete = (s) => (s.questions ?? []).filter((q) => q.required).every(isAnswered)
  && (s.questions ?? []).filter((q) => q.correct).every((q) => checked.has(q.id));

function grade(q) {
  const a = answers[q.id] ?? readQuestion(q.id); const box = document.querySelector(`.question[data-qid="${CSS.escape(q.id)}"]`);
  const ok = a.value?.length === q.correct.length && q.correct.every((v) => a.value.includes(v));
  box.querySelectorAll(".option").forEach((o) => { o.classList.toggle("correct", q.correct.includes(o.dataset.value));
    o.classList.toggle("wrong", a.value?.includes(o.dataset.value) && !q.correct.includes(o.dataset.value)); });
  box.querySelector(".feedback").innerHTML = `<div class="callout ${ok ? "tip" : "warning"}"><span class="material-symbols-outlined">${ok ? "check_circle" : "cancel"}</span>
    <div class="md-body-medium"><strong>${ok ? "正解" : "不正解"}</strong>${q.explanation ?? ""}</div></div>`;
  a.correct = ok; checked.add(q.id);
}

function summaryHTML() {
  const rows = allQuestions.map((q) => {
    const a = answers[q.id] ?? readQuestion(q.id);
    const label = Array.isArray(a.value) ? a.value.map((v) => v === "__other" ? `その他: ${a.other ?? ""}` : (q.options.find((o) => o.value === v)?.label ?? v)).join(" / ") : (a.value || "（未回答）");
    return `<tr><td>${esc(q.prompt)}</td><td>${esc(label)}${a.note ? `<br><span class="md-body-small">メモ: ${esc(a.note)}</span>` : ""}${a.correct === undefined ? "" : a.correct ? " ✅" : " ❌"}</td></tr>`;
  }).join("");
  return rows ? `<div class="md-table-wrap"><table class="md-table summary-table"><thead><tr><th>問い</th><th>回答</th></tr></thead><tbody>${rows}</tbody></table></div>` : "";
}

async function go(i) {
  current = Math.max(0, Math.min(steps.length - 1, i)); maxReached = Math.max(maxReached, current);
  document.querySelectorAll(".step").forEach((el, k) => el.classList.toggle("active", k === current));
  const s = steps[current];
  if (s.finish) document.getElementById("summary").innerHTML = summaryHTML();
  update(); scrollTo({ top: 0, behavior: "smooth" });
  await renderDiagrams(document.querySelector(`.step[data-index="${current}"]`));
}
function update() {
  const s = steps[current];
  document.querySelectorAll(".step-pill").forEach((p, k) => {
    p.classList.toggle("current", k === current); p.classList.toggle("done", k < maxReached && k !== current && stepComplete(steps[k]));
    p.disabled = k > maxReached; p.setAttribute("aria-current", k === current ? "step" : "false");
  });
  document.getElementById("progressBar").style.width = `${(current / (steps.length - 1)) * 100}%`;
  document.getElementById("stepCounter").textContent = `${current + 1} / ${steps.length}`;
  document.getElementById("prevBtn").disabled = current === 0;
  const ungraded = (s.questions ?? []).filter((q) => q.correct && !checked.has(q.id));
  const checkBtn = document.getElementById("checkBtn"); checkBtn.hidden = !ungraded.length;
  checkBtn.disabled = !ungraded.every(isAnswered);
  const next = document.getElementById("nextBtn");
  next.innerHTML = s.finish ? '<span class="material-symbols-outlined">send</span>送信' : '次へ<span class="material-symbols-outlined" style="margin:0 -8px 0 0">arrow_forward</span>';
  next.disabled = !stepComplete(s) || (s.finish && document.body.dataset.sent === "1");
}

async function submit() {
  const payload = { kind: data.kind, title: data.title, submittedAt: new Date().toISOString(), answers };
  const endpoint = data.submit?.endpoint;
  if (endpoint && location.protocol.startsWith("http")) {
    try {
      const r = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (r.ok) { document.body.dataset.sent = "1"; update(); snackbar("送信しました。エージェントに戻ってください"); return; }
    } catch (e) { console.warn(e); }
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${data.kind ?? "answers"}-answers.json` });
  a.click(); navigator.clipboard?.writeText(JSON.stringify(payload)).catch(() => {});
  snackbar("回答をJSONで保存しました（クリップボードにもコピー）");
}

document.getElementById("steps").addEventListener("input", (e) => {
  const box = e.target.closest(".question"); if (!box) return;
  checked.delete(box.dataset.qid); box.querySelector(".feedback").innerHTML = "";
  box.querySelectorAll(".option").forEach((o) => o.classList.remove("correct", "wrong"));
  readQuestion(box.dataset.qid); update();
});
document.getElementById("pills").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b && !b.disabled) go(+b.dataset.go); });
document.getElementById("prevBtn").addEventListener("click", () => go(current - 1));
document.getElementById("checkBtn").addEventListener("click", () => { (steps[current].questions ?? []).filter((q) => q.correct).forEach(grade); update(); });
document.getElementById("nextBtn").addEventListener("click", () => steps[current].finish ? submit() : go(current + 1));
addEventListener("keydown", (e) => {
  if (e.target.matches("textarea, input[type=text]") || e.target.closest(".diagram-viewport")) return;
  if (e.key === "ArrowRight" && !document.getElementById("nextBtn").disabled && !steps[current].finish) go(current + 1);
  if (e.key === "ArrowLeft" && current > 0) go(current - 1);
});
allQuestions.forEach((q) => readQuestion(q.id));
await go(0);
