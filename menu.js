/* Evdek ortak uygulama menüsü: sayim.html, stok-takip.html, prim.html sayfalarında sol altta "Uygulamalar" düğmesi */
(function(){
  if (window.__evdekMenu) return; window.__evdekMenu = true;
  var APPS = [
    { href: "./", ad: "🛒 Satış", alt: "Sipariş hazırlama" },
    { href: "sayim.html", ad: "📦 Stok Sayım", alt: "Sayım programı" },
    { href: "stok-takip.html", ad: "📊 Stok Takip", alt: "Kampanyalar, stok", yonetici: true },
    { href: "prim.html", ad: "🏆 Prim", alt: "Personel primleri", yonetici: true, varsa: true }
  ];
  var sayfa = (location.pathname.split("/").pop() || "index.html");
  var css = document.createElement("style");
  css.textContent =
    "#evdekNav{position:fixed;left:10px;bottom:10px;z-index:2147483000;font:15px -apple-system,system-ui,Segoe UI,Roboto,sans-serif}" +
    "#evdekNav>button{background:#373736;color:#fff;border:0;border-radius:22px;padding:10px 16px;font:inherit;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}" +
    "#evdekNav .m{position:absolute;left:0;bottom:48px;background:#fff;border:1px solid #e3e3df;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18);min-width:220px;padding:6px}" +
    "#evdekNav .m a{display:block;padding:11px 12px;border-radius:8px;color:#2b2b2a;text-decoration:none}" +
    "#evdekNav .m a small{display:block;color:#7b7b77;font-size:12px}" +
    "#evdekNav .m a:hover,#evdekNav .m a.cur{background:#f4f4f4}#evdekNav .m a.cur{font-weight:700}" +
    "#evdekNav .h{display:none}@media print{#evdekNav{display:none}}";
  function kur(){
    document.head.appendChild(css);
    var w = document.createElement("div"); w.id = "evdekNav";
    var b = document.createElement("button"); b.type = "button"; b.textContent = "☰ Uygulamalar";
    var m = document.createElement("div"); m.className = "m h";
    APPS.forEach(function(a){
      var e = document.createElement("a"); e.href = a.href;
      e.innerHTML = a.ad + "<small>" + a.alt + "</small>";
      var hedef = a.href === "./" ? "index.html" : a.href;
      if (hedef === sayfa) e.className = "cur";
      if (a.yonetici || a.varsa) { e.style.display = "none"; e.setAttribute("data-k", (a.yonetici ? "y" : "") + (a.varsa ? "v" : "")); }
      m.appendChild(e);
    });
    b.onclick = function(ev){ ev.stopPropagation(); m.classList.toggle("h"); };
    document.addEventListener("click", function(ev){ if (!w.contains(ev.target)) m.classList.add("h"); });
    w.appendChild(m); w.appendChild(b); document.body.appendChild(w);
    yetki(m);
    window.evdekMenuYenile = function(){
      [].forEach.call(m.querySelectorAll("a[data-k]"), function(e){ e.style.display = "none"; });
      yetki(m);
    };
  }
  function goster(m, yonetici){
    [].forEach.call(m.querySelectorAll("a[data-k]"), function(e){
      var k = e.getAttribute("data-k");
      if (k.indexOf("y") >= 0 && !yonetici) return;
      if (k.indexOf("v") >= 0) {
        fetch(e.getAttribute("href"), { method: "HEAD", cache: "no-store" }).then(function(r){ if (r.ok) e.style.display = ""; }).catch(function(){});
      } else e.style.display = "";
    });
  }
  function yetki(m){
    var o = null; try { o = JSON.parse(localStorage.getItem("evdek-satis-oturum") || "null"); } catch (e) {}
    var u = o && (o.user || (o.currentSession && o.currentSession.user));
    var t = o && (o.access_token || (o.currentSession && o.currentSession.access_token));
    if (!u || !t) { localStorage.removeItem("evdek.menu.y"); return; }
    if (localStorage.getItem("evdek.menu.y") === u.id) goster(m, true);
    fetch("https://ldjqynrgeoonllapowfl.supabase.co/rest/v1/personel?select=rol&id=eq." + encodeURIComponent(u.id), {
      headers: { apikey: "sb_publishable_qH9evMgfxrPJtJlM6jhf-Q_3r75vLqt", Authorization: "Bearer " + t }
    }).then(function(r){ return r.ok ? r.json() : []; })
      .then(function(j){ if (j && j[0] && j[0].rol === "yonetici") { localStorage.setItem("evdek.menu.y", u.id); goster(m, true); } })
      .catch(function(){});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", kur); else kur();
})();
