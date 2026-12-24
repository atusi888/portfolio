/* 公開用の見本の中だけで動く「保存の係」。入力はこのブラウザの中だけに残し、外へは何も送らない。 */
(function () {
  const KEY = "sample-" + window.DEMO_NAME;
  let mem = null, box = true;
  try { localStorage.setItem(KEY + "-t", "1"); localStorage.removeItem(KEY + "-t"); } catch (e) { box = false; }
  const store = {
    get(init) {
      if (mem) return mem;
      let s = null;
      if (box) { try { s = localStorage.getItem(KEY); } catch (e) { } }
      else if (String(window.name).startsWith(KEY + ":")) s = window.name.slice(KEY.length + 1);
      try { mem = s ? JSON.parse(s) : null; } catch (e) { mem = null; }
      return mem || (mem = init());
    },
    set(v) {
      mem = v; const s = JSON.stringify(v);
      if (box) { try { localStorage.setItem(KEY, s); } catch (e) { } } else window.name = KEY + ":" + s;
    },
    clear() { mem = null; if (box) { try { localStorage.removeItem(KEY); } catch (e) { } } else window.name = ""; }
  };
  const pad = n => String(n).padStart(2, "0");
  const now = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const real = window.fetch ? window.fetch.bind(window) : null;
  const routes = [];
  window.SAMPLE = {
    store, now, pad,
    on(method, re, fn) { routes.push([method, re, fn]); }
  };
  window.fetch = async function (url, opt) {
    const u = String(url && url.url || url), m = (opt && opt.method || "GET").toUpperCase();
    const p = "/" + u.split("?")[0].replace(/^(\.\/|\/)/, "");
    for (const [mm, re, fn] of routes) {
      const hit = mm === m && p.match(re); if (!hit) continue;
      let body = {}; try { body = JSON.parse(opt && opt.body || "{}"); } catch (e) { }
      const [code, data] = await fn(body, hit);
      return new Response(JSON.stringify(data), { status: code, headers: { "Content-Type": "application/json" } });
    }
    return real(url, opt);
  };
  addEventListener("message", e => {
    if (e.data === "sample-reset") { store.clear(); try { sessionStorage.clear(); } catch (x) { } location.reload(); }
  });
})();
