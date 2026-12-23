/* Evdek ortak uygulama menüsü: sayfanın üst başlığında (header) en solda "Uygulamalar" düğmesi; header yoksa sol altta */
(function(){
  if (window.__evdekMenu) return; window.__evdekMenu = true;
  function sv(d){return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+"</svg>";}
  var APPS = [
    { href: "./", ic: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>', ad: "Satış", alt: "Yeni satış, satışlarım" },
    { href: "../sayim.html", ic: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>', ad: "Stok Sayım", alt: "Sayım programı" },
    { href: "../stok-takip.html", ic: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>', ad: "Stok Takip", alt: "Kampanyalar, stok", yonetici: true },
    { href: "../prim.html", ic: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>', ad: "Prim", alt: "Personel primleri", yonetici: true, varsa: true }
  ];
  var sayfa = (location.pathname.split("/").pop() || "index.html");
  var css = document.createElement("style");
  css.textContent =
    "#evdekNav{position:fixed;left:10px;bottom:10px;z-index:2147483000;font:15px -apple-system,system-ui,Segoe UI,Roboto,sans-serif}" +
    "#evdekNav>button{display:flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;background:rgba(255,255,255,.96);color:#373736;border:1px solid #e3e3df;border-radius:50%;box-shadow:0 3px 10px rgba(0,0,0,.14);cursor:pointer}" +
    "#evdekNav>button[aria-expanded=true]{background:#373736;color:#fff;border-color:#373736}" +
    "#evdekNav .m{position:absolute;left:0;bottom:48px;background:#fff;border:1px solid #e3e3df;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18);min-width:220px;padding:6px}" +
    "#evdekNav .m a{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:8px;color:#2b2b2a;text-decoration:none}#evdekNav .m a svg{flex:none;color:#7b7b77}#evdekNav .m a span{display:block}" +
    "#evdekNav .m a small{display:block;color:#7b7b77;font-size:12px}" +
    "#evdekNav .m a:hover,#evdekNav .m a.cur{background:#f4f4f4}#evdekNav .m a.cur{font-weight:700}" +
    "#evdekNav .h{display:none}@media print{#evdekNav{display:none}}" +
    "#evdekNav.hd{position:relative;left:auto;bottom:auto;z-index:60;flex:none;order:-1}" +
    "#evdekNav.hd>button{width:34px;height:34px;box-shadow:none}" +
    "#evdekNav.hd .m{top:42px;bottom:auto}";
  function kur(){
    document.head.appendChild(css);
    var w = document.createElement("div"); w.id = "evdekNav";
    var b = document.createElement("button"); b.type = "button"; b.title = "Uygulamalar"; b.setAttribute("aria-label", "Uygulamalar"); b.setAttribute("aria-expanded", "false");
    b.innerHTML = sv('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>');
    var m = document.createElement("div"); m.className = "m h";
    APPS.forEach(function(a){
      var e = document.createElement("a"); e.href = a.href;
      e.innerHTML = sv(a.ic) + "<span>" + a.ad + "<small>" + a.alt + "</small></span>";
      var hedef = a.href === "./" ? "index.html" : a.href;
      if (hedef === sayfa) e.className = "cur";
      if (a.yonetici || a.varsa) { e.style.display = "none"; e.setAttribute("data-k", (a.yonetici ? "y" : "") + (a.varsa ? "v" : "")); }
      m.appendChild(e);
    });
    b.onclick = function(ev){ ev.stopPropagation(); m.classList.toggle("h"); b.setAttribute("aria-expanded", m.classList.contains("h") ? "false" : "true"); };
    document.addEventListener("click", function(ev){ if (!w.contains(ev.target)) { m.classList.add("h"); b.setAttribute("aria-expanded", "false"); } });
    w.appendChild(m); w.appendChild(b);
    var hd = document.querySelector("body > header");
    if (hd) { w.className = "hd"; hd.insertBefore(w, hd.firstChild); }
    else document.body.appendChild(w);
    window.evdekMenuYenile = function(){ [].forEach.call(m.querySelectorAll("a[data-k]"), function(e){ e.style.display = "none"; }); yetki(m); };
    // sayfanın altta sabit bir menüsü varsa (ör. Stok Takip telefonda) düğmeyi onun üstüne al
    function yerlestir(){
      if (hd) return;
      var alt = 0;
      var g = document.getElementById("groups");
      if (g) { var cs = getComputedStyle(g); if (cs.position === "fixed" && cs.display !== "none") alt = g.getBoundingClientRect().height; }
      w.style.bottom = (alt + 10) + "px";
    }
    yerlestir(); window.addEventListener("resize", yerlestir); setTimeout(yerlestir, 500);
    yetki(m);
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
