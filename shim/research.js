/* 調べ物：確かめ待ちの値を人が直して保存する。入力の決まりは、元の仕組みと同じ */
(function () {
  const { store, on, now } = SAMPLE, R = window.REPORT_ROWS(), init = () => [];
  const ITEMS = { "店舗数": ["店舗数", "店舗数の基準"], "売上高": ["売上高_億円", "売上高の基準"] };
  const none = v => v === null || v === undefined || v === "";
  function state() {
    const C = store.get(init), done = new Set(C.map(c => c["対象"] + "|" + c["項目"]));
    const pending = R.flatMap(r => Object.keys(ITEMS).filter(k => r["要確認"].some(f => f.startsWith(k)) && !done.has(r["対象"] + "|" + k)).map(k => ({ "対象": r["対象"], "項目": k, "印": r["要確認"].filter(f => f.startsWith(k)) })));
    return { corrections: C, pending, final_ready: !pending.length };
  }
  const num = v => { const s = String(v == null ? "" : v).replace(/,/g, "").trim(), x = s === "" ? NaN : Number(s); return x > 0 ? x : null; };
  on("GET", /^\/api\/state$/, () => [200, state()]);
  on("POST", /^\/api\/fix$/, b => {
    const err = [], row = R.find(r => r["対象"] === b["対象"]), it = ITEMS[b["項目"]], s = k => String(b[k] || "").trim();
    if (!row) err.push("対象の会社が表にありません");
    if (!it) err.push("項目は店舗数か売上高です");
    if (!s("by")) err.push("直した人の名前を入れてください");
    if (b.kind === "value") {
      if (num(b["値"]) === null) err.push("値は0より大きい数字で入れてください");
      if (!s("基準")) err.push("基準の時点（例 2022年2月期）を入れてください");
      if (!/^https:\/\/[^/\s]+/.test(s("出典URL"))) err.push("出典URLは https:// から入れてください");
      if (!s("根拠")) err.push("根拠（出典にある原文）を入れてください");
    } else if (b.kind === "keep") {
      if (row && it && none(row[it[0]])) err.push("値が無い項目は「このまま使う」にできません。値を入れてください");
      if (!s("備考")) err.push("このまま使う理由（備考）を入れてください");
    } else err.push("直し方は「値を入れる」か「このまま使う」です");
    if (err.length) return [400, { errors: err }];
    const C = store.get(init), prev = C.filter(c => c["対象"] === b["対象"] && c["項目"] === b["項目"]).pop();
    const before = prev ? prev.after : { "値": none(row[it[0]]) ? null : row[it[0]], "基準": row[it[1]] || null };
    const after = b.kind === "value" ? { "値": Math.round(num(b["値"]) * 100) / 100, "基準": s("基準"), "出典URL": s("出典URL"), "根拠": s("根拠") } : { "値": before["値"], "基準": before["基準"] };
    const rec = { no: C.length + 1, at: now(), by: s("by"), "対象": b["対象"], "項目": b["項目"], kind: b.kind, before, after, "備考": s("備考") };
    const y = (after["基準"] || "").match(/(19|20)\d{2}/);
    if (b.kind === "value" && y && Number(y[0]) < new Date().getFullYear() - 3) rec["注意"] = `入れた値も基準が${y[0]}年で古い（人が承知のうえで保存）`;
    C.push(rec); store.set(C);
    return [200, { saved: rec, ...state() }];
  });
  // 確かめ待ちの欄に、見本の値を入れておく（押すだけで続きが見られるように）
  const PRE = {
    "ファミリーマート|売上高": { "値": "4514.61", "基準": "2022年2月期（連結・営業収益）", "出典URL": "https://ja.wikipedia.org/wiki/ファミリーマート_(企業)", "根拠": "連結: 4514億6100万円" },
    "デイリーヤマザキ|売上高": { kind: "keep", "備考": "新しい公開の値が見つからないため、2007年の値と明記して使う" }
  };
  new MutationObserver(() => document.querySelectorAll("form.fix:not([data-pre])").forEach(f => {
    f.dataset.pre = "1"; const v = PRE[f.dataset.key]; if (!v) return;
    for (const k in v) if (f.elements[k]) f.elements[k].value = v[k];
    if (v.kind) f.dataset.kind = v.kind;
    const p = document.createElement("p"); p.className = "now"; p.textContent = "見本の値を入れてあります。「保存する」を押すと、表とグラフが変わります。"; f.querySelector(".kind").before(p);
  })).observe(document.documentElement, { childList: true, subtree: true });
})();
