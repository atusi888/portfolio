/* 予約：二重予約・日曜・電話番号の決まりは、元の仕組みと同じ */
(function () {
  const { store, on, pad } = SAMPLE;
  const M = ["全身調整整体", "肩こり・首まわりケア", "腰痛ケア", "骨盤矯正", "ヘッドケア"];
  const SEED = [[0, "10:00", 0, "佐藤 美咲", "090-5550-0101", "", "visited"], [0, "14:00", 2, "鈴木 健一", "080-5550-0102", "立ち仕事で腰が重いです。", "confirmed"], [0, "16:00", 1, "高橋 由美", "090-5550-0103", "", "cancelled"], [1, "09:00", 3, "田中 大輔", "070-5550-0104", "", "confirmed"], [1, "13:00", 0, "伊藤 さやか", "090-5550-0105", "初めてです。", "confirmed"], [2, "11:00", 4, "渡辺 誠", "080-5550-0106", "", "confirmed"], [3, "15:00", 2, "山本 恵子", "090-5550-0107", "", "cancelled"], [4, "10:00", 1, "中村 拓也", "090-5550-0108", "デスクワークで肩が張ります。", "confirmed"], [6, "09:00", 3, "小林 真由", "080-5550-0109", "", "confirmed"], [7, "14:00", 0, "加藤 洋平", "070-5550-0110", "", "confirmed"], [8, "17:00", 4, "吉田 奈々", "090-5550-0111", "", "confirmed"], [10, "12:00", 2, "松本 隆", "080-5550-0112", "ぎっくり腰の後です。", "visited"]];
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const no = L => { let v; do { v = "R-" + String(Math.floor(Math.random() * 1e6)).padStart(6, "0"); } while (L.some(r => r.no === v)); return v; };
  function seed() {
    const days = [], d = new Date(); d.setHours(0, 0, 0, 0);
    while (days.length < 11) { if (d.getDay() !== 0) days.push(ymd(d)); d.setDate(d.getDate() + 1); }
    const L = [];
    SEED.forEach(([k, time, m, name, tel, note, status], i) => L.push({ id: id(), no: no(L), menu: M[m], date: days[k], time, name, tel, note, status, createdAt: new Date(Date.now() - (40 - i * 3) * 36e5).toISOString() }));
    return L;
  }
  const busy = (L, d, t, not) => L.some(r => r.id !== not && r.date === d && r.time === t && r.status !== "cancelled");
  const get = () => store.get(seed);
  const API = "/api/reservations";
  on("GET", /^\/api\/reservations$/, () => [200, get()]);
  on("POST", /^\/api\/seed$/, () => [200, get()]);
  on("POST", /^\/api\/reservations$/, b => {
    const L = get(), s = k => String(b[k] == null ? "" : b[k]).trim(), f = [];
    if (!M.includes(s("menu"))) f.push("menu");
    const d = new Date(s("date") + "T00:00:00");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s("date")) || isNaN(d) || d.getDay() === 0) f.push("date");
    if (!/^(09|1[0-7]):00$/.test(s("time"))) f.push("time");
    if (!s("name")) f.push("name");
    const n = s("tel").replace(/\D/g, "").length;
    if (!/^[0-9-]+$/.test(s("tel")) || n < 10 || n > 11) f.push("tel");
    if (f.length) return [400, { error: "invalid", fields: f }];
    if (busy(L, s("date"), s("time"))) return [409, { error: "conflict" }];
    const r = { id: id(), no: no(L), menu: s("menu"), date: s("date"), time: s("time"), name: s("name"), tel: s("tel"), note: s("note"), status: "confirmed", createdAt: new Date().toISOString() };
    L.push(r); store.set(L); return [201, r];
  });
  on("PATCH", /^\/api\/reservations\/([^/]+)$/, (b, m) => {
    const L = get(), r = L.find(x => x.id === decodeURIComponent(m[1]));
    if (!r) return [404, { error: "not_found" }];
    if (!["confirmed", "visited", "cancelled"].includes(b.status)) return [400, { error: "invalid", fields: ["status"] }];
    if (r.status === "cancelled" && b.status !== "cancelled" && busy(L, r.date, r.time, r.id)) return [409, { error: "conflict" }];
    r.status = b.status; store.set(L); return [200, r];
  });
})();
