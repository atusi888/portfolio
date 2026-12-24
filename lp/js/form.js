// 段階式の問い合わせフォーム
// ・その場でのエラー表示（離れた時に確かめ、エラーが出た後は打つたびに確かめ直す）
// ・送信前の確認 → 完了画面（見本なので、どこにも送らない）
(function () {
  'use strict';
  var form = document.getElementById('cform');
  var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));
  var btnNext = document.getElementById('b-next');
  var btnBack = document.getElementById('b-back');
  var btnSend = document.getElementById('b-send');
  var sum = document.getElementById('sum');
  var cur = 1;
  var touched = {};
  var DRAFT_KEY = 'sekimaru-contact-draft';

  var TYPE_LABEL = { doc: '資料をもらう', demo: 'デモを予約する', consult: '料金・導入の相談' };
  var STEP_NAMES = { 1: 'ご用件', 2: '会社のこと', 3: 'ご連絡先' };
  var FIELDS = { 1: ['type', 'date', 'slot'], 2: ['company', 'industry', 'size', 'zip', 'address'], 3: ['name', 'kana', 'email', 'tel', 'message', 'agree'] };
  var LABELS = { type: 'ご用件', date: '第1希望の日', slot: '時間帯', company: '会社名・屋号', industry: '工事の種類', size: '従業員数', zip: '郵便番号', address: '住所', name: 'お名前', kana: 'ふりがな', email: 'メールアドレス', tel: '電話番号', message: 'ご質問・ご要望', agree: 'プライバシーポリシーへの同意' };

  // ---------- 値の取り出しと整え ----------
  function el(name) { return form.elements[name]; }
  function val(name) {
    var e = el(name);
    if (!e) return '';
    if (e instanceof RadioNodeList) { return e.value || ''; }
    if (e.type === 'checkbox') return e.checked ? e.value : '';
    return (e.value || '').trim();
  }
  function pains() { return Array.prototype.slice.call(form.querySelectorAll('input[name=pains]:checked')).map(function (x) { return x.value; }); }
  function toHalf(s) { return s.replace(/[０-９Ａ-Ｚａ-ｚ＠．－ー―‐]/g, function (c) { if (c === 'ー' || c === '―' || c === '‐' || c === '－') return '-'; return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }); }
  function isDemo() { return val('type') === 'demo'; }

  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nextBizDay() { var d = new Date(); d.setHours(0, 0, 0, 0); do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0 || d.getDay() === 6); return d; }
  var minDate = nextBizDay();
  var maxDate = new Date(minDate); maxDate.setDate(maxDate.getDate() + 60);
  el('date').min = ymd(minDate); el('date').max = ymd(maxDate);

  // ---------- 決まり（エラー文は「何をどう直すか」まで書く） ----------
  var EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/;
  var rules = {
    type: function (v) { return v ? '' : 'ご用件を1つ選んでください'; },
    date: function (v) {
      if (!isDemo()) return '';
      if (!v) return 'デモの第1希望の日を選んでください';
      var d = new Date(v + 'T00:00:00');
      if (isNaN(d)) return '日付の形で入力してください（例：2026-11-04）';
      if (d.getDay() === 0 || d.getDay() === 6) return '土日は選べません。平日を選んでください';
      if (d < minDate) return '翌営業日（' + (minDate.getMonth() + 1) + '月' + minDate.getDate() + '日）以降を選んでください';
      if (d > maxDate) return '60日先までの日を選んでください';
      return '';
    },
    slot: function (v) { return !isDemo() || v ? '' : '時間帯を選んでください'; },
    company: function (v) { if (!v) return '会社名か屋号を入力してください（例：株式会社しらかわ設備）'; if (v.length > 60) return '60文字以内で入力してください'; return ''; },
    industry: function (v) { return v ? '' : '工事の種類を選んでください。当てはまらない時は「その他の工事業」を'; },
    size: function (v) { return v ? '' : '従業員数を選んでください'; },
    zip: function (v) { v = toHalf(v).replace(/[^0-9]/g, ''); if (!v) return '郵便番号を入力してください（例：390-0811）'; if (v.length !== 7) return '郵便番号は7けたの数字で入力してください（いま' + v.length + 'けた）'; return ''; },
    address: function (v) { return v ? '' : '都道府県と市区町村を入力してください（例：長野県松本市中央）'; },
    name: function (v) { return v ? '' : 'お名前を入力してください（例：白川 太郎）'; },
    kana: function (v) { if (!v) return ''; return /^[ぁ-んー\s　]+$/.test(v) ? '' : 'ふりがなは、ひらがなで入力してください（例：しらかわ たろう）'; },
    email: function (v) { v = toHalf(v); if (!v) return 'メールアドレスを入力してください'; if (!EMAIL_RE.test(v)) return v.indexOf('@') < 0 ? '「@」が入っていません（例：taro@shirakawa-setsubi.example）' : 'メールアドレスの形を確かめてください（例：taro@shirakawa-setsubi.example）'; return ''; },
    tel: function (v) { var d = toHalf(v).replace(/[^0-9]/g, ''); if (!d) return isDemo() ? 'デモの日に連絡できる電話番号を入力してください' : ''; if (!/^0\d{9,10}$/.test(d)) return '電話番号は0から始まる10〜11けたで入力してください（例：0263-00-0000）'; return ''; },
    message: function (v) { return v.length > 500 ? '500文字以内にしてください（いま' + v.length + '文字）' : ''; },
    agree: function (v) { return v ? '' : '送信には、プライバシーポリシーへの同意が必要です'; }
  };

  function fldBox(name) { return form.querySelector('.fld[data-f="' + name + '"]'); }
  function check(name, show) {
    var msg = rules[name] ? rules[name](val(name)) : '';
    var box = fldBox(name);
    if (!box) return !msg;
    var err = box.querySelector('.err');
    if (show) {
      box.classList.toggle('bad', !!msg);
      if (err) err.textContent = msg;
      var hasVal = !!val(name);
      box.classList.toggle('ok', !msg && hasVal && name !== 'agree' && name !== 'type' && name !== 'size');
      var inputs = box.querySelectorAll('input, select, textarea');
      inputs.forEach(function (i) { if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
    }
    return !msg;
  }

  // 離れた時に確かめる。エラーが出ている項目は、打つたびに確かめ直す（直ったらすぐ消える）
  form.addEventListener('focusout', function (e) {
    var n = e.target.name; if (!n || !rules[n]) return;
    if (n === 'zip' || n === 'tel' || n === 'email') { e.target.value = toHalf(e.target.value).trim(); }
    if (val(n) || touched[n]) { touched[n] = true; check(n, true); }
    if (n === 'email') suggestEmail();
  });
  form.addEventListener('input', function (e) {
    var n = e.target.name;
    if (n && rules[n]) { var box = fldBox(n); if (touched[n] || (box && box.classList.contains('bad'))) check(n, true); }
    if (n === 'message') counter();
    if (n === 'zip') zipInput();
    saveDraft();
  });
  form.addEventListener('change', function (e) {
    var n = e.target.name;
    if (n === 'type') { touched.type = true; check('type', true); applyType(); }
    if (n === 'size' || n === 'industry' || n === 'slot' || n === 'date' || n === 'agree') { touched[n] = true; check(n, true); }
    saveDraft();
  });

  // メールのよくある打ち間違い
  var TYPO = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gamil.com': 'gmail.com', 'yahoo.co.j': 'yahoo.co.jp', 'yahoo.cojp': 'yahoo.co.jp', 'yaho.co.jp': 'yahoo.co.jp', 'icloud.co': 'icloud.com', 'docomo.ne.j': 'docomo.ne.jp', 'ezweb.ne.j': 'ezweb.ne.jp' };
  var sug = document.getElementById('sug-email');
  function suggestEmail() {
    var v = toHalf(val('email')); var at = v.lastIndexOf('@');
    if (at < 0) { sug.hidden = true; return; }
    var dom = v.slice(at + 1).toLowerCase(); var fix = TYPO[dom];
    if (!fix) { sug.hidden = true; return; }
    var fixed = v.slice(0, at + 1) + fix;
    sug.innerHTML = '';
    sug.appendChild(document.createTextNode('もしかして ' + fixed + ' ですか？'));
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'これに直す';
    b.addEventListener('click', function () { el('email').value = fixed; sug.hidden = true; touched.email = true; check('email', true); saveDraft(); });
    sug.appendChild(b); sug.hidden = false;
    fldBox('email').classList.remove('ok');
  }

  function counter() {
    var n = el('message').value.length; var c = document.getElementById('cnt-message');
    c.textContent = n + '／500文字'; c.classList.toggle('over', n > 500);
  }

  // ---------- 郵便番号 → 住所 ----------
  var zipSt = document.getElementById('zip-st');
  var lastZip = '';
  function zipStatus(text, cls) { zipSt.textContent = text; zipSt.className = 'zip-st' + (cls ? ' ' + cls : ''); }
  function zipInput() {
    var d = toHalf(el('zip').value).replace(/[^0-9]/g, '');
    if (d.length !== 7) { if (!d.length) zipStatus(''); return; }
    if (d === lastZip) return;
    lastZip = d;
    zipStatus('見本では自動入力を止めています。住所を直接入力してください', 'ng');
  }

  // ---------- 用件で変わる所 ----------
  var side = document.querySelector('.cf-side');
  var SIDE = {
    doc: { k: '資料請求', h: '工務店・設備工事の見積が<br>どう変わるか、3分でわかる資料です。' },
    demo: { k: '無料デモの予約', h: '御社の見積書1枚で、<br>30分のデモをお見せします。' },
    consult: { k: '料金・導入のご相談', h: '料金や導入のこと、<br>メールでお答えします。' }
  };
  function applyType() {
    var t = val('type') || 'doc';
    document.getElementById('demo-box').hidden = t !== 'demo';
    document.getElementById('tel-opt').hidden = t === 'demo';
    document.getElementById('tel-req').hidden = t !== 'demo';
    var s = SIDE[t];
    document.getElementById('side-k').textContent = s.k;
    document.getElementById('side-h').innerHTML = s.h;
    side.classList.toggle('is-demo', t === 'demo');
    if (t !== 'demo') { ['date', 'slot'].forEach(function (n) { var b = fldBox(n); b.classList.remove('bad', 'ok'); }); }
    if (touched.tel) check('tel', true);
  }

  // ---------- 段の切り替え ----------
  var prog = document.getElementById('prog');
  var REMAIN = { 1: 'あと約1分', 2: 'あと約40秒', 3: 'あと約20秒', 4: '最後に内容を確かめてください' };
  function show(n, focus) {
    cur = n;
    steps.forEach(function (s) { s.hidden = Number(s.dataset.step) !== n; });
    btnBack.hidden = n === 1;
    btnNext.hidden = n === 4;
    btnSend.hidden = n !== 4;
    btnNext.firstChild.textContent = n === 3 ? '入力内容を確認する' : '次へ進む';
    prog.querySelectorAll('li').forEach(function (li) {
      var s = Number(li.dataset.s);
      li.classList.toggle('cur', s === n); li.classList.toggle('done', s < n);
      if (s === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    document.getElementById('prog-fill').style.width = ((n - 1) / 3 * 100) + '%';
    document.getElementById('prog-t').textContent = (n <= 3 ? 'ステップ' + n + '／3　' : '確認　') + REMAIN[n];
    hideSummary();
    if (n === 4) buildConfirm();
    if (focus) {
      var top = document.getElementById('cf-top');
      var y = top.getBoundingClientRect().top + window.scrollY - 90;
      if (window.scrollY > y) window.scrollTo(0, y);
      document.getElementById('form-h').focus({ preventScroll: true });
    }
  }
  function hideSummary() { sum.hidden = true; }
  function validateStep(n) {
    var bad = [];
    FIELDS[n].forEach(function (f) { touched[f] = true; if (!check(f, true)) bad.push(f); });
    if (bad.length) {
      var ul = sum.querySelector('ul'); ul.innerHTML = '';
      bad.forEach(function (f) {
        var li = document.createElement('li'); var a = document.createElement('a');
        a.href = '#'; a.textContent = LABELS[f] + '：' + rules[f](val(f));
        a.addEventListener('click', function (e) { e.preventDefault(); focusField(f); });
        li.appendChild(a); ul.appendChild(li);
      });
      sum.hidden = false;
      focusField(bad[0]);
    }
    return !bad.length;
  }
  function focusField(f) {
    var box = fldBox(f); if (!box) return;
    var i = box.querySelector('input:not([type=hidden]), select, textarea');
    box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (i) i.focus({ preventScroll: true });
  }
  btnNext.addEventListener('click', function () { if (validateStep(cur)) show(cur + 1, true); });
  btnBack.addEventListener('click', function () { show(cur - 1, true); });

  // ---------- 確認画面 ----------
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function data() {
    return {
      type: val('type'), date: isDemo() ? val('date') : '', slot: isDemo() ? val('slot') : '', pains: pains(),
      company: val('company'), industry: val('industry'), size: val('size'),
      zip: toHalf(val('zip')).replace(/[^0-9]/g, '').replace(/^(\d{3})(\d{4})$/, '$1-$2'), address: val('address'), address2: val('address2'),
      name: val('name'), kana: val('kana'), email: toHalf(val('email')), tel: toHalf(val('tel')), message: val('message'),
      agree: !!val('agree'), website: val('website'), plan: new URLSearchParams(location.search).get('plan') || ''
    };
  }
  function fmtDate(v) { if (!v) return ''; var d = new Date(v + 'T00:00:00'); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + '日月火水木金土'[d.getDay()] + '）'; }
  function buildConfirm() {
    var d = data();
    var groups = [
      [1, [['ご用件', TYPE_LABEL[d.type]], d.type === 'demo' ? ['希望日時', fmtDate(d.date) + '　' + d.slot] : null, ['困っていること', d.pains.join('、')]]],
      [2, [['会社名・屋号', d.company], ['工事の種類', d.industry], ['従業員数', d.size], ['住所', (d.zip ? '〒' + d.zip + '\n' : '') + d.address + (d.address2 ? ' ' + d.address2 : '')]]],
      [3, [['お名前', d.name + (d.kana ? '（' + d.kana + '）' : '')], ['メールアドレス', d.email], ['電話番号', d.tel], ['ご質問・ご要望', d.message]]]
    ];
    var html = '';
    groups.forEach(function (g) {
      html += '<section class="cfm"><div class="cfm-h"><b>' + g[0] + '. ' + STEP_NAMES[g[0]] + '</b><button type="button" data-go="' + g[0] + '">修正する</button></div><dl>';
      g[1].forEach(function (r) { if (!r) return; html += '<div><dt>' + r[0] + '</dt><dd' + (r[1] ? '' : ' class="empty"') + '>' + (r[1] ? esc(r[1]) : '未入力') + '</dd></div>'; });
      html += '</dl></section>';
    });
    var box = document.getElementById('confirm-list');
    box.innerHTML = html;
    box.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { show(Number(b.dataset.go), true); }); });
  }

  // ---------- 送信 ----------
  var sendErr = document.getElementById('send-err');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (cur !== 4) { btnNext.click(); return; }
    for (var s = 1; s <= 3; s++) { if (!validateStep(s)) { show(s, true); validateStep(s); return; } }
    btnSend.disabled = true; btnSend.textContent = '送信しています…';
    sendErr.hidden = true;
    new Promise(function (ok) { setTimeout(function () { ok({ ok: true, json: function () { return Promise.resolve({ ok: true, id: 'SAMPLE-0001' }); } }); }, 600); })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.ok) throw new Error((res.j && res.j.message) || '送信できませんでした');
        done(res.j.id);
      })
      .catch(function (err) {
        sendErr.textContent = '送信できませんでした。通信の状態を確かめて、もう一度お試しください。続く場合はお電話（平日9:00〜18:00）でも受け付けます。' + (err && err.message && err.message !== 'Failed to fetch' ? '（' + err.message + '）' : '');
        sendErr.hidden = false;
      })
      .finally(function () { btnSend.disabled = false; btnSend.textContent = 'この内容で送信する'; });
  });

  var NEXT = {
    doc: { h: '資料のお申し込みを受け付けました', lead: 'ご入力のメールアドレスに、資料のダウンロード先をお送りしました。', steps: [['いま', '資料のメールが届きます', '件名「【セキマル】資料をお送りします」。届かない時は迷惑メールのフォルダもご確認ください。'], ['3営業日以内', '担当者から1通だけメールします', '資料で分かりにくかった所がないか伺います。営業の電話はしません。'], ['ご希望の時に', '無料デモ・2週間のお試し', '御社の見積書1枚で、実際の動きをお見せします。']] },
    demo: { h: 'デモのご予約を受け付けました', lead: 'ご希望の日時を担当者が確かめて、確定のご連絡をします。', steps: [['いま', '受付の確認メールが届きます', '件名「【セキマル】デモのご予約を受け付けました」。'], ['1営業日以内', '日時の確定とオンライン会議のURL', 'ご希望が埋まっている時は、近い候補を3つお送りします。'], ['デモの前日まで', '見積書を1枚ご用意ください', 'Excel・PDF・紙の写真のどれでも構いません。それを使って下書きを作ってみせます。']] },
    consult: { h: 'ご相談を受け付けました', lead: '担当者が内容を確かめて、メールでお返事します。', steps: [['いま', '受付の確認メールが届きます', '件名「【セキマル】お問い合わせを受け付けました」。'], ['1営業日以内', '担当者からお返事します', '料金のお見積りが必要な時は、条件を伺ったうえでお送りします。'], ['ご希望の時に', '無料デモ・2週間のお試し', '実際の画面で確かめてから決めていただけます。']] }
  };
  function done(id) {
    var t = val('type') || 'doc'; var n = NEXT[t];
    form.hidden = true; prog.hidden = true;
    document.querySelector('.cf-top').hidden = true;
    document.getElementById('done-h').textContent = n.h;
    document.getElementById('done-id').textContent = id;
    document.getElementById('done-lead').textContent = n.lead + '（' + toHalf(val('email')) + '）';
    var ol = document.getElementById('done-next'); ol.innerHTML = '';
    n.steps.forEach(function (s) { var li = document.createElement('li'); li.innerHTML = '<time>' + s[0] + '</time><b>' + s[1] + '</b><p>' + s[2] + '</p>'; ol.appendChild(li); });
    var dn = document.getElementById('done'); dn.hidden = false;
    clearDraft();
    var y = document.querySelector('.cf-card').getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo(0, Math.max(0, y)); dn.focus({ preventScroll: true });
    document.title = '受付完了｜セキマル';
  }

  // ---------- 入力途中の内容を、このタブの中だけに控える ----------
  function saveDraft() {
    try {
      var d = data(); delete d.agree; delete d.website;
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch (e) { /* 保存できない環境では何もしない */ }
  }
  function clearDraft() { try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {} }
  function restoreDraft() {
    var d; try { d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { d = null; }
    if (!d) return false;
    ['company', 'industry', 'address', 'address2', 'name', 'kana', 'email', 'tel', 'message', 'date', 'slot', 'zip'].forEach(function (k) { if (d[k] && el(k)) el(k).value = d[k]; });
    ['type', 'size'].forEach(function (k) { if (d[k]) { var r = form.querySelector('input[name=' + k + '][value="' + d[k] + '"]'); if (r) r.checked = true; } });
    (d.pains || []).forEach(function (p) { var c = form.querySelector('input[name=pains][value="' + p + '"]'); if (c) c.checked = true; });
    return true;
  }

  // ---------- 始め方 ----------
  var restored = restoreDraft();
  var q = new URLSearchParams(location.search).get('type');
  if (!restored && TYPE_LABEL[q]) { var r = form.querySelector('input[name=type][value="' + q + '"]'); if (r) r.checked = true; }
  applyType(); counter(); show(1, false);
})();
