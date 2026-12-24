// LPの小さな動き：ヘッダーの影・スマホメニュー・料金の切り替え・スクロールで少しだけ出す
(function () {
  document.documentElement.classList.add('js');

  var gh = document.querySelector('.gh');
  var onScroll = function () { gh.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // スマホメニュー
  var menu = document.querySelector('.menu');
  var nav = document.getElementById('gnav');
  if (menu && nav) {
    menu.addEventListener('click', function () {
      var open = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
    });
  }

  // 料金：月払い／年払い
  var bills = document.querySelectorAll('.bill button');
  bills.forEach(function (b) {
    b.addEventListener('click', function () {
      var mode = b.dataset.bill;
      bills.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      document.querySelectorAll('[data-m][data-y]').forEach(function (el) { el.textContent = el.dataset[mode]; });
    });
  });

  // スクロールで少しだけ出す（動きを減らす設定の人には何もしない）
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  items.forEach(function (el) { io.observe(el); });
})();
