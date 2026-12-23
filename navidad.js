/* EcuaNews · Navidad y Año Nuevo
   Del 1 de diciembre al 6 de enero (desaparece el 7 de enero), según la fecha de Ecuador (UTC-5), cada año:
   1) Mensaje junto al nombre de EcuaNews (o franja bajo el encabezado en pantallas angostas).
   2) Pantalla de bienvenida con el nacimiento de Jesús: solo la primera vez que se abre EcuaNews en cada temporada.
   3) Música «Gloria in excelsis Deo» con botón para silenciarla. Se pausa mientras suena «Escuchar noticias» (voz) y vuelve al terminar.
   Nota técnica: los navegadores solo permiten sonido automático después de un toque, clic o tecla; por eso la música arranca con el botón de la
   pantalla de bienvenida o, en visitas posteriores, en cuanto el navegador la permita o el visitante toque la página por primera vez. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NAVIDAD = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DESAPARECE = { mes: 1, dia: 7 };            // el 7 de enero ya no se muestra
  const AUDIO_URL = 'navidad/gloria-in-excelsis-deo.mp3';
  const VOLUMEN = 0.35;

  function fechaEc(ahora) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ahora).map(x => [x.type, x.value]));
    return { y: +p.year, m: +p.month, d: +p.day };
  }
  function navidadActiva(ahora) {
    const { m, d } = fechaEc(ahora || new Date());
    return m === 12 || (m === DESAPARECE.mes && d < DESAPARECE.dia);
  }
  // Año de la temporada: diciembre 2026 y enero 2027 pertenecen a la temporada 2026
  function temporadaAnio(ahora) {
    const { y, m } = fechaEc(ahora || new Date());
    return navidadActiva(ahora) ? (m === 12 ? y : y - 1) : null;
  }
  // ¿Corresponde mostrar la pantalla de bienvenida? Solo si hay temporada y esta aún no se vio
  function debeMostrarBienvenida(vistoAnio, ahora) {
    const t = temporadaAnio(ahora);
    return t !== null && String(vistoAnio || '') !== String(t);
  }

  // ── Almacenamiento (si el navegador lo bloquea, se recuerda solo mientras la pestaña esté abierta) ──
  const memoria = {};
  const guardar = (k, v) => { memoria[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const leer = k => { try { const v = localStorage.getItem(k); if (v !== null) return v; } catch (e) { /* sin almacenamiento */ } return memoria[k] || null; };

  const IMG = `<img class="nav-pes" src="navidad/pesebre-s.jpg" srcset="navidad/pesebre-s.jpg 192w, navidad/pesebre-m.jpg 480w" sizes="64px" width="64" height="57" alt="Nacimiento de Jesús: la Virgen María, San José y el Niño Jesús en el portal de Belén" decoding="async">`;
  const TEXTO = `<div class="nav-txt"><span class="r">¡Feliz Navidad</span> <span class="g">y Próspero Año Nuevo</span><br><span class="m">les desea </span><span class="r">Ecua</span><span class="g">News</span><span class="m">!</span></div>`;

  const CSS = `
.navidad{display:none;align-items:center;gap:9px;margin-left:12px;padding-left:12px;border-left:1px solid var(--bd2);min-width:0}
.nav-pes{width:64px;height:57px;flex:none;border-radius:8px;object-fit:cover;box-shadow:0 1px 6px rgba(0,0,0,.35);border:1px solid rgba(255,217,59,.55)}
.nav-txt{font-weight:800;font-size:11.5px;line-height:1.28;letter-spacing:.1px;color:var(--fg)}
.nav-txt .r{color:var(--red)}.nav-txt .g{color:var(--grn)}.nav-txt .m{color:var(--mute);font-weight:600}
.navidad-franja{position:sticky;top:var(--navh,58px);z-index:99;display:flex;align-items:center;justify-content:center;gap:10px;padding:6px 12px;background:var(--mid);border-bottom:1px solid var(--bd2)}
.navidad-franja .nav-pes{width:56px;height:50px}.navidad-franja .nav-txt{font-size:12px;text-align:center}
@media(min-width:1180px){body.navidad-on .hi{max-width:1180px}body.navidad-on .navidad{display:flex}body.navidad-on .navidad-franja{display:none}}
@media(max-width:760px){.navidad-franja{padding:4px 10px;gap:8px}.navidad-franja .nav-pes{width:40px;height:36px;border-radius:6px}.navidad-franja .nav-txt{font-size:10.5px;line-height:1.2}}
@media(max-width:380px){.navidad-franja .nav-txt{font-size:10px}}
#navBienvenida{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(4,8,24,.84);backdrop-filter:blur(4px);animation:navFade .45s ease both}
#navBienvenida .nb-card{position:relative;width:min(540px,100%);max-height:96vh;overflow:auto;background:var(--mid);color:var(--fg);border:2px solid #f5c800;border-radius:20px;box-shadow:0 18px 60px rgba(0,0,0,.6),0 0 40px rgba(245,200,0,.18);text-align:center}
#navBienvenida .nb-img{display:block;width:100%;height:auto;aspect-ratio:800/718;object-fit:cover;border-radius:18px 18px 0 0;background:#0d1b4c}
#navBienvenida .nb-body{padding:16px 22px 20px}
#navBienvenida h2{margin:0;font:800 clamp(26px,6vw,34px)/1.1 'Sora',sans-serif;color:var(--red)}
#navBienvenida h3{margin:4px 0 0;font:800 clamp(17px,4.4vw,21px)/1.2 'Sora',sans-serif;color:var(--grn)}
#navBienvenida p{margin:12px 0 0;font-size:14.5px;line-height:1.5;color:var(--fg)}
#navBienvenida .nb-firma{font-weight:800;margin-top:10px}
#navBienvenida .nb-firma .r{color:var(--red)}#navBienvenida .nb-firma .g{color:var(--grn)}
#navBienvenida .nb-btn{margin-top:16px;width:100%;padding:13px 18px;border:0;border-radius:12px;background:#f5c800;color:#0b1120;font:800 16px 'Sora',sans-serif;cursor:pointer}
#navBienvenida .nb-btn:focus-visible,#navBienvenida .nb-x:focus-visible,#navMusica:focus-visible{outline:3px solid #fff;outline-offset:2px}
#navBienvenida .nb-nota{margin-top:10px;font-size:12px;color:var(--mute)}
#navBienvenida .nb-x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:20px;line-height:1;cursor:pointer}
#navMusica{position:fixed;left:12px;bottom:14px;z-index:150;display:flex;align-items:center;gap:7px;height:40px;padding:0 13px 0 10px;border-radius:20px;border:1px solid var(--bd2);background:var(--mid);color:var(--fg);font:700 12px 'Sora',sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35)}
#navMusica svg{width:19px;height:19px;flex:none}#navMusica[aria-pressed="false"]{opacity:.78}
@media(max-width:600px){#navMusica .nm-t{display:none}#navMusica{padding:0 10px;bottom:76px}}
@keyframes navFade{from{opacity:0}to{opacity:1}}
@media(prefers-reduced-motion:reduce){#navBienvenida{animation:none}}`;

  const ICO_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
  const ICO_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M2 2l20 20"/></svg>';

  // ── Música ──
  const est = { audio: null, voz: false, armado: false, timerVoz: null };
  const claveMusica = () => 'ecua_navidad_musica_' + temporadaAnio(new Date());
  const musicaApagada = () => leer(claveMusica()) === 'off';
  const bienvenidaAbierta = () => !!document.getElementById('navBienvenida');
  const debeSonar = () => navidadActiva(new Date()) && !musicaApagada() && !est.voz && !document.hidden;

  function actualizarBoton() {
    const b = document.getElementById('navMusica'); if (!b) return;
    const on = !musicaApagada();
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Pausar la música navideña' : 'Activar la música navideña');
    b.title = on ? 'Pausar la música navideña' : 'Activar la música navideña';
    b.innerHTML = (on ? ICO_ON : ICO_OFF) + `<span class="nm-t">${on ? 'Música navideña' : 'Música apagada'}</span>`;
  }
  function audio() {
    if (!est.audio) { const a = new Audio(AUDIO_URL); a.loop = true; a.volume = VOLUMEN; a.preload = 'auto'; est.audio = a; }
    return est.audio;
  }
  function armarGesto() {                    // el navegador bloqueó el sonido automático: arranca con el primer toque, clic o tecla
    if (est.armado) return; est.armado = true;
    const ev = ['pointerdown', 'keydown', 'touchend'];
    const go = () => { ev.forEach(e => document.removeEventListener(e, go, true)); est.armado = false; reproducir(); };
    ev.forEach(e => document.addEventListener(e, go, true));
  }
  async function reproducir() {
    if (!debeSonar() || bienvenidaAbierta()) return false;
    try { await audio().play(); return true; }
    catch (e) { if (!e || e.name !== 'AbortError') armarGesto(); return false; }
  }
  function pausar() { if (est.audio) est.audio.pause(); }
  function alternarMusica() {
    if (musicaApagada()) { guardar(claveMusica(), 'on'); actualizarBoton(); reproducir(); }
    else { guardar(claveMusica(), 'off'); actualizarBoton(); pausar(); }
  }
  // «Escuchar noticias» usa la voz del navegador: la música se pausa mientras habla y vuelve cuando termina
  function engancharVoz() {
    const ss = typeof window !== 'undefined' && window.speechSynthesis; if (!ss || ss.__navidad) return;
    const speak0 = ss.speak.bind(ss), cancel0 = ss.cancel.bind(ss);
    const libre = () => { clearTimeout(est.timerVoz); est.timerVoz = setTimeout(() => { if (!ss.speaking && !ss.pending) { est.voz = false; reproducir(); } }, 700); };
    ss.speak = function (u) { clearTimeout(est.timerVoz); est.voz = true; pausar(); try { u.addEventListener('end', libre); u.addEventListener('error', libre); } catch (e) { /* sin eventos */ } return speak0(u); };
    ss.cancel = function () { const r = cancel0(); libre(); return r; };
    ss.__navidad = true;
  }
  function montarBoton() {
    if (document.getElementById('navMusica')) return;
    const b = document.createElement('button'); b.id = 'navMusica'; b.type = 'button'; b.onclick = alternarMusica;
    document.body.appendChild(b); actualizarBoton();
  }

  // ── Pantalla de bienvenida (una vez por temporada) ──
  const claveVisto = () => 'ecua_navidad_visto';
  function cerrarBienvenida() {
    const o = document.getElementById('navBienvenida'); if (!o) return;
    guardar(claveVisto(), String(temporadaAnio(new Date())));
    o.remove(); document.body.style.overflow = '';
    document.removeEventListener('keydown', teclaBienvenida, true);
    reproducir();                            // el clic en el botón es el permiso que el navegador exige para el sonido
  }
  function teclaBienvenida(e) { if (e.key === 'Escape') cerrarBienvenida(); }
  function mostrarBienvenida() {
    if (document.getElementById('navBienvenida')) return;
    const o = document.createElement('div'); o.id = 'navBienvenida'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'navBTitulo');
    o.innerHTML = `<div class="nb-card"><button class="nb-x" type="button" aria-label="Cerrar">×</button>
<img class="nb-img" src="navidad/pesebre-l.jpg" srcset="navidad/pesebre-m.jpg 480w, navidad/pesebre-l.jpg 800w" sizes="(max-width:560px) 92vw, 540px" width="800" height="718" alt="Nacimiento de Jesús: San José, la Virgen María y el Niño Jesús en el pesebre, con un ángel y la estrella de Belén" decoding="async">
<div class="nb-body"><h2 id="navBTitulo">¡Feliz Navidad!</h2><h3>y Próspero Año Nuevo</h3>
<p>Que la paz, la unión y la esperanza lleguen a cada hogar ecuatoriano, y que el nuevo año nos traiga salud, trabajo y muchas buenas noticias.</p>
<p class="nb-firma">Les desea <span class="r">Ecua</span><span class="g">News</span></p>
<button class="nb-btn" type="button">Entrar a EcuaNews</button>
<div class="nb-nota">Durante estas fiestas sonará música navideña. La puedes pausar cuando quieras con el botón de la esquina.</div></div></div>`;
    o.querySelector('.nb-btn').onclick = cerrarBienvenida; o.querySelector('.nb-x').onclick = cerrarBienvenida;
    o.addEventListener('click', e => { if (e.target === o) cerrarBienvenida(); });
    document.body.appendChild(o); document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', teclaBienvenida, true);
    const b = o.querySelector('.nb-btn'); if (b && b.focus) b.focus();
  }

  // ── Mensaje junto al nombre / franja ──
  function montar(doc) {
    doc = doc || document;
    const activa = navidadActiva(new Date());
    const hdr = doc.getElementById('navidadHdr'), franja = doc.getElementById('navidadFranja');
    if (!activa) {
      if (hdr) hdr.remove(); if (franja) franja.remove(); doc.body.classList.remove('navidad-on');
      const m = doc.getElementById('navMusica'); if (m) m.remove(); pausar();
      return false;
    }
    if (!doc.getElementById('navidadCss')) { const st = doc.createElement('style'); st.id = 'navidadCss'; st.textContent = CSS; doc.head.appendChild(st); }
    if (!hdr) {
      const logo = doc.querySelector('header .logo');
      if (logo) { const d = doc.createElement('div'); d.className = 'navidad'; d.id = 'navidadHdr'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Feliz Navidad y Próspero Año Nuevo les desea EcuaNews'); d.innerHTML = IMG + TEXTO; logo.insertAdjacentElement('afterend', d); }
      const header = doc.querySelector('header');
      if (header) { const f = doc.createElement('div'); f.className = 'navidad-franja'; f.id = 'navidadFranja'; f.innerHTML = IMG + TEXTO; header.insertAdjacentElement('afterend', f); }
      doc.body.classList.add('navidad-on');
    }
    return true;
  }
  // La franja queda fija justo debajo del encabezado (también en el celular). Se suma su altura a --hh para que la barra de categorías
  // y las columnas fijas se coloquen debajo de ella y no se solapen.
  function ajustarAltura() {
    const h = document.querySelector('header'), f = document.getElementById('navidadFranja'); if (!h) return;
    const r = document.documentElement.style;
    r.setProperty('--navh', h.offsetHeight + 'px');
    const visible = f && f.offsetParent !== null;
    r.setProperty('--hh', (h.offsetHeight + (visible ? f.offsetHeight : 0)) + 'px');
  }
  function engancharAltura() {
    if (typeof window.setHH === 'function' && !window.setHH.__nav) { const orig = window.setHH; window.setHH = function () { orig.apply(this, arguments); ajustarAltura(); }; window.setHH.__nav = true; }
    window.addEventListener('resize', ajustarAltura); window.addEventListener('orientationchange', ajustarAltura); window.addEventListener('load', ajustarAltura);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarAltura);
    if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(ajustarAltura); const h = document.querySelector('header'), f = document.getElementById('navidadFranja'); if (h) ro.observe(h); if (f) ro.observe(f); }
    ajustarAltura();
  }
  function iniciar() {
    if (typeof document === 'undefined') return;
    if (!montar(document)) return;
    montarBoton(); engancharVoz(); engancharAltura();
    if (debeMostrarBienvenida(leer(claveVisto()), new Date())) mostrarBienvenida();
    else reproducir();
    setInterval(() => { if (montar(document)) { montarBoton(); } }, 30 * 60 * 1000);   // si la página queda abierta, todo aparece o desaparece solo al cambiar la fecha
    document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); else reproducir(); });
  }
  return { navidadActiva, temporadaAnio, debeMostrarBienvenida, montar, iniciar, IMG, ajustarAltura };
});
if (typeof window !== 'undefined') window.NAVIDAD.iniciar();
