/* 話すだけで日報：担当者が直す→提出→上長の画面に届く、を1つのページの中で回す */
(function () {
  const { store, on, now } = SAMPLE, R = window.AI_DRAFT, FIELDS = ["summary", "action"];
  const init = () => ({ edits: [], status: "draft", version: 0, saved_at: null, submitted_at: null, inbox: [] });
  // 直す前と後の違い（1文字ずつの最長の一致）
  function diff(a, b) {
    const A = [...a], B = [...b], n = A.length, m = B.length, T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const out = [], put = (k, c) => { const l = out[out.length - 1]; if (l && l[0] === k) l[1] += c; else out.push([k, c]); };
    let i = 0, j = 0;
    while (i < n && j < m) { if (A[i] === B[j]) { put("same", A[i]); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) put("del", A[i++]); else put("ins", B[j++]); }
    while (i < n) put("del", A[i++]); while (j < m) put("ins", B[j++]);
    return out;
  }
  function merged() {
    const N = store.get(init), last = {};
    N.edits.forEach(e => last[e.i + e.field] = e.after);
    const report = R.report.map((r0, i) => {
      const r = { ...r0, edited: {} };
      FIELDS.forEach(f => { const v = last[i + f], o = r0[f] || ""; if (v !== undefined && v !== o) { r.edited[f] = diff(o, v); r[f] = v; } });
      return r;
    });
    return { date: R.date, who: R.who, status: N.status, version: N.version, saved_at: N.saved_at, submitted_at: N.submitted_at, n_edits: N.edits.length, report, todos: R.todos, events: R.events, corrections: R.corrections || [] };
  }
  on("GET", /^\/api\/nippo$/, () => [200, merged()]);
  on("POST", /^\/api\/save$/, b => {
    const text = String(b.text || "").trim(), N = store.get(init);
    if (!Number.isInteger(b.i) || !R.report[b.i] || !FIELDS.includes(b.field)) return [400, { error: "直す場所が分かりません" }];
    if (!text) return [400, { error: "空の文は保存できません" }];
    const cur = merged().report[b.i][b.field];
    if (text === cur) return [200, { ok: true, unchanged: true, nippo: merged() }];
    N.edits.push({ i: b.i, field: b.field, before: cur, after: text, at: now() }); N.saved_at = now();
    if (N.status === "submitted") N.status = "changed_after_submit";
    store.set(N); return [200, { ok: true, nippo: merged() }];
  });
  const tell = () => { const f = document.getElementById("boss"); if (f && f.contentWindow) f.contentWindow.postMessage({ inbox: store.get(init).inbox }, "*"); };
  on("POST", /^\/api\/submit$/, () => {
    const N = store.get(init); N.version++; N.status = "submitted"; N.submitted_at = now();
    store.set(N); const m = merged();
    N.inbox = [{ date: m.date, who: m.who, version: m.version, submitted_at: m.submitted_at, n_edits: m.n_edits, report: m.report, todos: m.todos, events: m.events }];
    store.set(N); setTimeout(tell, 0);
    return [200, { ok: true, nippo: m }];
  });
  addEventListener("message", e => { if (e.data === "boss-ready") tell(); });
})();
