/* 写真で書類：数量を直して「書類を作り直す」。計算と文の決まりは、元の仕組みと同じ */
(function () {
  const { store, on, now } = SAMPLE, D = window.DATA;
  const yen = n => n.toLocaleString("ja-JP") + "円";
  const init = () => ({ history: [], latest: null });
  const clone = o => JSON.parse(JSON.stringify(o));
  on("GET", /^\/api\/state$/, () => [200, store.get(init)]);
  on("POST", /^\/api\/redo$/, async b => {
    const s = store.get(init), base = s.latest ? s.latest.quote : D.quote, q = b.qty;
    if (!Array.isArray(q) || q.length !== base.lines.length || q.some(n => !Number.isInteger(n) || n < 0 || n > 999)) return [400, { error: "数量の数か値が正しくありません" }];
    const changes = base.lines.map((l, i) => ({ "品目": l["品目"], from: l["数量"], to: q[i] })).filter(c => c.from !== c.to);
    if (!changes.length) return [400, { error: "直した所がありません" }];
    await new Promise(r => setTimeout(r, 700));
    const ver = s.latest ? s.latest.ver + 1 : 2, quote = clone(base);
    quote.ver = ver; quote.quote_no = D.quote.quote_no + "-" + ver;
    quote.lines.forEach((l, i) => { l["数量"] = q[i]; l["金額"] = l["単価"] * q[i]; });
    quote.subtotal = quote.lines.reduce((a, l) => a + l["金額"], 0); quote.tax = Math.floor(quote.subtotal * 0.1); quote.total = quote.subtotal + quote.tax;
    const out = [];
    D.reply.split("\n").forEach(t => {
      if (t.startsWith("いただいたメモをもとに")) out.push(`ご注文の数量を確認し、お見積りを修正しました（第${ver}版。添付：見積書_第${ver}版.pdf）。`);
      else if (t.startsWith("■ お見積り（税込）")) { out.push(`■ お見積り（税込）：${yen(quote.total)}`); quote.lines.forEach(l => out.push(`  ・${l["品目"]} ${l["数量"]}${l["単位"]}`)); }
      else if (!D.quote.lines.some(l => t === `  ・${l["品目"]} ${l["数量"]}${l["単位"]}`)) out.push(t);
    });
    const ledger = clone(D.ledger), r = ledger[ledger.length - 1];
    r.amount = quote.total; r.state = `見積修正（第${ver}版・返信待ち）`;
    r.req = quote.lines.map(l => `${l["品目"]} ${l["数量"]}${l["単位"]}`).join("、");
    r.req_short = `${quote.lines[0]["品目"]} ${quote.lines[0]["数量"]}${quote.lines[0]["単位"]} ほか${quote.lines.length - 1}件`;
    const latest = {
      ver, quote, reply: out.join("\n"), ledger, png: "assets/quote_page.png",
      files: [{ ext: "PDF", name: `見積書_第${ver}版.pdf` }, { ext: "XLSX", name: "customers.xlsx" }, { ext: "TXT", name: `返信下書き_第${ver}版.txt` }]
    };
    const history = s.history.concat({ ver, at: now(), total: quote.total, prev_total: base.total, changes });
    store.set({ history, latest });
    return [200, { ...latest, history }];
  });
  // 第2版からの見積書：第1版の紙の上に、変わった数字を描き直す
  window.quoteSheet = function (d) {
    const L = 48, R = 547.28, q = d.quote, n = v => v.toLocaleString("ja-JP");
    const t = (x, y, s, size, a, fill) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${a || "end"}" fill="${fill || "#161C2E"}">${s}</text>`;
    const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
    let g = r(R - 122, 39, 124, 15, "#fff") + t(R, 50, q.quote_no, 9);
    g += t(L + 128, 64, `（第${d.ver}版）`, 14, "start", "#22346B") + t(L, 84, `第${d.ver - 1}版の内容を修正して作り直しました。`, 8.5, "start", "#646B7A");
    g += r(L + 10, 251, 180, 22, "#EEF1F7") + t(L + 14, 268, yen(q.total), 20, "start");
    q.lines.forEach((l, i) => {
      const y = 338 + 24 * i, f = i % 2 ? "#F6F7FA" : "#fff";
      g += r(L + 255, y - 12, 37, 17, f) + t(L + 290, y, l["数量"], 10) + r(R - 80, y - 12, 74, 17, f) + t(R - 10, y, n(l["金額"]), 10);
    });
    [[540, q.subtotal, 10], [562, q.tax, 10], [584, q.total, 12]].forEach(([y, v, s]) => { g += r(R - 100, y - 13, 94, 17, "#fff") + t(R - 10, y, yen(v), s); });
    return `<svg class="pdf" viewBox="0 0 595.28 841.89" role="img" aria-label="見積書（第${d.ver}版）" style="width:100%;display:block"><image href="${d.png}" width="595.28" height="841.89"/>${g}</svg>`;
  };
})();
