// Müşteriye verilecek satış listesi (PDF). index.html içindeki sb, sayfa, toast, tl gibi ortak işlevleri kullanır.
// Sayfa düzeni bir kez "çizim listesi" olarak kurulur; aynı liste hem ekrandaki önizlemeye hem PDF'e çizilir.
// Müşteriye gitmeyenler: not, ödeme/teslim durumu, barkod ve ürün kodu, stok, kampanya adı, TCKN/VKN.
(function () {
  const MAGAZA = ["Elmalı Mh. Milli Egemenlik Cd. No:36/B", "Muratpaşa / Antalya", "0530 028 32 80 · www.evdek.com.tr"];
  const EN = 595.28, BOY = 841.89, KEN = 40, SAG = EN - KEN, ALT = BOY - 56;
  const KOYU = "#2b2b2a", GRI = "#7b7b77", CIZGI = "#dededa", ZEMIN = "#f3f3f1";
  let hazirlik = null, sira = 0;

  const b64 = buf => { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const indirDosya = async ad => { const r = await fetch(ad); if (!r.ok) throw new Error(ad + " " + r.status); return r.arrayBuffer(); };
  const betik = src => new Promise((ok, hata) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); hata(new Error(src)); }; document.head.appendChild(s); });

  // Kütüphane ve yazı tipi yalnız ilk PDF'te iner
  function hazirla() {
    return hazirlik || (hazirlik = (async () => {
      const [y4, y7, logo] = await Promise.all([indirDosya("pdf-yazi-400.ttf"), indirDosya("pdf-yazi-700.ttf"), indirDosya("pdf-logo.png"), window.jspdf ? 0 : betik("jspdf.min.js")]);
      for (const [b, k] of [[y4, "400"], [y7, "700"]]) document.fonts.add(await new FontFace("EvdekPdf", b, { weight: k }).load());
      const img = new Image(); img.src = "data:image/png;base64," + b64(logo); await img.decode();
      return { y4: b64(y4), y7: b64(y7), img };
    })().catch(h => { hazirlik = null; throw h; }));
  }

  // Yazı tipinde olmayan karakterleri (emoji vb.) çıkarır
  const temiz = s => String(s ?? "").normalize("NFC").replace(/\s/g, " ").replace(/[^ -~\u00a0-\u017f\u0218-\u021b\u2010-\u2015\u2018-\u201e\u2022\u2026\u20ac\u20ba\u2122\u2212]/g, "").replace(/ +/g, " ").trim();
  const para = a => tl(a).replace(/^-/, "\u2212");

  function yeniBelge(h) {
    const d = new window.jspdf.jsPDF({ unit: "pt", format: "a4", compress: true });
    d.addFileToVFS("y4.ttf", h.y4); d.addFont("y4.ttf", "Evdek", "normal");
    d.addFileToVFS("y7.ttf", h.y7); d.addFont("y7.ttf", "Evdek", "bold");
    return d;
  }

  function duzen(d, s, kalemler, danisman, fiyatli) {
    const sayfalar = []; let p, y;
    const en = (t, b, k) => (d.setFont("Evdek", k ? "bold" : "normal"), d.setFontSize(b), d.getTextWidth(t));
    const yaz = (t, x, yy, b, o = {}) => { const g = en(t, b, o.k), x0 = o.sag ? x - g : o.orta ? x - g / 2 : x; p.push({ t, x: x0, y: yy, b, k: !!o.k, r: o.r || KOYU }); if (o.cizik) p.push({ c: [x0, yy - b * .33, x0 + g, yy - b * .33], r: GRI, w: .7 }); };
    const cizgi = (yy, r = CIZGI, w = .7, x = KEN) => p.push({ c: [x, yy, SAG, yy], r, w });
    const bol = (t, b, g, k) => { // kelimeye, sığmazsa harfe göre satırlara böler
      const out = []; let sat = "";
      for (let w of t.split(" ")) {
        if (sat && en(sat + " " + w, b, k) <= g) { sat += " " + w; continue; }
        if (sat) out.push(sat);
        while (en(w, b, k) > g) { let n = w.length - 1; while (n > 1 && en(w.slice(0, n), b, k) > g) n--; out.push(w.slice(0, n)); w = w.slice(n); }
        sat = w;
      }
      return sat ? out.concat(sat) : out;
    };

    const satirlar = kalemler.map(k => {
      const liste = Number(k.liste_fiyati) || 0, net = r2(Number(k.birim_fiyat) * (1 - (Number(k.iskonto_yuzde) || 0) / 100)), adet = Number(k.adet);
      return { ad: temiz(k.urun_adi) || "Ürün", adet, birim: temiz(k.birim), liste: liste > net + .004 ? liste : null, net, tutar: Number(k.satir_toplam) };
    });
    const indirimli = fiyatli && satirlar.some(a => a.liste);
    const X = { no: KEN + 6, ad: KEN + 28, tutar: SAG - 6, net: SAG - 88, liste: SAG - 170 };
    X.adet = fiyatli ? (indirimli ? X.liste : X.net) - 72 : X.tutar;
    const adEn = X.adet - 34 - X.ad;

    const tabloBasi = () => {
      p.push({ d: [KEN, y, SAG - KEN, 22], r: ZEMIN }); const t = y + 14.5, o = { r: GRI, k: 1 };
      yaz("Ürün", X.ad, t, 8.5, o); yaz("Adet", X.adet, t, 8.5, { ...o, sag: 1 });
      if (indirimli) yaz("Normal fiyat", X.liste, t, 8.5, { ...o, sag: 1 });
      if (fiyatli) { yaz(indirimli ? "Size özel fiyat" : "Birim fiyat", X.net, t, 8.5, { ...o, sag: 1 }); yaz("Tutar", X.tutar, t, 8.5, { ...o, sag: 1 }); }
      y += 22;
    };
    const no = temiz(s.satis_no), gun = new Date(s.olusturma).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });
    const sayfaAc = () => {
      sayfalar.push(p = []); const ilk = sayfalar.length === 1, le = ilk ? 116 : 70;
      p.push({ i: [KEN, 40, le, le * 105 / 348] });
      if (ilk) { MAGAZA.forEach((a, i) => yaz(a, SAG, 48 + i * 13, 9, { sag: 1, r: GRI })); y = 98; }
      else { yaz(`${temiz(s.musteri_adi)} · ${no}`, SAG, 55, 9, { sag: 1, r: GRI }); y = 76; }
    };

    sayfaAc();
    cizgi(y); y += 30;
    yaz(fiyatli ? "Satış Listesi" : "Ürün Listesi", KEN, y, 20, { k: 1 }); yaz(no, SAG, y - 8, 10.5, { sag: 1, k: 1 }); yaz(gun, SAG, y + 6, 9.5, { sag: 1, r: GRI });
    y += 28;
    const solEn = danisman ? 330 : SAG - KEN, ust = y;
    yaz("Müşteri", KEN, y, 8.5, { r: GRI }); y += 15;
    bol(temiz(s.musteri_adi), 12, solEn, 1).forEach(a => { yaz(a, KEN, y, 12, { k: 1 }); y += 15; });
    if (temiz(s.musteri_telefon)) { yaz(temiz(s.musteri_telefon), KEN, y, 9.5); y += 13; }
    if (temiz(s.musteri_adres)) bol(temiz(s.musteri_adres), 9.5, solEn).forEach(a => { yaz(a, KEN, y, 9.5); y += 13; });
    if (danisman) { yaz("Satış danışmanınız", SAG, ust, 8.5, { sag: 1, r: GRI }); yaz(temiz(danisman), SAG, ust + 15, 10.5, { sag: 1, k: 1 }); }
    y += 10; tabloBasi();

    satirlar.forEach((a, i) => {
      const ads = bol(a.ad, 10, adEn), yuk = 13 * ads.length + 11;
      if (y + yuk > ALT) { sayfaAc(); tabloBasi(); }
      const t = y + 16; yaz(String(i + 1), X.no, t, 9, { r: GRI });
      ads.forEach((b, j) => yaz(b, X.ad, t + j * 13, 10));
      yaz(ad(a.adet) + (a.birim && a.birim !== "Adet" ? " " + a.birim : ""), X.adet, t, 10, { sag: 1 });
      if (indirimli && a.liste) yaz(para(a.liste), X.liste, t, 9.5, { sag: 1, r: GRI, cizik: 1 });
      if (fiyatli) { yaz(para(a.net), X.net, t, 10, { sag: 1 }); yaz(para(a.tutar), X.tutar, t, 10, { sag: 1, k: 1 }); }
      y += yuk; cizgi(y);
    });

    if (fiyatli) {
      const ara = Number(s.ara_toplam) || 0, top = Number(s.toplam) || 0, fark = r2(top - ara), kazanc = r2(satirlar.reduce((x, a) => x + a.adet * (a.liste || a.net), 0) - top);
      const alt = Math.abs(fark) > .004 ? [["Ara toplam", para(ara)], [fark < 0 ? "İndirim" : "Fiyat farkı", para(fark)]] : [];
      if (y + 86 + alt.length * 18 > ALT) sayfaAc();
      y += 24; const XT = SAG - 230;
      alt.forEach(([a, b]) => { yaz(a, XT, y, 10.5, { r: GRI }); yaz(b, X.tutar, y, 10.5, { sag: 1 }); y += 18; });
      if (alt.length) { cizgi(y - 8, KOYU, .9, XT); y += 12; }
      yaz("Genel toplam", XT, y, 13, { k: 1 }); yaz(para(top), X.tutar, y, 15, { sag: 1, k: 1 }); y += 18;
      if (indirimli && kazanc > .004) { yaz("Toplam indiriminiz " + para(kazanc), X.tutar, y, 9.5, { sag: 1, r: "#1e7a46", k: 1 }); y += 14; }
      yaz("Fiyatlara KDV dahildir.", X.tutar, y, 8.5, { sag: 1, r: GRI });
    }

    sayfalar.forEach((q, i) => {
      p = q; cizgi(BOY - 44); yaz("Bu liste bilgi amaçlıdır, fatura yerine geçmez.", KEN, BOY - 30, 8, { r: GRI });
      if (sayfalar.length > 1) yaz(`Sayfa ${i + 1} / ${sayfalar.length}`, SAG, BOY - 30, 8, { sag: 1, r: GRI });
    });
    return sayfalar;
  }

  function pdfCiz(d, sayfalar, h) {
    sayfalar.forEach((q, i) => {
      i && d.addPage();
      for (const o of q) {
        if (o.t != null) { d.setFont("Evdek", o.k ? "bold" : "normal"); d.setFontSize(o.b); d.setTextColor(o.r); d.text(o.t, o.x, o.y); }
        else if (o.c) { d.setDrawColor(o.r); d.setLineWidth(o.w); d.line(...o.c); }
        else if (o.d) { d.setFillColor(o.r); d.rect(...o.d, "F"); }
        else if (o.i) d.addImage(h.img, "PNG", ...o.i, "logo");
      }
    });
  }

  function onizle(q, h, olcek) {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = Math.round(EN * olcek); c.height = Math.round(BOY * olcek); g.scale(olcek, olcek);
    g.fillStyle = "#fff"; g.fillRect(0, 0, EN, BOY); g.fontKerning = "none";
    for (const o of q) {
      if (o.t != null) { g.font = `${o.k ? 700 : 400} ${o.b}px EvdekPdf`; g.fillStyle = o.r; g.fillText(o.t, o.x, o.y); }
      else if (o.c) { g.strokeStyle = o.r; g.lineWidth = o.w; g.beginPath(); g.moveTo(o.c[0], o.c[1]); g.lineTo(o.c[2], o.c[3]); g.stroke(); }
      else if (o.d) { g.fillStyle = o.r; g.fillRect(...o.d); }
      else if (o.i) g.drawImage(h.img, ...o.i);
    }
    return c;
  }

  const dosyaAdi = (s, fiyatli) => ["Evdek", fiyatli ? "Satis Listesi" : "Urun Listesi", s.satis_no, s.musteri_adi].join(" ").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90) + ".pdf";

  async function ac(id) {
    const benim = ++sira;
    sayfa('<div class="pdfs"><h2 id="pdfB">Müşteri listesi</h2><div class="yds pdff" id="pdfF" role="group" aria-label="PDF türü"></div><div class="pdfo" id="pdfO"><div class="loading">PDF hazırlanıyor…</div></div><div class="row pdfd" id="pdfD"><button class="btn grow" id="pdfK">Kapat</button></div></div>');
    const kutu = $("sheet"), acik = () => benim === sira && kutu.isConnected;
    $("pdfK").onclick = sayfaKapat;
    try {
      await canliBitir(); if (adetEksik()) { sayfaKapat(); return toast("Kaydedilmeyen adet var. Önce satırdaki \"Tekrar dene\"ye dokunun.", !0); } // yazılmakta olan indirim/fiyat önce kaydedilsin
      const [h, a, b] = await Promise.all([hazirla(), sb.from("siparisler").select("*").eq("id", id).maybeSingle(), sb.from("siparis_kalemleri").select("*").eq("siparis_id", id).order("id")]);
      if (a.error || b.error) throw a.error || b.error;
      if (!acik()) return;
      const s = a.data;
      if (!s || !b.data.length) { sayfaKapat(); return toast(s ? "Bu satışta ürün yok" : "Satış bulunamadı", !0); }
      let danisman = s.personel_id === ben.id ? ben.ad : null;
      if (!danisman) { const { data } = await sb.from("personel").select("id,ad").eq("id", s.personel_id).maybeSingle(); danisman = data && data.ad; }
      const kalemler = kalemSirala(b.data);
      const goster = fiyatli => {
        const d = yeniBelge(h), sayfalar = duzen(d, s, kalemler, danisman, fiyatli), isim = dosyaAdi(s, fiyatli);
        pdfCiz(d, sayfalar, h); d.setProperties({ title: `Evdek ${fiyatli ? "Satış" : "Ürün"} Listesi ${s.satis_no}`, author: "Evdek" });
        const dosya = new File([d.output("arraybuffer")], isim, { type: "application/pdf" });
        $("pdfB").textContent = `${s.musteri_adi} · ${s.satis_no}`;
        $("pdfF").innerHTML = [[true, "Fiyatlı"], [false, "Fiyatsız"]].map(([v, t]) => `<button type="button" class="${v === fiyatli ? "act" : ""}" aria-pressed="${v === fiyatli}">${t}</button>`).join("");
        [...$("pdfF").children].forEach((e, i) => { e.onclick = () => { if (!i !== fiyatli) try { goster(!i); } catch (x) { console.error(x); sayfaKapat(); toast("PDF hazırlanamadı, tekrar deneyin.", !0); } }; });
        $("pdfO").replaceChildren(...sayfalar.map((q, i) => { const c = onizle(q, h, 2); c.setAttribute("role", "img"); c.setAttribute("aria-label", `Müşteri listesi, sayfa ${i + 1}`); return c; }));
        const paylasilir = !!(navigator.canShare && navigator.canShare({ files: [dosya] }));
        $("pdfD").innerHTML = `<button class="btn" id="pdfK">Kapat</button><button class="btn grow${paylasilir ? "" : " pri"}" id="pdfI">PDF indir</button>${paylasilir ? '<button class="btn pri grow" id="pdfP">Paylaş</button>' : ""}`;
        const indir = () => { const l = document.createElement("a"), u = URL.createObjectURL(dosya); l.href = u; l.download = isim; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
        $("pdfK").onclick = sayfaKapat;
        $("pdfI").onclick = () => { indir(); toast("PDF indirildi"); };
        if (paylasilir) $("pdfP").onclick = async () => {
          try { await navigator.share({ files: [dosya] }); }
          catch (x) { if (x && x.name !== "AbortError" && x.name !== "InvalidStateError") { indir(); toast("Paylaşım açılamadı, PDF indirildi"); } }
        };
      };
      if (acik()) goster(true);
    } catch (x) {
      if (acik()) { sayfaKapat(); toast("PDF hazırlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.", !0); }
      console.error(x);
    }
  }

  document.addEventListener("click", o => { const a = o.target.closest("[data-pdf]"); a && ac(Number(a.dataset.pdf)); });
})();
