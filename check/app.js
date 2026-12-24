/* 研修提出ボード（架空のデモ）。data.js（window.DATA）を読んで描く。外部への送信はしない。
   ファイルを直接開いた時（file://）は見本表示で、保存はしない。 */
(function () {
  const D = window.DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const main = $("#main");
  const KIND = { "ひだまり事業所": "通所介護", "さざなみ事業所": "訪問介護", "あおぞら事業所": "グループホーム", "こもれび事業所": "特養" };
  const state = { filter: "すべて", reviewId: null, letter: 0, confirmed: {} };
  const LIVE = true;
  D.people.forEach(p => { if (p.decision === "確定") state.confirmed[p.id] = true; });
  const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
    .then(r => r.json()).then(j => { if (!j.ok) throw new Error(j.error || "保存に失敗しました"); return j; });
  // 保存したら画面を開き直す（保存された状態から描き直すので、開き直しても同じになることをその場で示せる）
  const reloadWith = (msg, hash) => { try { sessionStorage.setItem("flash", msg); } catch (e) { } if (hash && location.hash !== hash) location.hash = hash; location.reload(); };
  const C = D.counts;

  $("#org").textContent = D.org;
  
  // 確認が要る物：AIが読んだ物と、不備のある物
  const queue = D.people.filter(p => p.status !== "未提出" && (p.how.includes("AI") || p.status === "不備"));
  const daysLeft = () => {
    const a = new Date(D.ranAt.slice(0, 10)), b = new Date(D.deadline);
    return Math.round((b - a) / 86400000);
  };
  const fmtDate = s => s ? s.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (m, y, mo, d) => `${+mo}月${+d}日`) : "";
  // 呼び方は4つだけ：未提出（届いていない）／不備（空欄がある）／確認待ち（AIが読み、担当者がまだ見ていない）／確認完了。
  // 「届いた」＝未提出以外の全員。上の人数表示・絞り込み・カードの札・確認画面で同じ呼び方を使う。
  const label = p => p.status === "未提出" ? "未提出" : p.status === "不備" ? "不備"
    : (p.how.includes("AI") && !state.confirmed[p.id]) ? "確認待ち" : "確認完了";
  const stLabel = p => { const l = label(p);
    return l === "確認完了" ? `<span class="st ok${p.how.includes("AI") ? " done" : ""}">確認完了</span>` : l === "確認待ち" ? `<span class="st wait">確認待ち</span>`
      : l === "不備" ? `<span class="st def">不備</span>` : `<span class="st mis">未提出</span>`; };
  const dotCls = p => ({ "確認完了": "ok", "確認待ち": "wait", "不備": "def", "未提出": "" })[label(p)];
  const howTag = p => !p.how ? `<span class="muted">—</span>`
    : p.how.includes("AI") ? `<span class="how"><span class="ai">AI</span>画像を読み取り</span>`
      : `<span class="how"><span class="tx">文字</span>PDFの文字</span>`;
  const toast = (msg, ms) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), ms || 1800); };
  const ICON = {
    up: '<svg viewBox="0 0 24 24"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 15v4h14v-4"/></svg>',
    xl: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9.5 12l4 5M13.5 12l-4 5"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><path d="M8 8h11v13H8zM5 16V3h11"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  };
  $("#nav-review").textContent = queue.filter(q => !state.confirmed[q.id]).length;
  try { const f = sessionStorage.getItem("flash"); if (f) { sessionStorage.removeItem("flash"); setTimeout(() => toast(f, 3200), 300); } } catch (e) { }
  $("#nav-letters").textContent = D.letters.length;

  function head(title, meta, actions) {
    return `<div class="page-head"><div><h1>${title}</h1><div class="meta">${meta}</div></div><div class="actions">${actions || ""}</div></div>`;
  }
  $("#term").textContent = D.term;
  $("#due").textContent = `提出期限 ${fmtDate(D.deadline)}（あと${daysLeft()}日）`;
  const XL = "";
  const IMP = D.imports || []; const LAST = IMP[IMP.length - 1] || {};
  const diff = k => (IMP.length > 1 && LAST.before) ? LAST.after[k] - LAST.before[k] : 0;
  const diffTxt = (k, u) => { const d = diff(k); return d ? `<span class="delta">前回の取り込みから ${d > 0 ? "+" : "−"}${Math.abs(d)}${u}</span>` : ""; };
  const ORDER = { "未提出": 0, "不備": 1, "確認待ち": 2, "確認完了": 3 };

  // ---------- 事業所の掲示板 ----------
  function dashboard() {
    const dots = D.people.slice().sort((a, b) => ORDER[label(a)] - ORDER[label(b)]).reverse();
    const nWait = D.people.filter(p => label(p) === "確認待ち").length, nDone = D.people.filter(p => label(p) === "確認完了").length;
    main.innerHTML = head("事業所の掲示板", `<span>名簿 ${C.roster}名・4事業所 × 届いた報告書 ${C.submitted}件を突き合わせた結果</span><span>最終取り込み ${esc(D.ranAt)}（${IMP.length}回目）</span>`,
      `<a class="btn" href="#import">${ICON.up}報告書を取り込む</a>${XL}`) + `
    <section class="summary">
      <div class="sum"><div class="k">届いた<span class="muted-t">（未提出以外の全員）</span></div><div class="v" data-kpi="submitted">${C.submitted}<small>/ ${C.roster}名</small></div>
        <div class="meter">${dots.map(p => `<i class="${dotCls(p)}"></i>`).join("")}</div>
        <div class="d">確認完了 <b>${nDone}</b>・確認待ち <b>${nWait}</b>・不備 <b>${C.defect}</b></div></div>
      <div class="sum mis"><div class="k">未提出<a class="link" href="#letters">督促文へ</a></div><div class="v" data-kpi="missing">${C.missing}<small>名</small></div><div class="d">${diffTxt("missing", "名") || "報告書がまだ届いていない職員"}</div></div>
      <div class="sum def"><div class="k">記入の不備<a class="link" href="#review">確認へ</a></div><div class="v" data-kpi="defect">${C.defect}<small>件</small></div><div class="d">${diffTxt("defect", "件") || "受講日・所要時間の空欄"}</div></div>
      <div class="sum wait"><div class="k">確認待ち<a class="link" href="#review">確認へ</a></div><div class="v" id="aiwait">${nWait}<small>件</small></div><div class="d">AIが読んだ <b data-kpi="ai">${C.ai}</b>件のうち、担当者がまだ見ていない物</div></div>
    </section>
    <div class="filters" id="filters"></div>
    <div id="board"></div>`;
    const F = [["すべて", D.people.length], ["未提出", C.missing], ["不備", C.defect], ["確認待ち", nWait], ["確認完了", nDone], ["AI読み取り", C.ai]];
    const fl = $("#filters");
    fl.innerHTML = F.map(([k, n]) => `<button data-filter="${k}" class="${state.filter === k ? "on" : ""}">${k}<b>${n}</b></button>`).join("")
      + `<span class="hint">カードは「未提出 → 不備 → 確認待ち → 確認完了」の順。対応が要る人が上に来ます</span>`;
    fl.onclick = e => { const b = e.target.closest("button"); if (!b) return; state.filter = b.dataset.filter; fl.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); board(); };
    board();
  }
  function card(p) {
    const fld = p.fields || {};
    const ai = p.how.includes("AI");
    const cls = p.status === "未提出" ? "mis" : p.status === "不備" ? "def" : "ok";
    const needs = ai || p.status === "不備";
    const act = p.status === "未提出" ? `<a class="link" href="#letters" data-office="${esc(p.office)}">督促文の下書き</a>`
      : needs ? `<a class="link" href="#review" data-id="${p.id}">${state.confirmed[p.id] ? "確認完了" : "原本と見比べる"}</a>` : "";
    const line = p.status === "未提出" ? "" : `<div class="line">${esc(fld["研修名"])}${fld["受講日"] ? "・" + fmtDate(fld["受講日"]) : ""}${fld["所要時間"] ? "・" + esc(fld["所要時間"]) : ""}</div>`;
    const prob = p.problems.length ? `<div class="prob">${esc(p.problems.join("・"))}</div>` : "";
    const re = p.import > 1 ? `<div class="re">${p.import}回目の取り込みで受付</div>` : (p.decision === "差し戻し" ? `<div class="re">差し戻し済み（督促文へ）</div>` : "");
    const foot = (act || ai) ? `<div class="act">${ai ? howTag(p) : `<span></span>`}${act}</div>` : "";
    return `<div class="card ${cls}${p.import > 1 ? " new" : ""}" data-person="${p.id}"><div class="top"><span class="who">${esc(p.name)}<small>${p.id}</small></span>${stLabel(p)}</div>${line}${prob}${re}${foot}</div>`;
  }
  function board() {
    const f = state.filter;
    const hit = p => f === "すべて" || (f === "AI読み取り" ? p.how.includes("AI") : label(p) === f);
    $("#board").innerHTML = D.offices.map(o => {
      const mem = D.people.filter(p => p.office === o.name).sort((a, b) => ORDER[label(a)] - ORDER[label(b)]);
      const list = mem.filter(hit);
      const need = o.missing || o.defect;
      return `<section class="col"><div class="col-head"><div class="nm">${esc(o.name)}<span class="rate">届いた ${o.done + o.defect}／${o.total}名</span></div>
        <div class="kind">${KIND[o.name] || ""}</div>
        <div class="dots">${mem.map(p => `<i class="${dotCls(p)}" title="${esc(p.name)}"></i>`).join("")}</div>
        <div class="foot"><span>${o.missing ? `未提出 <b>${o.missing}</b>名` : "未提出なし"}${o.defect ? `・不備 <b>${o.defect}</b>件` : ""}</span>
        ${need ? `<a class="link" href="#letters" data-office="${esc(o.name)}">督促文</a>` : `<span class="muted-t">対応なし</span>`}</div></div>
        <div class="cards">${list.length ? list.map(card).join("") : `<div class="none">この絞り込みに当てはまる職員はいません</div>`}</div></section>`;
    }).join("");
    main.querySelectorAll("[data-id]").forEach(a => a.onclick = () => { state.reviewId = a.dataset.id; });
    main.querySelectorAll("[data-office]").forEach(a => a.onclick = () => { state.letter = D.letters.findIndex(l => l.office === a.dataset.office); });
  }

  // ---------- 読み取りの確認（原本と読み取り結果を並べる） ----------
  function review() {
    if (!state.reviewId || !queue.find(p => p.id === state.reviewId)) state.reviewId = (queue.find(p => p.how.includes("AI") && !state.confirmed[p.id]) || queue.find(p => !state.confirmed[p.id]) || queue[0]).id;
    const p = queue.find(x => x.id === state.reviewId);
    const kindName = f => ({ S009: "複合機でスキャン", S015: "スマホで撮影", S021: "FAXで受信" })[f] || "";
    const isAI = p.how.includes("AI");
    const left = queue.filter(q => !state.confirmed[q.id]).length;
    main.innerHTML = head("読み取りの確認", `<span>AIが読んだ報告書と、記入に不備がある報告書を、原本と並べて確かめます</span>`,
      `<span class="muted-t" style="font-size:14px">残り <b style="color:var(--ink);font-size:18px">${left}</b> ／ ${queue.length}件</span>`) + `
    <div class="review">
      <div class="queue"><h3>原本と見比べる報告書<span>${queue.length}件</span></h3>
        ${queue.map(q => {
          const ai = q.how.includes("AI");
          const why = q.problems.length ? q.problems.join("・") : "AIが読み取り。原本と見比べてください";
          return `<button class="qi ${q.id === p.id ? "on" : ""}" data-q="${q.id}"><div class="n">${esc(q.name)}${stLabel(q)}</div>
          <div class="f">${esc(q.file)}・${ai ? "画像（AIが読み取り）" : "文字入りPDF"}</div><div class="why ${q.problems.length ? "" : "okk"}">${esc(why)}</div></button>`;
        }).join("")}
      </div>
      <div class="viewer"><div class="vbar"><span><b>${esc(p.file)}</b>　${isAI ? esc(kindName(p.id)) + "の画像だけのPDF" : "パソコンで記入したPDF"}</span><span>1 / 1ページ</span></div>
        <div id="review-page"><img src="${esc(p.page)}" alt="報告書の原本"></div></div>
      <div class="fields"><h3>読み取った項目<span>${isAI ? `<span class="how"><span class="ai">AI</span>AIが画像を読み取り</span>` : `<span class="how"><span class="tx">文字</span>PDFの文字</span>`}</span></h3>
        ${["氏名", "事業所", "研修名", "受講日", "所要時間"].map(k => {
          const v = p.fields[k]; const unsure = (p.unsure || []).includes(k);
          return `<div class="fld ${v ? (isAI ? "ai" : "") : "blank"}"><label><span>${k}${k === "受講日" || k === "所要時間" ? "（必須）" : ""}</span><span>${v ? (isAI ? "AIが読み取り" : "文字から取得") : ""}</span></label>
            <div class="val">${v ? esc(v) : "空欄（記入がありません）"}</div>
            ${!v ? `<div class="note">${k}が空欄です。本人に記入を依頼してください</div>` : unsure ? `<div class="note">読みにくい箇所があります。原本で確かめてください</div>` : ""}</div>`;
        }).join("")}
        <div class="fld"><label><span>名簿との照合</span></label><div class="val">${esc(p.id)} ${esc(p.name)}（${esc(p.office)}）と一致</div></div>
        <div class="notice">AIは読み取りと空欄の指摘までを行います。確定・差し戻しは担当者が判断します。</div>
        ${state.confirmed[p.id] ? `<div class="saved">${ICON.ok}確認完了${p.decidedAt ? `（${esc(p.decidedAt)} に保存）` : ""}</div>` : ""}
        <div class="btns"><a class="btn" href="#letters" id="return" data-office="${esc(p.office)}">${ICON.back}差し戻す（督促へ）</a><button class="btn primary" id="confirm">${ICON.ok}${state.confirmed[p.id] ? "確認完了" : "この内容で確定"}</button></div>
        <div class="savehint">${LIVE ? "押すと保存され、開き直しても残ります" : "見本表示のため、押しても保存されません"}</div>
      </div>
    </div>`;
    main.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { state.reviewId = b.dataset.q; review(); });
    main.querySelectorAll("[data-office]").forEach(a => a.onclick = () => { state.letter = D.letters.findIndex(l => l.office === a.dataset.office); });
    $("#confirm").onclick = () => {
      const next = queue.find(q => q.id !== p.id && !state.confirmed[q.id]);
      if (LIVE) { post("api/decide", { id: p.id, action: "確定" }).then(() => { state.reviewId = (next || p).id; reloadWith(`${p.name}さんの報告書を確定し、保存しました`); }).catch(e => toast(e.message)); return; }
      state.confirmed[p.id] = true; toast(`${p.name}さんの報告書を確定しました（見本表示のため保存はされません）`);
      if (next) state.reviewId = next.id; review();
    };
    $("#return").onclick = e => {
      state.letter = D.letters.findIndex(l => l.office === p.office);
      if (LIVE) { e.preventDefault(); post("api/decide", { id: p.id, action: "差し戻し" }).then(() => reloadWith(`${p.name}さんを差し戻しにして保存しました。督促文を確かめてください`, "#letters?" + encodeURIComponent(p.office))).catch(er => toast(er.message)); }
    };
  }

  // ---------- 督促文の下書き ----------
  function letters() {
    const qo = decodeURIComponent((location.hash.split("?")[1] || ""));
    if (qo && D.letters.some(l => l.office === qo)) state.letter = D.letters.findIndex(l => l.office === qo);
    if (state.letter < 0 || state.letter >= D.letters.length) state.letter = 0;
    const L = D.letters[state.letter];
    const ppl = L.names.map(n => D.people.find(p => p.name === n));
    main.innerHTML = head("督促文の下書き", `<span>未提出・不備のある事業所ごとに、AIが下書きを作りました（${D.letters.length}通）</span>`,
      `${XL}`) + `
    <div class="letters">
      <div class="lq"><div class="queue"><h3>宛先の事業所<span>${D.letters.length}通</span></h3>
        ${D.letters.map((l, i) => {
          const ps = l.names.map(n => D.people.find(p => p.name === n));
          const mis = ps.filter(p => p.status === "未提出").length, def = ps.length - mis;
          return `<button class="qi ${i === state.letter ? "on" : ""}" data-letter="${i}"><div class="n">${esc(l.office)} <small>${KIND[l.office] || ""}</small></div>
          <div class="why">${mis ? `未提出 ${mis}名` : ""}${mis && def ? "・" : ""}${def ? `不備 ${def}件` : ""}</div></button>`;
        }).join("")}</div></div>
      <div class="doc">
        <div class="to">宛先 ${L.to.map(t => `<span class="chip">${esc(t)}</span>`).join("")}<span style="margin-left:auto">差出人 本部 研修担当</span></div>
        <div class="subj">【ご確認のお願い】研修受講報告書の提出について（${esc(L.office)}）</div>
        <pre>${esc(L.body)}</pre>
        <div class="split"><div><b>AIがやったこと</b>未提出・不備の職員を拾い、事業所ごとに文面を組み立て</div><div><b>人が判断すること</b>内容を確かめて、送るかどうかを決める（このデモは送信しません）</div></div>
        <div class="btns"><button class="btn" id="copy">${ICON.copy}文面をコピー</button><span class="hint">対象：${ppl.map(p => `${esc(p.name)}（${p.status}）`).join("、")}</span></div>
      </div>
    </div>`;
    main.querySelectorAll("[data-letter]").forEach(b => b.onclick = () => { state.letter = +b.dataset.letter; letters(); });
    $("#copy").onclick = () => { try { navigator.clipboard.writeText(L.body).catch(() => { }); } catch (e) { } toast("文面をコピーしました（送信はしていません）"); };
  }

  // ---------- 報告書の取り込み（1回目の取り込みの記録を再生） ----------
  let timers = [];
  function importer(play) {
    timers.forEach(clearTimeout); timers = [];
    const L = D.log;
    const sp = /x=(\d+)/.exec(location.hash); const speed = sp ? +sp[1] : 2;
    main.innerHTML = head("報告書の取り込み", `<span>届いたPDFをまとめて入れると、文字入りのPDFはそのまま、画像だけのPDFはAIが読み取ります</span>`,
      `<a class="btn primary" href="#dashboard">掲示板を見る</a>`) + `${inboxPanel()}${historyPanel()}
    <div class="drop"><div class="ic">${ICON.up}</div><div class="t"><b>1回目の取り込み：研修受講報告書 ${L.length}件</b><span>メール添付・スキャン・スマホ写真・FAX が混ざったまま入れられます</span></div>
      <div class="prog"><div class="pl"><span id="pl-t">読み取り</span><b id="pl-n">0 / ${L.length}</b></div><div class="bar"><i id="pl-bar" style="width:0%"></i></div></div></div>
    
    <section class="panel"><div class="panel-head"><h2>1回目に取り込んだファイル（${L.length}件）</h2><span class="replay" id="replay">${play ? `1回目の取り込みの記録を${speed}倍速で再生しています` : `${esc((IMP[0] || {}).at || "")}・全体 ${D.totalSec}秒（実測）`}</span></div>
      <div class="table-wrap"><table id="files"><thead><tr><th></th><th>ファイル</th><th>種類</th><th>読み取り方法</th><th>読み取った氏名</th><th>かかった時間</th><th>状態</th></tr></thead><tbody>
      ${L.map((l, i) => {
        const ai = l.how.includes("AI");
        return `<tr data-i="${i}"><td><img class="thumb" src="pages/${l.file.replace(".pdf", ".png")}" alt=""></td><td class="name">${esc(l.file)}</td>
        <td class="kindtag">${ai ? "画像だけのPDF" : "文字入りPDF"}</td><td>${ai ? `<span class="how"><span class="ai">AI</span>AIが画像を読む</span>` : `<span class="how"><span class="tx">文字</span>PDFの文字を取得</span>`}</td>
        <td class="nm">${play ? `<span class="muted">—</span>` : esc(l.name)}</td><td class="sec num">${play ? "" : (l.sec < 0.1 ? "0.1秒未満" : l.sec + "秒")}</td>
        <td class="stc">${play ? `<span class="ist">待機中</span>` : `<span class="ist fin">完了</span>`}</td></tr>`;
      }).join("")}</tbody></table></div></section>`;
    bindInbox();
    if (!play) { $("#pl-n").textContent = `${L.length} / ${L.length}`; $("#pl-bar").style.width = "100%"; $("#pl-t").textContent = "完了"; return; }
    // 再生：文字のPDFは順にすぐ終わり、画像のPDFは3件同時にAIが読む（実測の秒数を2倍速で）
    let done = 0; const tick = () => { done++; $("#pl-n").textContent = `${done} / ${L.length}`; $("#pl-bar").style.width = (done / L.length * 100) + "%"; if (done === L.length) { $("#pl-t").textContent = "完了"; $("#replay").textContent = `完了：全体 ${D.totalSec}秒（実測）`; } };
    const fin = (i) => { const tr = main.querySelector(`tr[data-i="${i}"]`); if (!tr) return; const l = L[i];
      tr.querySelector(".nm").textContent = l.name; tr.querySelector(".sec").textContent = l.sec < 0.1 ? "0.1秒未満" : l.sec + "秒";
      tr.querySelector(".stc").innerHTML = `<span class="ist fin">完了</span>`; tr.classList.add("hl"); tick(); };
    const run = (i) => { const tr = main.querySelector(`tr[data-i="${i}"]`); if (tr) tr.querySelector(".stc").innerHTML = `<span class="ist run">${L[i].how.includes("AI") ? "AIが読み取り中" : "読み取り中"}</span>`; };
    let t = 400; const aiIdx = [];
    L.forEach((l, i) => { if (l.how.includes("AI")) { aiIdx.push(i); return; } timers.push(setTimeout(() => run(i), t)); timers.push(setTimeout(() => fin(i), t + 120)); t += 150; });
    const aiStart = 400;
    aiIdx.forEach(i => { timers.push(setTimeout(() => run(i), aiStart + 60)); timers.push(setTimeout(() => fin(i), aiStart + L[i].sec * 1000 / speed)); });
  }

  // ---------- 再提出の取り込み（受付フォルダに後から届いた報告書） ----------
  function inboxPanel() {
    const box = D.inbox || [];
    return `<section class="inbox"><div class="ib-head"><div><h2>受付フォルダに新しく届いた報告書</h2>
      <div class="sub">前回の取り込みの後に届いた物です。不備の書き直しや、未提出だった人の提出が入ります</div></div>
      ${box.length ? `<button class="btn primary" id="reimport" ${LIVE ? "" : "disabled"}>${ICON.up}${box.length}件を取り込む</button>` : ""}</div>
      ${box.length ? `<ul class="ib-list">${box.map(f => `<li data-inbox="${esc(f.file)}"><span class="pdf">PDF</span>${esc(f.file)}</li>`).join("")}</ul>`
        : `<div class="ib-empty">新しく届いた報告書はありません</div>`}
      ${box.length && !LIVE ? `<div class="savehint">見本表示のため取り込めません（保存できる形で開いた時に動きます）</div>` : ""}</section>`;
  }
  function bindInbox() {
    const b = $("#reimport"); if (!b || !LIVE) return;
    b.onclick = () => {
      b.disabled = true; b.textContent = "読み取り中…";
      post("api/import").then(j => {
        const i = j.import; const m = `${i.files.length}件を取り込みました：未提出 ${i.before.missing}→${i.after.missing}名・不備 ${i.before.defect}→${i.after.defect}件`;
        reloadWith(m, "#dashboard");
      }).catch(e => { toast(e.message); b.disabled = false; });
    };
    const r = $("#resetdemo"); if (r) r.onclick = () => post("api/reset").then(() => reloadWith("1回目の取り込み直後の状態に戻しました", "#import"));
  }
  function historyPanel() {
    return `<section class="hist"><h2>取り込みの記録</h2><ol>${IMP.map(i => `<li><b>${esc(i.label)}</b><span>${esc(i.at)}</span><span>${i.files.length}件</span>
      <span>${i.before ? `未提出 ${i.before.missing}→<b>${i.after.missing}</b>名・不備 ${i.before.defect}→<b>${i.after.defect}</b>件` : `未提出 <b>${i.after.missing}</b>名・不備 <b>${i.after.defect}</b>件`}</span>
      ${i.no > 1 ? `<span class="files">${i.files.map(f => esc(f.name) + (f.replaced ? "（書き直し）" : "（初めての提出）")).join("、")}</span>` : ""}</li>`).join("")}</ol>
      ${LIVE && IMP.length > 1 ? `<button class="link" id="resetdemo">デモを1回目の直後に戻す</button>` : ""}</section>`;
  }

  // ---------- 画面の切り替え ----------
  function route() {
    const h = (location.hash || "#dashboard").slice(1);
    const [page, q] = h.split("?");
    document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === page));
    if (page !== "import") { timers.forEach(clearTimeout); timers = []; }
    if (page === "review") review();
    else if (page === "letters") letters();
    else if (page === "import") importer(!!q && q.startsWith("play"));
    else dashboard();
    main.scrollTop = 0;
  }
  window.addEventListener("hashchange", route);
  route();
})();
