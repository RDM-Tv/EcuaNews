/* EcuaNews · Mensaje de Navidad y Año Nuevo
   Aparece solo cada año del 1 de diciembre al 6 de enero (desaparece el 7 de enero), según la fecha de Ecuador (UTC-5).
   Junto al nombre de EcuaNews en el encabezado; en pantallas angostas se muestra como una franja bajo el encabezado.
   La ilustración del pesebre (Virgen María, San José y el Niño Jesús) es un dibujo propio en SVG: no usa imágenes externas. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NAVIDAD = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DESAPARECE = { mes: 1, dia: 7 };   // el 7 de enero ya no se muestra
  function fechaEc(ahora) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ahora).map(x => [x.type, x.value]));
    return { y: +p.year, m: +p.month, d: +p.day };
  }
  function navidadActiva(ahora) {
    const { m, d } = fechaEc(ahora || new Date());
    return m === 12 || (m === DESAPARECE.mes && d < DESAPARECE.dia);
  }

  const PESEBRE = `<svg class="nav-pes" viewBox="0 0 160 100" role="img" aria-label="Pesebre: la Virgen María, San José y el Niño Jesús en el portal de Belén" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="nvCielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1b4c"/><stop offset="1" stop-color="#27428f"/></linearGradient><radialGradient id="nvLuz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient></defs>
<rect width="160" height="100" rx="10" fill="url(#nvCielo)"/>
<g fill="#fff" opacity=".85"><circle cx="14" cy="14" r="1"/><circle cx="30" cy="24" r=".8"/><circle cx="146" cy="16" r="1"/><circle cx="132" cy="28" r=".8"/><circle cx="20" cy="40" r=".7"/><circle cx="150" cy="44" r=".7"/></g>
<g class="nav-estrella"><circle cx="80" cy="12" r="11" fill="url(#nvLuz)"/><path d="M80 2l2.6 7.2 7.6.3-6 4.7 2.1 7.4-6.3-4.3-6.3 4.3 2.1-7.4-6-4.7 7.6-.3z" fill="#ffd93b" stroke="#fff3b0" stroke-width=".6"/></g>
<path d="M22 86l58-52 58 52z" fill="#8a5a2b"/><path d="M30 80l50-44 50 44" fill="none" stroke="#c99a52" stroke-width="1.4" stroke-dasharray="3 2.4"/>
<rect x="32" y="52" width="5" height="36" fill="#6b4220"/><rect x="123" y="52" width="5" height="36" fill="#6b4220"/>
<path d="M0 88c30-5 60-3 80-3s50-2 80 3v12H0z" fill="#3c6b3a"/><path d="M26 90h108l-6 6H32z" fill="#caa56a" opacity=".55"/>
<circle cx="80" cy="73" r="22" fill="url(#nvLuz)" opacity=".55"/>
<path d="M65 78h30l-4 12H69z" fill="#7a4a21"/><path d="M63 77h34l-2 3H65z" fill="#e7c56a"/><path d="M68 77q12-5 24 0z" fill="#f3d983"/>
<ellipse cx="80" cy="75" rx="9" ry="4" fill="#f6f1e6"/><circle cx="80" cy="70.5" r="4.4" fill="#f2c9a0"/><circle cx="80" cy="70.5" r="7" fill="none" stroke="#ffd93b" stroke-width="1.2"/><path d="M78 70q2 1.4 4 0" fill="none" stroke="#b9805b" stroke-width=".6"/>
<g><path d="M44 90q-6-18 4-30l10-4q8 8 6 34z" fill="#2d5fc4"/><path d="M52 58q6-4 12 2l-2 12q-6 6-12 0z" fill="#f4f1fa"/><circle cx="55" cy="53" r="6.2" fill="#f2c9a0"/><path d="M48 55q0-10 8-9 8 0 8 9-3-4-8-4t-8 4z" fill="#f4f1fa"/><circle cx="55" cy="53" r="9.6" fill="none" stroke="#ffd93b" stroke-width="1.2"/><path d="M52 55q3 2 6 0" fill="none" stroke="#b9805b" stroke-width=".7"/><path d="M58 66q8 4 12 8" fill="none" stroke="#f2c9a0" stroke-width="2.4" stroke-linecap="round"/></g>
<g><path d="M118 90q4-24-4-38l-8-1q-8 14-6 39z" fill="#b8742e"/><path d="M104 62q8 6 16 0l1 9q-9 6-18 0z" fill="#e6b657"/><circle cx="110" cy="45" r="6.2" fill="#f2c9a0"/><path d="M104 46q-1 9 6 10t6-10q-2 3-6 3t-6-3z" fill="#5a3a22"/><path d="M104 44q1-7 6-7t6 7q-3-3-6-3t-6 3z" fill="#5a3a22"/><circle cx="110" cy="45" r="9.4" fill="none" stroke="#ffd93b" stroke-width="1.2"/><path d="M121 38v50" stroke="#6b4220" stroke-width="2.2" stroke-linecap="round"/><path d="M118 42q3-4 6 0" fill="none" stroke="#6b4220" stroke-width="1.6"/><path d="M104 62q-8 6-14 12" fill="none" stroke="#f2c9a0" stroke-width="2.4" stroke-linecap="round"/></g>
</svg>`;

  const CSS = `
.navidad{display:none;align-items:center;gap:9px;margin-left:12px;padding-left:12px;border-left:1px solid var(--bd2);min-width:0}
.nav-pes{width:62px;height:39px;flex:none;border-radius:7px;box-shadow:0 1px 6px rgba(0,0,0,.35)}
.nav-txt{font-weight:800;font-size:11.5px;line-height:1.28;letter-spacing:.1px;color:var(--fg)}
.nav-txt .r{color:var(--red)}.nav-txt .g{color:var(--grn)}.nav-txt .m{color:var(--mute);font-weight:600}
.nav-estrella{transform-origin:80px 12px;animation:navBrilla 2.6s ease-in-out infinite}
@keyframes navBrilla{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.7;transform:scale(1.12)}}
@media(prefers-reduced-motion:reduce){.nav-estrella{animation:none}}
.navidad-franja{display:flex;align-items:center;justify-content:center;gap:10px;padding:6px 12px;background:var(--mid);border-bottom:1px solid var(--bd2)}
.navidad-franja .nav-pes{width:54px;height:34px}
.navidad-franja .nav-txt{font-size:12px;text-align:center}
@media(min-width:1180px){body.navidad-on .hi{max-width:1180px}body.navidad-on .navidad{display:flex}body.navidad-on .navidad-franja{display:none}}
@media(max-width:380px){.navidad-franja .nav-txt{font-size:11px}.navidad-franja .nav-pes{width:46px;height:29px}}`;

  const TEXTO = `<div class="nav-txt"><span class="r">¡Feliz Navidad</span> <span class="g">y Próspero Año Nuevo</span><br><span class="m">les desea </span><span class="r">Ecua</span><span class="g">News</span><span class="m">!</span></div>`;

  function montar(doc) {
    doc = doc || document;
    const activa = navidadActiva(new Date());
    const hdr = doc.getElementById('navidadHdr'), franja = doc.getElementById('navidadFranja');
    if (!activa) { if (hdr) hdr.remove(); if (franja) franja.remove(); doc.body.classList.remove('navidad-on'); return false; }
    if (hdr) return true;
    if (!doc.getElementById('navidadCss')) { const st = doc.createElement('style'); st.id = 'navidadCss'; st.textContent = CSS; doc.head.appendChild(st); }
    const logo = doc.querySelector('header .logo');
    if (logo) { const d = doc.createElement('div'); d.className = 'navidad'; d.id = 'navidadHdr'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Feliz Navidad y Próspero Año Nuevo les desea EcuaNews'); d.innerHTML = PESEBRE + TEXTO; logo.insertAdjacentElement('afterend', d); }
    const header = doc.querySelector('header');
    if (header) { const f = doc.createElement('div'); f.className = 'navidad-franja'; f.id = 'navidadFranja'; f.innerHTML = PESEBRE.replace(/id="nv(Cielo|Luz)"/g, 'id="nvF$1"').replace(/url\(#nv(Cielo|Luz)\)/g, 'url(#nvF$1)') + TEXTO; header.insertAdjacentElement('afterend', f); }
    doc.body.classList.add('navidad-on');
    return true;
  }
  function iniciar() {
    if (typeof document === 'undefined') return;
    montar(document);
    setInterval(() => montar(document), 30 * 60 * 1000);                       // si la página queda abierta, aparece o desaparece sola al cambiar la fecha
    document.addEventListener('visibilitychange', () => { if (!document.hidden) montar(document); });
  }
  return { navidadActiva, montar, iniciar, PESEBRE };
});
if (typeof window !== 'undefined') window.NAVIDAD.iniciar();
