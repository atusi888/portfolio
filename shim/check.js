/* 提出確認：取り込み・確定・差し戻しを、このブラウザの中に残す */
(function () {
  const { store, on, now } = SAMPLE, init = () => ({ imported: false, dec: {} }), s = store.get(init);
  if (s.imported) window.DATA = window.DATA2;
  window.DATA.people.forEach(p => { const d = s.dec[p.id]; if (d) { p.decision = d.action; p.decidedAt = d.at; } });
  on("POST", /^\/api\/import$/, async () => {
    await new Promise(r => setTimeout(r, 600));
    const D2 = window.DATA2, imp = D2.imports[D2.imports.length - 1], dec = { ...s.dec };
    D2.people.forEach(p => { if (p.import === 2) delete dec[p.id]; });   // 新しい報告書は確認し直す
    store.set({ imported: true, dec });
    return [200, { ok: true, import: imp }];
  });
  on("POST", /^\/api\/decide$/, b => {
    if (!["確定", "差し戻し"].includes(b.action)) return [500, { ok: false, error: "その操作はできません" }];
    s.dec[b.id] = { action: b.action, at: now().replace("T", " ").slice(0, 16) }; store.set(s);
    return [200, { ok: true, decision: s.dec[b.id] }];
  });
  on("POST", /^\/api\/reset$/, () => { store.clear(); return [200, { ok: true }]; });
})();
