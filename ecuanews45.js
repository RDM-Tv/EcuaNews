/* EcuaNews 4.5 · Funciones nuevas del sitio público
   Centro en vivo · mapa de acontecimientos · movilidad · servicios públicos · simuladores · Mi EcuaNews ·
   alertas inteligentes · verificación editorial ampliada · archivo con cronología.
   Se carga después del script principal y usa sus funciones globales (API, esc, safeUrl, timeAgo, srvTab…). */
(function () {
'use strict';
const ORIGEN_API = API.replace(/\/api\/?$/, '');
const $id = i => document.getElementById(i);
const hh = iso => { try { return new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' }); } catch (e) { return ''; } };
const fdia = iso => { try { return new Date(iso).toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Guayaquil' }); } catch (e) { return ''; } };
const usd = n => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(n);
const get = async path => { const r = await fetch(API + path, { cache: 'no-store', signal: AbortSignal.timeout?.(70000) }); // sin esto se queda en «Cargando…» para siempre
   const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || ('Error ' + r.status)); return j; };
const CAT_NOMBRE = { seguridad: 'Seguridad', politica: 'Política', economia: 'Economía', transito: 'Tránsito', salud: 'Salud', deportes: 'Deportes', tecnologia: 'Tecnología', farandula: 'Farándula', educacion: 'Educación', internacional: 'Internacional', general: 'General' };
const TEMAS = ['seguridad', 'politica', 'economia', 'transito', 'salud', 'deportes', 'tecnologia', 'educacion', 'farandula', 'internacional'];
const PROVS = () => (typeof MAPA_EC !== 'undefined' ? MAPA_EC.p.map(p => p.n) : []);
const aviso = t => `<p class="rd-note" style="margin-top:12px">${esc(t)}</p>`;
const chips = (lista, sel, fn) => `<div class="subpills" role="tablist">${lista.map(([k, l, n]) => `<button role="tab" aria-selected="${k === sel}" class="${k === sel ? 'on' : ''}" onclick="${fn}('${k}')">${esc(l)}${n != null ? ` <small>(${n})</small>` : ''}</button>`).join('')}</div>`;

/* ═════ Estilos ═════ */
const st = document.createElement('style');
st.textContent = `
.v45card{border:1px solid var(--bd2);border-radius:12px;padding:13px 14px;margin:10px 0;background:var(--mid)}
.v45card h4{font:700 15px 'Sora',sans-serif;line-height:1.35;margin:6px 0 4px}.v45card h4 a{color:inherit;text-decoration:none}.v45card h4 a:hover{text-decoration:underline}
.v45meta{color:var(--mute);font-size:12px;line-height:1.55}.v45meta b{color:var(--fg)}
.v45tag{display:inline-block;font-size:11px;font-weight:700;border-radius:12px;padding:2px 9px;margin:0 5px 4px 0;border:1px solid var(--bd2);background:var(--soft)}
.v45tag.nueva{color:#16865b;border-color:#16865b}.v45tag.ampliada{color:#2563eb;border-color:#2563eb}.v45tag.en_desarrollo{color:#E8253A;border-color:#E8253A}.v45tag.estable{color:var(--mute)}
.v45tl{margin:8px 0 0;padding-left:12px;border-left:2px solid var(--bd2)}.v45tl>div{padding:5px 0 5px 8px;font-size:13px}.v45tl small{color:var(--mute)}
.v45tl .t-primera{color:#16865b}.v45tl .t-ampliacion{color:#2563eb}.v45tl .t-repeticion{color:var(--mute)}
.v45sum{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px}.v45sum span{background:var(--soft);border:1px solid var(--bd);border-radius:10px;padding:6px 10px;font-size:12px}.v45sum b{font:800 16px 'Sora',sans-serif;display:block}
.v45sel{background:var(--soft);border:1px solid var(--bd2);color:var(--fg);border-radius:10px;padding:9px 12px;font:600 13px 'Sora',sans-serif}
.v45grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:10px 0}
.v45fld{display:grid;gap:5px;font-size:12px;color:var(--mute)}.v45fld input,.v45fld select{width:100%;min-width:0;background:var(--mid);color:var(--fg);border:1px solid var(--bd2);border-radius:9px;padding:10px;font:600 14px 'Sora',sans-serif}
.v45chk{display:flex;gap:8px;align-items:center;padding:9px 11px;border:1px solid var(--bd2);border-radius:10px;margin:6px 0;cursor:pointer;background:var(--soft);font-size:13.5px}.v45chk input{width:18px;height:18px}
.v45pill{display:inline-flex;gap:6px;align-items:center;background:var(--soft);border:1px solid var(--bd2);padding:7px 11px;border-radius:18px;margin:3px;font-size:13px;cursor:pointer;color:var(--fg)}.v45pill.on{background:var(--am);color:#1a1400;border-color:var(--am);font-weight:700}
.v45tbl{width:100%;border-collapse:collapse;font-size:13px;margin:8px 0}.v45tbl th,.v45tbl td{padding:7px 8px;border-bottom:1px solid var(--bd);text-align:left}.v45tbl td.n,.v45tbl th.n{text-align:right;font-variant-numeric:tabular-nums}
.v45scroll{overflow-x:auto}
#miModal,#alModal{position:fixed;inset:0;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;z-index:440;padding:12px}
#miModal.show,#alModal.show{display:flex}#miModal .intbox,#alModal .intbox{max-width:880px;width:100%;max-height:92vh;overflow:auto}
.v45prov{border:1px solid var(--bd2);border-radius:12px;padding:12px 14px;margin-top:12px;background:var(--soft)}
`;
document.head.appendChild(st);

/* ═════ Registro de pestañas nuevas en Servicios ═════ */
SRV_TABS.unshift(['envivo', 'En vivo']);
SRV_TABS.push(['movilidad', 'Movilidad'], ['publicos', 'Servicios públicos'], ['simuladores', 'Simuladores']);
Object.assign(SRV_INFO, {
  envivo: ['🔴', 'En vivo', 'Hechos y sus actualizaciones'],
  movilidad: ['🚦', 'Movilidad', 'Accidentes, vías y transporte'],
  publicos: ['💡', 'Servicios públicos', 'Luz, agua y alertas'],
  simuladores: ['🧮', 'Simuladores', 'Créditos, ahorro y liquidación'],
});
window.SRV_EXTRA = {};

/* ═════ Deportes: pestañas LigaPro Ecuador y Copa Libertadores, con tabla de posiciones ═════ */
window.SRV_LIGA = '';
const LIGAS_UI = { ligapro: { nombre: 'LigaPro Ecuador', ico: '🇪🇨' }, libertadores: { nombre: 'Copa Libertadores', ico: '🏆' } };
const chipsDeportes = () => `<div class="pchips"><button onclick="SRV_LIGA='';SRV_ALL=true;srvTab('deportes')">Todo el mundo</button><button onclick="SRV_LIGA='';SRV_ALL=false;srvTab('deportes')">Ligas principales</button>${Object.entries(LIGAS_UI).map(([k, l]) => `<button class="${SRV_LIGA === k ? 'on' : ''}" onclick="SRV_LIGA='${k}';srvTab('deportes')">${l.nombre}</button>`).join('')}</div>`;
function tablaHtml(t) {
  const notas = new Map();
  const cuerpo = t.grupos.map(g => `${t.grupos.length > 1 ? `<h4 style="margin:14px 0 4px">${esc(g.nombre)}</h4>` : ''}<div class="v45scroll"><table class="v45tbl tpos"><tr><th>#</th><th>Equipo</th><th class="n" title="Partidos jugados">PJ</th><th class="n" title="Ganados">G</th><th class="n" title="Empatados">E</th><th class="n" title="Perdidos">P</th><th class="n" title="Goles a favor">GF</th><th class="n" title="Goles en contra">GC</th><th class="n" title="Diferencia de goles">DG</th><th class="n" title="Puntos"><b>Pts</b></th></tr>
   ${g.filas.map(f => { if (f.nota) notas.set(f.nota.texto, f.nota.color || '#888'); return `<tr><td style="border-left:4px solid ${f.nota && f.nota.color ? esc(f.nota.color) : 'transparent'}">${f.pos}</td><td class="eq">${f.escudo ? `<img src="${safeUrl(f.escudo)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}<span>${esc(f.equipo)}</span></td><td class="n">${f.pj}</td><td class="n">${f.g}</td><td class="n">${f.e}</td><td class="n">${f.p}</td><td class="n">${f.gf}</td><td class="n">${f.gc}</td><td class="n">${f.dif > 0 ? '+' : ''}${f.dif}</td><td class="n"><b>${f.pts}</b></td></tr>`; }).join('')}</table></div>`).join('');
  const leyenda = notas.size ? `<div class="v45meta" style="margin-top:6px">${[...notas].map(([t2, c]) => `<span style="display:inline-block;width:10px;height:10px;background:${esc(c)};border-radius:2px;margin:0 4px 0 10px"></span>${esc(t2)}`).join('')}</div>` : '';
  return cuerpo + leyenda;
}
const MEDALLA = { 1: '🥇', 2: '🥈', 3: '🥉' };
function podioHtml(rt) {
  if (!rt.podio || !rt.podio.length) return '';
  return `<section class="v45card" style="border-color:var(--am)"><h4 style="margin-top:0">${rt.estado === 'finalizada' ? '🏆 Torneo finalizado' : 'Posiciones de honor'} · temporada ${esc(rt.temporada || '')}</h4>
  ${rt.resumen ? `<p class="v45meta" style="margin:0 0 8px">${esc(rt.resumen)}</p>` : ''}
  <div class="v45grid">${rt.podio.map(p => `<div style="border:1px solid var(--bd2);border-radius:10px;padding:10px;background:var(--soft)"><div style="font-size:12px;color:var(--mute)">${MEDALLA[p.lugar] || ''} ${esc(p.etiqueta)}</div><div style="font:800 16px 'Sora',sans-serif;margin:3px 0">${esc(p.equipo)}</div>${p.detalle ? `<div class="v45meta">${esc(p.detalle)}</div>` : ''}</div>`).join('')}</div></section>`;
}
function faseTablaHtml(f) {
  const filas = f.filas || [];
  const tiene = k => filas.some(x => x[k] !== undefined && x[k] !== null);
  const cols = ['pj', 'g', 'e', 'p', 'gf', 'gc'].filter(tiene), conDif = tiene('dif'), conNota = filas.some(x => x.nota && x.nota.texto);
  const th = { pj: 'PJ', g: 'G', e: 'E', p: 'P', gf: 'GF', gc: 'GC' };
  return `<h4 style="margin:16px 0 4px">${esc(f.nombre)}</h4>${f.nota ? `<p class="v45meta" style="margin:0 0 4px">${esc(f.nota)}</p>` : ''}<div class="v45scroll"><table class="v45tbl tpos"><tr><th>#</th><th>Equipo</th>${cols.map(c => `<th class="n">${th[c]}</th>`).join('')}${conDif ? '<th class="n" title="Diferencia de goles">DG</th>' : ''}<th class="n"><b>Pts</b></th>${conNota ? '<th>Clasificación</th>' : ''}</tr>
  ${filas.map(x => `<tr><td style="border-left:4px solid ${x.nota && x.nota.color ? esc(x.nota.color) : 'transparent'}">${x.pos}</td><td class="eq">${x.escudo ? `<img src="${safeUrl(x.escudo)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}<span>${esc(x.equipo)}</span></td>${cols.map(c => `<td class="n">${x[c] ?? ''}</td>`).join('')}${conDif ? `<td class="n">${x.dif == null ? '' : (x.dif > 0 ? '+' : '') + x.dif}</td>` : ''}<td class="n"><b>${x.pts}</b></td>${conNota ? `<td class="v45meta">${x.nota ? esc(x.nota.texto) : ''}</td>` : ''}</tr>`).join('')}</table></div>`;
}
function faseLlaveHtml(f) {
  return `<h4 style="margin:16px 0 4px">${esc(f.nombre)}</h4><div class="v45grid">${(f.cruces || []).map(c => { const gan = n => c.ganador && c.ganador === n; const sty = n => (gan(n) ? 'font-weight:800' : 'color:var(--mute)');
    return `<div class="v45card" style="margin:0"><div style="${sty(c.a)}">${gan(c.a) ? '✓ ' : ''}${esc(c.a)}</div><div style="${sty(c.b)}">${gan(c.b) ? '✓ ' : ''}${esc(c.b)}</div>
    <div class="v45meta" style="margin-top:6px">${c.unico ? `Resultado: <b>${esc(c.unico)}</b>` : `Ida ${esc(c.ida || '–')} · Vuelta ${esc(c.vuelta || '–')} · Global <b>${esc(c.global || '–')}</b>`}${c.detalle ? `<br>${esc(c.detalle)}` : ''}</div></div>`; }).join('')}</div>`;
}
const fasesHtml = rt => (rt.fases || []).map(f => (f.tipo === 'llave' ? faseLlaveHtml(f) : faseTablaHtml(f))).join('');
const _srvDeportesBase = srvDeportes;
srvDeportes = async function (b) {
  if (!SRV_LIGA || !LIGAS_UI[SRV_LIGA]) return _srvDeportesBase(b);
  const liga = SRV_LIGA, cfg = LIGAS_UI[liga];
  const pintar = async () => {
    const [rt, rp] = await Promise.all([fetch(API + '/tablas/' + liga).then(async r => { const j = await r.json().catch(() => ({})); return r.ok && j.ok ? j : { error: j.error || ('Error ' + r.status), detalle: j.detalle || [] }; }).catch(e => ({ error: e.message, detalle: [] })), fetch(API + '/deportes').then(r => r.json()).catch(() => ({ ok: false }))]);
    const P = ((rp && rp.partidos) || []).filter(p => p.liga === cfg.nombre);
    const tm = (t, m) => `<div class="tm">${t.escudo ? `<img src="${safeUrl(t.escudo)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : '<i class="tmx"></i>'}<span>${esc(t.nombre)}</span>${m ? `<b>${esc(t.goles || '0')}</b>` : ''}</div>`;
    const card = p => { const m = p.estado !== 'pre'; const href = safeUrl(p.url) || `https://www.espn.com/soccer/match/_/gameId/${encodeURIComponent(p.id)}`; return `<a class="pt ${p.estado === 'in' ? 'live' : ''}" href="${href}" target="_blank" rel="noopener noreferrer"><div class="pl2"><span>${esc(p.liga)}</span><span>${p.estado === 'in' ? '<i class="lv">● EN VIVO</i> ' + esc(p.detalle) : p.estado === 'post' ? esc((p.detalle || 'Final') + ' · ' + fhora(p.fecha)) : esc(fhora(p.fecha))}</span></div>${tm(p.local, m)}${tm(p.visita, m)}<div class="pgo">${p.estado === 'in' ? 'Seguir en vivo' : p.estado === 'post' ? 'Ver resumen' : 'Ver partido'} ↗</div></a>`; };
    const sec = (t, l, c) => l.length ? `<section class="psec"><h4><span class="dot ${c}"></span>${t} <em>${l.length}</em></h4><div class="pgrid">${l.map(card).join('')}</div></section>` : '';
    const hayUlt = rt && !rt.error && Array.isArray(rt.ultimos) && rt.ultimos.length;
    const vivo = P.filter(p => p.estado === 'in'), prox = P.filter(p => p.estado === 'pre'), fin = hayUlt ? rt.ultimos : P.filter(p => p.estado === 'post');
    const hayFases = rt && !rt.error && Array.isArray(rt.fases) && rt.fases.length;
    const cab = rt && !rt.error ? `<p class="v45meta">${rt.desde_respaldo ? '⚠ No se pudo consultar las fuentes ahora; se muestra la última copia guardada (' + esc(new Date(rt.actualizado_en).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })) + '). ' : 'Actualizada ' + esc(timeAgo(rt.actualizado_en)) + '. '}Fuente: ${esc(rt.fuente_final || 'ESPN')}. Se renueva cada semana y al consultarla si pasaron más de 6 horas; cuando empiece la nueva temporada parte desde cero.</p>` : '';
    const gruposHtml = rt && !rt.error && rt.grupos && rt.grupos.length && !(liga === 'ligapro' && hayFases) ? `<h4 style="margin:16px 0 2px">${liga === 'libertadores' && hayFases ? 'Fase de grupos' : 'Tabla de posiciones'}${rt.temporada ? ' · temporada ' + esc(rt.temporada) : ''}</h4>${tablaHtml(rt)}${rt.origen === 'calculada' ? `<p class="rd-note">Tabla calculada por EcuaNews con los resultados oficiales publicados por ESPN${liga === 'ligapro' ? ' (acumulada de todos los partidos de la temporada)' : ' (fase de grupos)'}.</p>` : ''}` : '';
    const tabla = rt && !rt.error && (hayFases || gruposHtml)
      ? cab + podioHtml(rt) + fasesHtml(rt) + gruposHtml
      : `<div class="srvmsg">La tabla de posiciones no está disponible ahora mismo. Se reintentará sola.${rt && rt.error ? `<br><small>Motivo: ${esc(rt.error)}</small>` : ''}</div>${rt && rt.detalle && rt.detalle.length ? `<details class="v45meta"><summary>Detalle técnico</summary>${rt.detalle.map(x => `<div>${esc(x)}</div>`).join('')}</details>` : ''}`;
    b.innerHTML = chipsDeportes() + `<div class="econtop"><div><h4>${cfg.ico} ${esc(cfg.nombre)}</h4></div></div>` +
      (vivo.length || prox.length || fin.length ? sec('En vivo ahora', vivo, 'r') + sec('Próximos partidos', prox, 'a') + sec(hayUlt && !vivo.length && !prox.length ? 'Últimos partidos de la temporada' : 'Resultados recientes', fin, 'g') + (!vivo.length && !prox.length ? `<p class="v45meta">No hay partidos programados por ahora. Se mostrará el calendario cuando empiece la nueva temporada.</p>` : '') : `<div class="srvmsg">No hay partidos de ${esc(cfg.nombre)} registrados todavía.</div>`) + tabla +
      `<div class="rd-note">Datos: ESPN. Toca un partido para abrirlo en ESPN.</div><div class="srvact"><button class="srvbtn" onclick="closeSrv();setCat('deportes')">Ver noticias de Deportes</button></div>`;
  };
  await pintar();
  if (!b.isConnected) return; clearInterval(SRV_TIMER); SRV_TIMER = setInterval(() => { if (SRV_TAB !== 'deportes' || SRV_LIGA !== liga || document.hidden) return; pintar().catch(() => {}); }, 60000);
};
const stLiga = document.createElement('style');
stLiga.textContent = '.tpos td.eq{display:flex;gap:8px;align-items:center;min-width:160px;border-bottom:0}.tpos tr{border-bottom:1px solid var(--bd)}.tpos img{width:20px;height:20px;object-fit:contain;flex:none}.tpos td,.tpos th{padding:7px 6px}';
document.head.appendChild(stLiga);

/* ═════ 1 · Centro de noticias en tiempo real ═════ */
let VIVO = { estado: 'todas', cat: 'todas', data: null };
async function cargarVivo() { VIVO.data = await get(`/en-vivo?horas=24&limit=60${VIVO.cat !== 'todas' ? '&categoria=' + VIVO.cat : ''}`); }
const ETQ_ESTADO = { nueva: 'Nueva', ampliada: 'Ampliada', en_desarrollo: 'En desarrollo', estable: 'Sin cambios recientes' };
const ETQ_TIPO = { primera: 'Primera publicación', ampliacion: 'Amplía', repeticion: 'Repite lo ya publicado' };
function pintarVivo(b) {
  const d = VIVO.data, r = d.resumen;
  let hs = d.historias; if (VIVO.estado !== 'todas') hs = hs.filter(h => h.estado === VIVO.estado);
  const cat = TEMAS.map(c => [c, CAT_NOMBRE[c]]);
  b.innerHTML = `<div class="econtop"><div><h4>Centro de noticias en vivo</h4><p class="srvhelp">Cada hecho aparece una sola vez, con su hora de primera publicación, su última actualización y qué medios aportaron datos nuevos. Se actualiza solo cada minuto.</p></div></div>
  <div class="v45sum"><span><b>${r.nuevas}</b>nuevas</span><span><b>${r.ampliadas}</b>ampliadas</span><span><b>${r.en_desarrollo}</b>en desarrollo</span><span><b>${d.total_historias}</b>hechos · ${d.analizadas} notas</span></div>
  ${chips([['todas', 'Todos'], ['nueva', 'Nuevas'], ['ampliada', 'Ampliadas'], ['en_desarrollo', 'En desarrollo']], VIVO.estado, 'vivoEstado')}
  <select class="v45sel" aria-label="Categoría" onchange="vivoCat(this.value)"><option value="todas">Todas las categorías</option>${cat.map(([k, l]) => `<option value="${k}" ${k === VIVO.cat ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
  ${hs.length ? hs.map((h, i) => `<article class="v45card"><span class="v45tag ${h.estado}">${ETQ_ESTADO[h.estado]}</span><span class="v45tag">${esc(CAT_NOMBRE[h.categoria] || h.categoria)}</span>${h.ciudad_label ? `<span class="v45tag">${esc(h.ciudad_label)}</span>` : ''}
   <h4><a href="${safeUrl(h.url)}" target="_blank" rel="noopener">${ct(h.titular)}</a></h4>
   <div class="v45meta">Primera publicación <b>${hh(h.primera_publicacion)}</b> · Última actualización <b>${hh(h.ultima_actualizacion)}</b> (${esc(timeAgo(h.ultima_actualizacion))}) · ${h.publicaciones} publicación${h.publicaciones === 1 ? '' : 'es'} · ${h.medios} medio${h.medios === 1 ? '' : 's'}${h.repeticiones ? ` · ${h.repeticiones} repiten lo mismo` : ''}${h.ampliaciones ? ` · <b>${h.ampliaciones} con datos nuevos</b>` : ''}</div>
   ${h.publicaciones > 1 ? `<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:600;font-size:13px">Cronología del hecho</summary><div class="v45tl">${h.cronologia.map(c => `<div class="t-${c.tipo}"><small>${hh(c.en)} · ${esc(c.medio)} · <b>${ETQ_TIPO[c.tipo]}</b></small><br><a href="${safeUrl(c.url)}" target="_blank" rel="noopener" style="color:inherit">${ct(c.titulo)}</a></div>`).join('')}</div></details>` : ''}</article>`).join('') : '<div class="srvmsg">No hay hechos con ese filtro en las últimas 24 horas.</div>'}
  ${aviso(d.aviso)}`;
}
window.vivoEstado = k => { VIVO.estado = k; pintarVivo($id('srvBody')); };
window.vivoCat = async k => { VIVO.cat = k; const b = $id('srvBody'); b.innerHTML = '<div class="srvmsg">Cargando…</div>'; await cargarVivo(); pintarVivo(b); };
SRV_EXTRA.envivo = async b => {
  await cargarVivo(); pintarVivo(b);
  if (!b.isConnected) return; SRV_TIMER = setInterval(async () => { if (SRV_TAB !== 'envivo' || document.hidden) return; try { const y = b.scrollTop; await cargarVivo(); pintarVivo(b); b.scrollTop = y; } catch (e) {} }, 60000);
};

/* ═════ 2 · Mapa interactivo de acontecimientos (provincia, cantón, tipo) ═════ */
const _srvMapaBase = srvMapa;
let MAPA = { tipo: '', data: null, sel: '' };
const ICO_TIPO = { accidente: '🚗', sismo: '🌋', incendio: '🔥', inundacion: '🌊', deslizamiento: '⛰️', via_cerrada: '🚧', obra: '🏗️', alerta: '🚨' };
function mapaDetalle(nombre) {
  const p = MAPA.data.provincias.find(x => x.nombre === nombre);
  if (!p) return `<div class="v45prov"><b>${esc(nombre)}</b><p class="srvhelp">Sin acontecimientos de este tipo en el período.</p></div>`;
  const et = Object.fromEntries(MAPA.data.tipos.map(t => [t.id, t.etiqueta]));
  return `<div class="v45prov"><h4>${esc(p.nombre)} · ${p.total} acontecimiento${p.total === 1 ? '' : 's'}</h4>
  <div>${Object.entries(p.por_tipo).map(([k, n]) => `<span class="v45tag">${ICO_TIPO[k] || ''} ${esc(et[k] || k)}: ${n}</span>`).join('')}</div>
  ${p.cantones.length ? `<p class="v45meta"><b>Cantones mencionados:</b> ${p.cantones.map(c => `${esc(c.nombre)} (${c.total})`).join(' · ')}</p>` : ''}
  ${p.ultimos.map(u => `<div style="padding:7px 0;border-top:1px solid var(--bd)"><small class="v45meta">${esc(u.medio || 'Medio')} · ${esc(timeAgo(u.publicado_en))}${u.cantones.length ? ' · ' + esc(u.cantones.join(', ')) : ''}</small><br><a href="${safeUrl(u.url)}" target="_blank" rel="noopener" style="color:inherit">${ct(u.titulo)}</a></div>`).join('')}</div>`;
}
function pintarMapa45(b) {
  const D = MAPA.data, P = MAPA_EC.p, g = MAPA_EC.gal, cuentas = {};
  D.provincias.forEach(p => { cuentas[p.nombre] = p.total; });
  const max = Math.max(1, ...P.map(p => cuentas[p.n] || 0));
  const col = n => `color-mix(in srgb,var(--am) ${Math.round(10 + ((cuentas[n] || 0) / max) * 80)}%,var(--soft))`;
  const lab = p => { const ls = p.n.length > 10 && p.n.includes(' ') ? p.n.split(' ') : [p.n]; const y = p.y - 4 - (ls.length - 1) * 5;
    return `<g class="pl" pointer-events="none"><text class="pvn" x="${p.x}" y="${y}">${ls.map((l, i) => `<tspan x="${p.x}" dy="${i ? 10 : 0}">${esc(l)}</tspan>`).join('')}</text><text class="pvc" x="${p.x}" y="${p.y + 10 + (ls.length - 1) * 5}">${cuentas[p.n] || 0}</text></g>`; };
  const orden = P.map(p => ({ n: p.n, c: cuentas[p.n] || 0 })).sort((a, c) => c.c - a.c || a.n.localeCompare(c.n, 'es'));
  const tipos = [['', 'Todos']].concat(D.tipos.map(t => [t.id, (ICO_TIPO[t.id] || '') + ' ' + t.etiqueta]));
  b.innerHTML = `<div class="econtop"><div><h4>Mapa de acontecimientos de Ecuador</h4><p class="srvhelp">Accidentes, sismos, incendios, inundaciones, deslizamientos, vías cerradas, obras y alertas de las últimas ${D.horas} horas, ubicados por provincia y cantón. Toca una provincia para ver el detalle.</p></div></div>
  <div class="subpills" role="tablist">${tipos.map(([k, l]) => `<button role="tab" aria-selected="${k === MAPA.tipo}" class="${k === MAPA.tipo ? 'on' : ''}" onclick="mapaTipo('${k}')">${esc(l)}${k && D.total_por_tipo[k] ? ` <small>(${D.total_por_tipo[k]})</small>` : ''}</button>`).join('')}</div>
  <div class="mapgrid"><div class="mapcard"><svg class="emap" viewBox="0 0 ${MAPA_EC.vb[0]} ${MAPA_EC.vb[1]}" role="img" aria-label="Mapa de Ecuador con acontecimientos por provincia">
   <rect class="gfr" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="8"/><text class="gtl" x="${g.x + 10}" y="${g.y + 16}">Islas Galápagos</text>
   ${P.map(p => `<path class="pv" tabindex="0" role="button" aria-label="${esc(p.n)}: ${cuentas[p.n] || 0} acontecimientos" style="fill:${col(p.n)}${MAPA.sel === p.n ? ';stroke:var(--fg);stroke-width:3' : ''}" d="${p.d}" onclick="mapaSel('${esc(p.n)}')" onkeydown="if(event.key==='Enter')mapaSel('${esc(p.n)}')"/>`).join('')}${P.map(lab).join('')}</svg></div>
  <div class="maprank"><h4>Provincias con más acontecimientos</h4><div class="mapleg"><span>menos</span><i></i><span>más</span></div>
   ${orden.map(o => `<button class="rk" onclick="mapaSel('${esc(o.n)}')"><span class="rkn">${esc(o.n)}</span><span class="rkb"><i style="width:${Math.max(2, Math.round(o.c / max * 100))}%"></i></span><b>${o.c}</b></button>`).join('')}</div></div>
  <div id="mapaDetalle">${MAPA.sel ? mapaDetalle(MAPA.sel) : ''}</div>
  ${MAPA.sel ? `<div class="introw" style="margin:10px 0"><button class="srvbtn" onclick="mapaVerNoticias('${esc(MAPA.sel)}')">Ver todas las noticias de ${esc(MAPA.sel)}</button></div>` : ''}
  <div class="rd-note">${D.con_evento} de ${D.analizadas} noticias describen un acontecimiento; ${D.sin_ubicar} no mencionan un lugar reconocible y no se muestran. ${esc(D.aviso)} Límites: Natural Earth (dominio público).</div>`;
}
window.mapaTipo = async k => { MAPA.tipo = k; const b = $id('srvBody'); try { MAPA.data = await get('/mapa/eventos?horas=72' + (k ? '&tipo=' + k : '')); pintarMapa45(b); } catch (e) { b.innerHTML = '<div class="srvmsg">No se pudo cargar el mapa de eventos.</div>'; } };
window.mapaSel = n => { MAPA.sel = n; pintarMapa45($id('srvBody')); setTimeout(() => { const el = $id('mapaDetalle'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 30); };
window.mapaVerNoticias = n => { const i = MAPA_EC.p.findIndex(p => p.n === n); if (i >= 0) srvProv(i); };
srvMapa = async function (b) {
  try { MAPA.data = await get('/mapa/eventos?horas=72' + (MAPA.tipo ? '&tipo=' + MAPA.tipo : '')); pintarMapa45(b); }
  catch (e) { await _srvMapaBase(b); }   // si el servidor aún no tiene el mapa de eventos, se muestra el mapa por noticias de siempre
};

/* ═════ 7 y 9 · Movilidad y servicios públicos (misma estructura) ═════ */
const CIU_KEY = 'ecua_srv_ciudad';
const ciuLeer = () => { try { const o = JSON.parse(localStorage.getItem(CIU_KEY) || '{}'); return { ciudad: typeof o.ciudad === 'string' ? o.ciudad : '', lugar: typeof o.lugar === 'string' ? o.lugar.slice(0, 40) : '' }; } catch (e) { return { ciudad: '', lugar: '' }; } };
const ciuQuery = est => est.ciudad === '__otra' ? (est.lugar ? '&lugar=' + encodeURIComponent(est.lugar) : '') : (est.ciudad && est.ciudad !== 'todas' ? '&ciudad=' + encodeURIComponent(est.ciudad) + '&lugar=' + encodeURIComponent(est.ciudad) : '');
function selCiudad(est, fn) {
  const opts = CITIES.filter(c => c[0] !== 'todas');
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0"><select class="v45sel" aria-label="Ciudad" onchange="${fn}(this.value)"><option value="">Todo el país</option>${opts.map(c => `<option value="${esc(c[0])}" ${est.ciudad === c[0] ? 'selected' : ''}>${esc(c[2] === 'Sto. Domingo' ? 'Santo Domingo' : c[2])}</option>`).join('')}<option value="__otra" ${est.ciudad === '__otra' ? 'selected' : ''}>Otra ciudad o cantón…</option></select>
  ${est.ciudad === '__otra' ? `<input id="${fn}In" class="v45sel" maxlength="40" placeholder="Escribe la ciudad o cantón" value="${esc(est.lugar || '')}" onkeydown="if(event.key==='Enter')${fn}Lugar(this.value)"><button class="srvbtn" onclick="${fn}Lugar($id('${fn}In').value)">Buscar</button>` : ''}</div>`;
}
function listaEventos(d, estado, fnTipo, fnProv, extraSelProv) {
  const items = d.eventos || d.items || [], et = Object.fromEntries(d.tipos.map(t => [t.id, t.etiqueta]));
  const sel = estado.tipo, filtrados = sel ? items.filter(i => i.tipos.includes(sel)) : items;
  const provs = PROVS().slice().sort((a, c) => a.localeCompare(c, 'es'));
  return `${selCiudad(estado, estado === MOV ? 'movCiu' : 'pubCiu')}${d.total_todas != null && d.ciudad !== 'todas' ? `<p class="v45meta">Mostrando avisos de <b>${esc(d.ciudad === 'quito' ? 'Quito' : d.ciudad)}</b>: ${d.total} de ${d.total_todas} en el país.</p>` : ''}${chips([['', 'Todos', items.length]].concat(d.tipos.map(t => [t.id, t.etiqueta, d.por_tipo[t.id] || 0])), sel, fnTipo)}
  ${extraSelProv ? `<select class="v45sel" aria-label="Provincia" onchange="${fnProv}(this.value)"><option value="">Todo el país</option>${provs.map(p => `<option ${p === estado.prov ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>` : ''}
  ${filtrados.length ? filtrados.map(i => `<article class="v45card">${i.tipos.map(t => `<span class="v45tag">${esc(et[t] || t)}</span>`).join('')}${i.institucional ? '<span class="v45tag nueva">Fuente institucional</span>' : ''}<span class="v45tag ${i.estado}">${ETQ_ESTADO[i.estado]}</span>
   <h4><a href="${safeUrl(i.url)}" target="_blank" rel="noopener">${ct(i.titular)}</a></h4>
   <div class="v45meta">${esc(i.medio)} · publicado ${hh(i.primera_publicacion)} · actualizado ${esc(timeAgo(i.ultima_actualizacion))}${i.medios > 1 ? ` · ${i.medios} medios` : ''}${(i.cantones.length || i.provincias.length) ? ' · 📍 ' + esc((i.cantones.length ? i.cantones : i.provincias).join(', ')) : ''}</div></article>`).join('') : '<div class="srvmsg">No hay avisos con ese filtro en el período.</div>'}
  ${aviso(d.aviso)}`;
}
let MOV = { tipo: '', prov: '', ...ciuLeer(), d: null }, PUB = { tipo: '', ...ciuLeer(), d: null };
const ciuGuardar = est => { try { localStorage.setItem(CIU_KEY, JSON.stringify({ ciudad: est.ciudad, lugar: est.lugar })); } catch (x) {} };
async function pintarMov(b) { if (!MOV.d) MOV.d = await get('/movilidad?horas=24' + (MOV.prov ? '&provincia=' + encodeURIComponent(MOV.prov) : '') + ciuQuery(MOV)); b.innerHTML = `<div class="econtop"><div><h4>Tránsito y movilidad</h4><p class="srvhelp">Accidentes, vías cerradas, deslizamientos, estado de carreteras y transporte público de las últimas 24 horas, tomados de medios, ANT, Policía, ECU 911 y municipios.</p></div></div>` + listaEventos(MOV.d, MOV, 'movTipo', 'movProv', true); }
window.movTipo = k => { MOV.tipo = k; pintarMov($id('srvBody')); };
window.movProv = async p => { MOV.prov = p; MOV.d = null; await pintarMov($id('srvBody')); };
SRV_EXTRA.movilidad = async b => { MOV.d = null; await pintarMov(b); if (!b.isConnected) return; SRV_TIMER = setInterval(async () => { if (SRV_TAB !== 'movilidad' || document.hidden) return; try { MOV.d = null; await pintarMov(b); } catch (e) {} }, 120000); };
async function pintarPub(b) { if (!PUB.d) PUB.d = await get('/servicios-publicos?horas=72' + ciuQuery(PUB)); b.innerHTML = `<div class="econtop"><div><h4>Servicios públicos y alertas ciudadanas</h4><p class="srvhelp">Cortes de energía, suspensiones de agua, alertas meteorológicas, estado de servicios y comunicados de municipios y prefecturas (últimas 72 horas).</p></div></div>` + listaEventos(PUB.d, PUB, 'pubTipo', '', false) + (PUB.d.fuentes_institucionales && PUB.d.fuentes_institucionales.length ? `<p class="rd-note">Fuentes institucionales monitoreadas: ${esc(PUB.d.fuentes_institucionales.join(', '))}.</p>` : ''); }
window.pubTipo = k => { PUB.tipo = k; pintarPub($id('srvBody')); };
const cambiarCiudad = (est, pintarFn) => async v => { est.ciudad = v; if (v !== '__otra') est.lugar = ''; ciuGuardar(est); est.d = null; if (v === '__otra') { pintarFn($id('srvBody')); return; } await pintarFn($id('srvBody')); };
const cambiarLugar = (est, pintarFn) => async v => { est.lugar = String(v || '').trim().slice(0, 40); ciuGuardar(est); if (est.lugar.length < 3) { showToast('Escribe al menos 3 letras'); return; } est.d = null; await pintarFn($id('srvBody')); };
window.pubCiu = v => cambiarCiudad(PUB, pintarPub)(v); window.pubCiuLugar = v => cambiarLugar(PUB, pintarPub)(v);
window.movCiu = v => cambiarCiudad(MOV, pintarMov)(v); window.movCiuLugar = v => cambiarLugar(MOV, pintarMov)(v);
SRV_EXTRA.publicos = async b => { PUB.d = null; await pintarPub(b); };

/* ═════ 4 · Simuladores financieros y laborales ═════ */
let SIMSUB = 'credito', SIMX = { tasas: null, sbu: null };
const SIM_SUBS = [['credito', 'Cuotas de crédito'], ['vivienda', 'Vivienda (BIESS / banco)'], ['plazo', 'Plazo fijo'], ['decimos', 'Décimos'], ['liquidacion', 'Liquidación laboral'], ['comparador', 'Comparar tasas']];
const val = i => { const e = $id(i); return e ? e.value : ''; };
const campo = (id, et, v, extra = '') => `<label class="v45fld">${et}<input id="${id}" value="${v ?? ''}" ${extra}></label>`;
const err = m => `<p class="srvmsg" role="alert">${esc(m)}</p>`;
const tarjetas = l => `<div class="simresults">${l.map(([t, v]) => `<div class="simresult"><small>${esc(t)}</small><b>${v}</b></div>`).join('')}</div>`;
async function simDatos() {
  if (!SIMX.tasas) { try { SIMX.tasas = (typeof TASA_DATA !== 'undefined' && TASA_DATA) ? TASA_DATA : await (await fetch(`${API}/tasas`)).json(); } catch (e) { SIMX.tasas = { tasas: [] }; } }
  if (SIMX.sbu === null) { try { const j = await (await fetch(`${API}/indicadores`)).json(); const x = (j.indicadores || []).find(i => i.clave === 'sbu'); SIMX.sbu = x ? Number(String(x.valor).replace(',', '.')) : 0; } catch (e) { SIMX.sbu = 0; } }
}
const tasaRef = re => { const f = ((SIMX.tasas && SIMX.tasas.tasas) || []).filter(x => x.tipo === 'hipotecario' && re.test(x.entidad) && x.tasa > 0); return f.length ? Number(f.sort((a, c) => a.tasa - c.tasa)[0].tasa) : ''; };
function pintarSim(b) {
  const sub = SIMSUB, pills = `<div class="subpills" role="tablist">${SIM_SUBS.map(([k, l]) => `<button role="tab" aria-selected="${k === sub}" class="${k === sub ? 'on' : ''}" onclick="simSub('${k}')">${esc(l)}</button>`).join('')}</div>`;
  let f = '';
  if (sub === 'credito') f = `<p class="srvhelp">Calcula la cuota mensual de un crédito de consumo, automotriz o cualquier préstamo. Sistema francés (cuota fija) o alemán (capital fijo).</p><div class="v45grid">${campo('smMonto', 'Monto (USD)', 10000, 'inputmode="decimal"')}${campo('smTasa', 'Tasa anual (%)', 15.5, 'inputmode="decimal"')}${campo('smMeses', 'Plazo (meses)', 36, 'inputmode="numeric"')}${campo('smSeguro', 'Seguro mensual sobre saldo (%) opcional', 0, 'inputmode="decimal"')}<label class="v45fld">Sistema<select id="smSistema"><option value="frances">Francés (cuota fija)</option><option value="aleman">Alemán (capital fijo)</option></select></label></div><button class="srvbtn" onclick="simCalc()">Calcular cuotas</button>`;
  if (sub === 'vivienda') f = `<p class="srvhelp">Simula un crédito de vivienda con entrada. Precargamos la menor tasa publicada del BIESS o de bancos; puedes cambiarla. El BIESS financia hasta cierto porcentaje del valor: confirma el límite vigente.</p><div class="v45grid">${campo('smValor', 'Valor de la vivienda (USD)', 120000, 'inputmode="decimal"')}${campo('smEntrada', 'Entrada (%)', 20, 'inputmode="decimal"')}${campo('smTasa', 'Tasa anual (%)', tasaRef(/biess/i) || tasaRef(/./) || 8, 'inputmode="decimal"')}${campo('smAnios', 'Plazo (años)', 20, 'inputmode="numeric"')}${campo('smSeguro', 'Seguro mensual (%) opcional', 0, 'inputmode="decimal"')}${campo('smMaxFin', 'Financiamiento máximo de la entidad (%)', 100, 'inputmode="decimal"')}</div><button class="srvbtn" onclick="simCalc()">Calcular</button>`;
  if (sub === 'plazo') f = `<p class="srvhelp">Interés de un depósito a plazo fijo (interés simple sobre año de 360 días). Revisa en la pestaña Tasas de interés qué paga cada entidad.</p><div class="v45grid">${campo('smCapital', 'Capital (USD)', 5000, 'inputmode="decimal"')}${campo('smTasa', 'Tasa anual (%)', 6, 'inputmode="decimal"')}${campo('smDias', 'Plazo (días)', 180, 'inputmode="numeric"')}${campo('smRet', 'Retención del interés (%) opcional', 0, 'inputmode="decimal"')}</div><button class="srvbtn" onclick="simCalc()">Calcular interés</button>`;
  if (sub === 'decimos') f = `<p class="srvhelp">Décimo tercero (1/12 de lo ganado en el año) y décimo cuarto (1 SBU por año).</p><div class="v45grid">${campo('smRem', 'Remuneración mensual (USD)', 800, 'inputmode="decimal"')}${campo('smMeses', 'Meses trabajados en el período (1–12)', 12, 'inputmode="numeric"')}${campo('smSbu', 'SBU vigente (USD)', SIMX.sbu || 482, 'inputmode="decimal"')}${campo('smDias', 'Días trabajados para el 14.º (1–360)', 360, 'inputmode="numeric"')}</div><button class="srvbtn" onclick="simCalc()">Calcular décimos</button>${SIMX.sbu ? '' : '<p class="rd-note">No se pudo leer el SBU del sitio: se precargó un valor referencial. Confírmalo con el Ministerio del Trabajo.</p>'}`;
  if (sub === 'liquidacion') f = `<p class="srvhelp">Estimación de lo que corresponde al terminar un contrato: décimos proporcionales, vacaciones y, según la causa, indemnización y bonificación por desahucio.</p><div class="v45grid">${campo('smRem', 'Última remuneración mensual (USD)', 900, 'inputmode="decimal"')}${campo('smSbu', 'SBU vigente (USD)', SIMX.sbu || 482, 'inputmode="decimal"')}${campo('smIni', 'Fecha de ingreso', '', 'type="date"')}${campo('smFin', 'Fecha de salida', '', 'type="date"')}<label class="v45fld">Causa de la salida<select id="smCausa"><option value="renuncia">Renuncia voluntaria</option><option value="desahucio">Desahucio (aviso con 15 días)</option><option value="despido">Despido intempestivo</option><option value="mutuo">Mutuo acuerdo</option></select></label><label class="v45fld">Región (décimo 14.º)<select id="smRegion"><option value="sierra">Sierra y Oriente</option><option value="costa">Costa y Galápagos</option></select></label>${campo('smPend', 'Días trabajados sin pagar del último mes', 0, 'inputmode="numeric"')}${campo('smVac', 'Días de vacaciones ya tomados (total)', 0, 'inputmode="decimal"')}${campo('smDesc', 'Descuentos (préstamos, anticipos) USD', 0, 'inputmode="decimal"')}</div><label class="v45chk"><input type="checkbox" id="smFondos"> Mis fondos de reserva no se depositaron ni se pagaron (se calculan después del primer año)</label><button class="srvbtn" onclick="simCalc()">Calcular liquidación</button>`;
  if (sub === 'comparador') f = `<p class="srvhelp">Compara el costo de un mismo crédito hipotecario con las tasas publicadas por cada entidad cargada en EcuaNews.</p><div class="v45grid">${campo('smMonto', 'Monto del préstamo (USD)', 100000, 'inputmode="decimal"')}${campo('smAnios', 'Plazo (años)', 20, 'inputmode="numeric"')}</div><button class="srvbtn" onclick="simCalc()">Comparar entidades</button>`;
  b.innerHTML = `<div class="econtop"><div><h4>Simuladores de Ecuador</h4></div></div>${pills}<section class="simbox">${f}<div id="smOut" aria-live="polite"></div></section><p class="rd-note">Estimaciones informativas: no son una oferta, aprobación ni asesoría financiera o legal. Confirma siempre con la entidad financiera o con el Ministerio del Trabajo.</p>`;
}
window.simSub = k => { SIMSUB = k; pintarSim($id('srvBody')); };
window.simCalc = () => {
  const out = $id('smOut'), S = window.SIM; if (!out) return;
  let r;
  if (SIMSUB === 'credito') { r = S.credito({ monto: val('smMonto'), tasaAnual: val('smTasa'), meses: val('smMeses'), sistema: val('smSistema'), seguroMensualPct: val('smSeguro'), tabla: true });
    if (!r.ok) return out.innerHTML = err(r.error);
    out.innerHTML = tarjetas([[r.sistema === 'aleman' ? 'Primera cuota' : 'Cuota mensual', usd(r.primeraCuota)], ...(r.sistema === 'aleman' ? [['Última cuota', usd(r.ultimaCuota)]] : []), ['Intereses totales', usd(r.intereses)], ['Total a pagar', usd(r.total + (r.seguros || 0))]]) +
      `<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Tabla de amortización (${r.meses} cuotas)</summary><div class="v45scroll"><table class="v45tbl"><tr><th>N.º</th><th class="n">Cuota</th><th class="n">Capital</th><th class="n">Interés</th><th class="n">Saldo</th></tr>${r.tabla.map(x => `<tr><td>${x.n}</td><td class="n">${usd(x.cuota)}</td><td class="n">${usd(x.capital)}</td><td class="n">${usd(x.interes)}</td><td class="n">${usd(x.saldo)}</td></tr>`).join('')}</table></div></details>`; }
  if (SIMSUB === 'vivienda') { r = S.vivienda({ valor: val('smValor'), entradaPct: val('smEntrada'), tasaAnual: val('smTasa'), anios: val('smAnios'), seguroMensualPct: val('smSeguro'), maxFinanciamientoPct: S.num(val('smMaxFin')) || 100 });
    if (!r.ok) return out.innerHTML = err(r.error);
    out.innerHTML = tarjetas([['Entrada a pagar', usd(r.entrada)], ['Monto del préstamo', usd(r.monto)], ['Cuota mensual', usd(r.primeraCuota)], ['Intereses totales', usd(r.intereses)], ['Total pagado (préstamo)', usd(r.total)]]) + (r.aviso ? `<p class="srvmsg" role="alert">${esc(r.aviso)}</p>` : ''); }
  if (SIMSUB === 'plazo') { r = S.plazoFijo({ capital: val('smCapital'), tasaAnual: val('smTasa'), dias: val('smDias'), retencionPct: val('smRet') });
    if (!r.ok) return out.innerHTML = err(r.error);
    out.innerHTML = tarjetas([['Interés ganado', usd(r.interes)], ['Interés neto', usd(r.interesNeto)], ['Total al vencimiento', usd(r.total)], ['Rendimiento del plazo', r.rendimientoPct.toLocaleString('es-EC') + ' %']]); }
  if (SIMSUB === 'decimos') { const a = S.decimoTercero({ remuneracionMensual: val('smRem'), mesesTrabajados: val('smMeses') }), c = S.decimoCuarto({ sbu: val('smSbu'), diasTrabajados: val('smDias') });
    if (!a.ok) return out.innerHTML = err(a.error); if (!c.ok) return out.innerHTML = err(c.error);
    out.innerHTML = tarjetas([['Décimo tercero', usd(a.valor)], ['Décimo cuarto', usd(c.valor)]]) + `<p class="rd-note">${esc(a.nota)}<br>${esc(c.nota)}</p>`; }
  if (SIMSUB === 'liquidacion') { r = S.liquidacion({ remuneracion: val('smRem'), sbu: val('smSbu'), inicio: val('smIni'), fin: val('smFin'), causa: val('smCausa'), region: val('smRegion'), diasPendientes: val('smPend'), vacacionesTomadas: val('smVac'), descuentos: val('smDesc'), fondosAdeudados: $id('smFondos').checked });
    if (!r.ok) return out.innerHTML = err(r.error);
    out.innerHTML = `<div class="v45scroll"><table class="v45tbl"><tr><th>Concepto</th><th class="n">Valor</th></tr>${r.lineas.map(l => `<tr><td>${esc(l.concepto)}<br><small class="v45meta">${esc(l.detalle)}</small></td><td class="n">${usd(l.valor)}</td></tr>`).join('')}<tr><td><b>Total estimado</b></td><td class="n"><b>${usd(r.bruto)}</b></td></tr>${r.descuentos ? `<tr><td>Descuentos</td><td class="n">− ${usd(r.descuentos)}</td></tr><tr><td><b>Neto a recibir</b></td><td class="n"><b>${usd(r.neto)}</b></td></tr>` : ''}</table></div><p class="rd-note">Tiempo de servicio: ${r.aniosServicio.toLocaleString('es-EC')} años (${r.diasTrabajados} días en año de 360).<br>${r.notas.map(esc).join('<br>')}</p>`; }
  if (SIMSUB === 'comparador') { const filas = ((SIMX.tasas && SIMX.tasas.tasas) || []).filter(x => x.tipo === 'hipotecario' && x.categoria_entidad !== 'sistema' && x.estado_frescura !== 'desactualizado' && x.tasa > 0);
    const c = S.compararTasas({ monto: val('smMonto'), anios: val('smAnios'), filas });
    if (!c.length) return out.innerHTML = err('No hay tasas vigentes cargadas o los datos no son válidos.');
    out.innerHTML = `<div class="v45scroll"><table class="v45tbl"><tr><th>Entidad</th><th class="n">Tasa</th><th class="n">Cuota</th><th class="n">Intereses</th><th class="n">Total</th></tr>${c.map((x, i) => `<tr><td>${i === 0 ? '🏆 ' : ''}${esc(x.entidad)}<br><small class="v45meta">${esc(x.producto)}</small></td><td class="n">${x.tasa.toLocaleString('es-EC')} %</td><td class="n">${usd(x.cuota)}</td><td class="n">${usd(x.intereses)}</td><td class="n">${usd(x.total)}</td></tr>`).join('')}</table></div><p class="rd-note">Con la tasa publicada por cada entidad; las condiciones reales (monto, plazo, perfil, seguros y comisiones) pueden variar.</p>`; }
};
SRV_EXTRA.simuladores = async b => { b.innerHTML = '<div class="srvmsg">Cargando simuladores…</div>'; await simDatos(); pintarSim(b); };

/* ═════ Conexión con renderSrv: las pestañas nuevas ═════ */
const _renderSrvOrig = renderSrv;
const srvBarra = () => {   // las pestañas originales también deben mostrar las nuevas en la barra y el menú
  const tabs = document.querySelector('#srvHead .srvtabs');
  if (tabs) tabs.innerHTML = SRV_TABS.map(t => `<button role="tab" aria-selected="${t[0] === SRV_TAB}" class="${t[0] === SRV_TAB ? 'on' : ''}" onclick="srvTab('${t[0]}')">${t[1]}</button>`).join('');
  const m = $id('srvMenu');
  if (m) m.innerHTML = SRV_TABS.map(t => { const i = SRV_INFO[t[0]]; return `<button class="srvmi ${t[0] === SRV_TAB ? 'on' : ''}" onclick="srvTab('${t[0]}')"><span class="mi-i" aria-hidden="true">${i[0]}</span><span><b>${i[1]}</b><small>${i[2]}</small></span></button>`; }).join('');
};
renderSrv = async function () {
  if (!SRV_EXTRA[SRV_TAB]) { await _renderSrvOrig(); srvBarra(); return; }
  clearInterval(SRV_TIMER);
  const tab = SRV_TAB;
  $id('srvHead').innerHTML = `<button class="srvham" id="srvHam" onclick="openSrvDrawer()" aria-label="Menú de servicios" aria-controls="srvDrawer"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><h2>Servicios<span class="srvcur"> · ${SRV_INFO[tab][1]}</span></h2><div class="srvtabs" role="tablist"></div><button class="rd-x" onclick="closeSrv()" aria-label="Cerrar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  srvBarra(); srvMenu(false);
  const b = srvCuerpoNuevo(); b.innerHTML = '<div class="srvmsg">Cargando…</div>';
  try { await SRV_EXTRA[tab](b); } catch (e) { if (SRV_TAB === tab) b.innerHTML = `<div class="srvmsg">No se pudo cargar esta sección (${esc(e.message)}). Si el servidor estaba dormido, espera un minuto e inténtalo de nuevo.</div>`; }
};

/* ═════ 3 · Mi EcuaNews: periódico personalizado ═════ */
const MI_KEY = 'ecua_mi_v1';
const miLeer = () => { try { const o = JSON.parse(localStorage.getItem(MI_KEY) || '{}'); return { ciudades: (o.ciudades || []).slice(0, 6), temas: (o.temas || []).slice(0, 10), abrir: !!o.abrir, t: o.t || 0 }; } catch (e) { return { ciudades: [], temas: [], abrir: false, t: 0 }; } };
function miGuardar(o, sync = true) { o.t = Date.now(); try { localStorage.setItem(MI_KEY, JSON.stringify(o)); } catch (e) { showToast('No se pudo guardar en este dispositivo'); } if (sync) miSync(o); }
async function miSync(o) {
  if (typeof sb === 'undefined' || !sb || !USER) return;
  try { const { error } = await sb.from('perfiles').upsert({ user_id: USER.id, ciudad, intereses: getInterests(), prefs: { ...o, seguir: getSeguimientos() }, actualizado_en: new Date().toISOString() }); if (error) throw error; }
  catch (e) { if (typeof syncProfile === 'function') syncProfile(); }   // si la columna prefs aún no existe, al menos se sincronizan ciudad e intereses
}
const _syncDownBase = syncDown;
syncDown = async function () {
  await _syncDownBase();
  try {
    const { data } = await sb.from('perfiles').select('prefs').eq('user_id', USER.id).maybeSingle();
    const p = data && data.prefs; if (!p) return;
    const loc = miLeer();
    if ((p.t || 0) > (loc.t || 0)) { localStorage.setItem(MI_KEY, JSON.stringify({ ciudades: p.ciudades || [], temas: p.temas || [], abrir: !!p.abrir, t: p.t })); if (Array.isArray(p.seguir)) saveSeguimientos(p.seguir); }
    else if (loc.t > (p.t || 0)) miSync(loc);
  } catch (e) {}
};
const miModal = document.createElement('div'); miModal.id = 'miModal'; miModal.setAttribute('role', 'dialog'); miModal.setAttribute('aria-modal', 'true'); miModal.setAttribute('aria-label', 'Mi EcuaNews');
miModal.onclick = e => { if (e.target === miModal) cerrarMi(); };
miModal.innerHTML = '<div class="intbox" id="miBox"></div>'; document.body.appendChild(miModal);
let MI_TAB = 'portada', MI_CACHE = null;
window.abrirMi = (tab) => { closeDrawer(); MI_TAB = tab || (miVacio() ? 'config' : 'portada'); document.body.style.overflow = 'hidden'; miModal.classList.add('show'); pintarMi(); };
window.cerrarMi = () => { miModal.classList.remove('show'); document.body.style.overflow = ''; };
const miVacio = () => { const o = miLeer(); return !o.ciudades.length && !o.temas.length && !getSeguimientos().length; };
function pintarMi() {
  const box = $id('miBox'), o = miLeer();
  const tabs = `<div class="subpills"><button class="${MI_TAB === 'portada' ? 'on' : ''}" onclick="miTab('portada')">Mi portada</button><button class="${MI_TAB === 'config' ? 'on' : ''}" onclick="miTab('config')">Configurar</button></div>`;
  box.innerHTML = `<h3>Mi EcuaNews</h3><p>Tu periódico personalizado: elige ciudades, temas, instituciones y personas. Funciona sin inteligencia artificial y se sincroniza entre tus dispositivos si inicias sesión.</p>${tabs}<div id="miCuerpo"></div><div class="introw" style="margin-top:12px"><button onclick="cerrarMi()">Cerrar</button></div>`;
  if (MI_TAB === 'config') {
    const ciu = CITIES.filter(c => c[0] !== 'todas');
    $id('miCuerpo').innerHTML = `<h4 style="margin:6px 0">Ciudades</h4><div>${ciu.map(c => `<button class="v45pill ${o.ciudades.includes(c[0]) ? 'on' : ''}" onclick="miTog('ciudades','${esc(c[0])}')">${esc(c[2])}</button>`).join('')}</div>
    <h4 style="margin:14px 0 6px">Temas</h4><div>${TEMAS.map(t => `<button class="v45pill ${o.temas.includes(t) ? 'on' : ''}" onclick="miTog('temas','${t}')">${esc(CAT_NOMBRE[t])}</button>`).join('')}</div>
    <h4 style="margin:14px 0 6px">Instituciones y personajes públicos que sigues</h4><div style="display:flex;gap:8px;margin:6px 0"><input id="miSeg" maxlength="60" placeholder="Ej. Asamblea Nacional, Banco Central, nombre de una persona" style="flex:1;min-width:0;padding:11px;border-radius:8px;border:1px solid var(--bd2);background:var(--bg);color:var(--fg)" onkeydown="if(event.key==='Enter')miAddSeg()"><button class="pri" onclick="miAddSeg()">Añadir</button></div>
    <div>${getSeguimientos().map((x, i) => `<span class="v45pill">${esc(x)} <button aria-label="Quitar ${esc(x)}" onclick="miDelSeg(${i})" style="background:none;border:0;color:inherit;cursor:pointer">×</button></span>`).join('') || '<p class="srvmsg">Todavía no sigues a nadie.</p>'}</div>
    <label class="v45chk"><input type="checkbox" ${o.abrir ? 'checked' : ''} onchange="miAbrir(this.checked)"> Abrir Mi portada al entrar a EcuaNews</label>
    <div class="introw" style="margin-top:12px"><button onclick="abrirAlertas()">Configurar alertas inteligentes</button><button class="pri" onclick="miTab('portada')">Ver mi portada</button></div>
    <p class="rd-note">Estas preferencias se guardan en este dispositivo${USER ? ' y en tu cuenta' : '. Inicia sesión (botón Ingresar) para sincronizarlas entre dispositivos'}. Las palabras que sigues también activan avisos de “Seguir temas y alertas”.</p>`;
  } else cargarPortadaMi();
}
window.miTab = t => { MI_TAB = t; pintarMi(); };
window.miTog = (k, v) => { const o = miLeer(), a = o[k], i = a.indexOf(v); i >= 0 ? a.splice(i, 1) : a.push(v); MI_CACHE = null; miGuardar(o); pintarMi(); };
window.miAddSeg = () => { const v = ($id('miSeg').value || '').trim(); if (!v) return; const a = getSeguimientos(); if (!a.some(x => x.toLowerCase() === v.toLowerCase())) a.push(v); saveSeguimientos(a); MI_CACHE = null; miGuardar(miLeer()); pintarMi(); };
window.miDelSeg = i => { const a = getSeguimientos(); a.splice(i, 1); saveSeguimientos(a); MI_CACHE = null; miGuardar(miLeer()); pintarMi(); };
window.miAbrir = v => { const o = miLeer(); o.abrir = v; miGuardar(o); };
const nrmT = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
async function cargarPortadaMi() {
  const cuerpo = $id('miCuerpo'), o = miLeer(), seguir = getSeguimientos();
  if (miVacio()) { cuerpo.innerHTML = '<div class="srvmsg">Aún no has elegido nada. Configura tus ciudades, temas y a quién seguir para armar tu portada.</div><div class="introw"><button class="pri" onclick="miTab(\'config\')">Configurar mi portada</button></div>'; return; }
  cuerpo.innerHTML = '<div class="loadwrap"><div class="spinner"></div><div class="loadtxt">Armando tu portada…</div></div>';
  try {
    if (!MI_CACHE || Date.now() - MI_CACHE.t > 120000) {
      const pedidos = [fetch(`${API}/noticias?limit=150&desde=72`).then(r => r.json())];
      o.ciudades.slice(0, 3).forEach(c => pedidos.push(fetch(`${API}/noticias?ciudad=${encodeURIComponent(c)}&solo=1&limit=40`).then(r => r.json())));
      const res = await Promise.all(pedidos.map(p => p.catch(() => ({ noticias: [] }))));
      const mapa = new Map(); res.forEach(j => (j.noticias || []).forEach(n => mapa.set(n.id, n)));
      MI_CACHE = { t: Date.now(), n: [...mapa.values()] };
    }
    const sg = seguir.map(nrmT), usados = new Set();
    const puntuar = n => { const tx = nrmT(`${n.titulo} ${n.resumen || ''}`); const h = (Date.now() - new Date(n.publicado_en)) / 36e5; const reco = 1 / (1 + h / 12);
      return { n, seg: sg.some(w => w && tx.includes(w)), ciu: o.ciudades.includes(n.ciudad), tema: o.temas.includes(n.categoria), r: reco }; };
    const todas = ocultarSilenciadas(MI_CACHE.n).map(puntuar);
    const seccion = (titulo, lista, max) => { const l = lista.filter(x => !usados.has(x.n.id)).sort((a, c) => c.r - a.r).slice(0, max); l.forEach(x => usados.add(x.n.id)); return l.length ? `<h4 style="margin:16px 0 4px">${titulo}</h4>${l.map(x => `<button class="archive-result" onclick="miAbrirNota('${esc(x.n.id)}')"><b>${ct(x.n.titulo)}</b><small>${esc(x.n.fuente_nombre || 'Medio')} · ${esc(x.n.ciudad_label || 'Ecuador')} · ${esc(CAT_NOMBRE[x.n.categoria] || '')} · ${esc(timeAgo(x.n.publicado_en))}</small></button>`).join('')}` : ''; };
    let html = seccion('Lo que sigues', todas.filter(x => x.seg), 8);
    for (const c of o.ciudades) { const ci = CITIES.find(x => x[0] === c); html += seccion('En ' + (ci ? ci[2] : c), todas.filter(x => x.n.ciudad === c), 6); }
    html += seccion('Tus temas', todas.filter(x => x.tema), 10);
    cuerpo.innerHTML = (html || '<div class="srvmsg">Todavía no hay noticias recientes que coincidan con tus preferencias.</div>') + '<p class="rd-note">Se ordena por coincidencia con lo que elegiste y por antigüedad. No usa inteligencia artificial ni rastrea lo que lees.</p>';
  } catch (e) { cuerpo.innerHTML = `<p role="alert">No se pudo armar tu portada: ${esc(e.message)}.</p><div class="introw"><button onclick="pintarMi()">Reintentar</button></div>`; }
}
window.miAbrirNota = id => { const n = (MI_CACHE && MI_CACHE.n || []).find(x => x.id === id); if (!n) return; indexNews([n]); cerrarMi(); openReader(n); };
/* Botón en el encabezado y en el menú */
(function () {
  const barra = $id('hActs'), ref = $id('btnSeg'); if (!barra) return;
  const b = document.createElement('button'); b.className = 'btnico'; b.id = 'btnMi'; b.title = 'Mi EcuaNews: tu periódico personalizado'; b.setAttribute('aria-label', 'Mi EcuaNews');
  b.onclick = () => abrirMi(); b.innerHTML = '<span class="ic" data-i="star"></span><span class="lbl"> Mi EcuaNews</span>';
  barra.insertBefore(b, ref || barra.firstChild); if (typeof fillIcons === 'function') fillIcons();
})();
if (miLeer().abrir && !miVacio() && !sessionStorage.getItem('ecua_mi_abierta')) { sessionStorage.setItem('ecua_mi_abierta', '1'); setTimeout(() => abrirMi('portada'), 1200); }

/* ═════ 5 · Alertas inteligentes configurables ═════ */
const AL_KEY = 'ecua_alert_prefs_v1';
const alLeer = () => { try { const o = JSON.parse(localStorage.getItem(AL_KEY) || '{}'); return { tipos: o.tipos || [], provincias: o.provincias || [], sismo_min: Number(o.sismo_min) || 0 }; } catch (e) { return { tipos: [], provincias: [], sismo_min: 0 }; } };
const alModal = document.createElement('div'); alModal.id = 'alModal'; alModal.setAttribute('role', 'dialog'); alModal.setAttribute('aria-modal', 'true'); alModal.onclick = e => { if (e.target === alModal) cerrarAlertas(); };
alModal.innerHTML = '<div class="intbox" id="alBox"></div>'; document.body.appendChild(alModal);
const AL_TIPOS = [['sismos', 'Sismos y volcanes'], ['emergencias', 'Emergencias (incendios, inundaciones, evacuaciones…)'], ['transito', 'Tránsito (accidentes y vías cerradas)'], ['deportes', 'Deportes (cuando varios medios cubren el hecho)'], ['economia', 'Economía (cuando varios medios cubren el hecho)']];
window.abrirAlertas = () => { closeDrawer(); cerrarMi(); document.body.style.overflow = 'hidden'; alModal.classList.add('show'); pintarAl(); };
window.cerrarAlertas = () => { alModal.classList.remove('show'); document.body.style.overflow = ''; };
async function pushActual() { try { if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null; const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch (e) { return null; } }
async function pintarAl() {
  const o = alLeer(), box = $id('alBox'), sub = await pushActual(), seg = getSeguimientos();
  box.innerHTML = `<h3>Alertas inteligentes</h3><p>Elige qué quieres que te avise EcuaNews. Cada hecho se avisa una sola vez.</p>
  ${sub ? '<p style="color:#16865b;font-weight:700">● Notificaciones push activadas en este dispositivo</p>' : '<p style="color:var(--mute)">○ Las notificaciones push aún no están activadas en este dispositivo.</p>'}
  <h4 style="margin:10px 0 4px">Qué avisar</h4>${AL_TIPOS.map(([k, l]) => `<label class="v45chk"><input type="checkbox" ${o.tipos.includes(k) ? 'checked' : ''} onchange="alTog('tipos','${k}',this.checked)"> ${esc(l)}</label>`).join('')}
  <label class="v45fld" style="margin:10px 0">Magnitud mínima para sismos<select onchange="alSis(this.value)">${[[0, 'Cualquier magnitud'], [3.5, '3,5 o más'], [4.5, '4,5 o más'], [5.5, '5,5 o más']].map(([v, l]) => `<option value="${v}" ${o.sismo_min === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <h4 style="margin:14px 0 4px">Provincias <small style="color:var(--mute)">(si no eliges ninguna, todo el país)</small></h4><div>${PROVS().map(p => `<button class="v45pill ${o.provincias.includes(p) ? 'on' : ''}" onclick="alTog('provincias','${esc(p)}')">${esc(p)}</button>`).join('')}</div>
  <h4 style="margin:14px 0 4px">Palabras clave</h4><p class="rd-note">Usan tu lista de “Seguir temas” (${seg.length ? esc(seg.join(', ')) : 'vacía'}). Avisan aunque solo un medio publique. <a href="#" onclick="event.preventDefault();cerrarAlertas();openFollowSettings()">Editar lista</a></p>
  <div class="introw" style="margin-top:14px"><button onclick="cerrarAlertas()">Cerrar</button>${sub ? '' : '<button onclick="alActivar()">Activar notificaciones push</button>'}<button class="pri" onclick="alGuardar()">Guardar alertas</button></div>
  <p class="rd-note">Los avisos push llegan aunque EcuaNews esté cerrado (en iPhone, solo con la app instalada). Sin push, la página avisa de tus palabras clave mientras está abierta.</p>`;
}
window.alTog = (k, v, on) => { const o = alLeer(), a = o[k], i = a.indexOf(v); if (typeof on === 'boolean' ? on : i < 0) { if (i < 0) a.push(v); } else if (i >= 0) a.splice(i, 1); localStorage.setItem(AL_KEY, JSON.stringify(o)); if (k === 'provincias') pintarAl(); };
window.alSis = v => { const o = alLeer(); o.sismo_min = Number(v) || 0; localStorage.setItem(AL_KEY, JSON.stringify(o)); };
async function enviarPrefsPush() {
  const sub = await pushActual(); if (!sub) return false;
  const o = alLeer(), r = await fetch(`${API}/push/prefs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint, prefs: { tipos: o.tipos, provincias: o.provincias, sismo_min: o.sismo_min, palabras: getSeguimientos() } }) });
  const j = await r.json().catch(() => ({})); if (!j.ok) throw new Error(j.error || 'No se pudo guardar'); return true;
}
window.alGuardar = async () => { try { const ok = await enviarPrefsPush(); showToast(ok ? 'Alertas guardadas' : 'Guardado en este dispositivo. Activa las notificaciones push para recibir avisos.'); } catch (e) { showToast('Se guardó aquí, pero el servidor dijo: ' + e.message); } cerrarAlertas(); };
window.alActivar = async () => { cerrarAlertas(); await toggleAlertas(); };
const _toggleAlBase = toggleAlertas;
toggleAlertas = async function () { await _toggleAlBase(); try { await enviarPrefsPush(); } catch (e) {} };
const _openFollowAl = openFollowSettings;
openFollowSettings = function () { _openFollowAl(); const box = $id('followBox'); if (!box) return; const d = document.createElement('div'); d.style.cssText = 'margin-top:14px;border-top:1px solid var(--bd2);padding-top:12px'; d.innerHTML = '<button class="pri" onclick="closeFollowSettings();abrirAlertas()">Alertas inteligentes: sismos, emergencias, provincias…</button>'; box.appendChild(d); };

/* ═════ 6 · Seguimiento y verificación editorial ampliada ═════ */
const _verifBase = verifHtml;
verifHtml = function (v) {
  let h = _verifBase(v); if (!v) return h;
  const extra = [];
  if (v.fuente_original_probable) extra.push(`<p class="rd-note"><b>Fuente original probable:</b> ${esc(v.fuente_original_probable.medio)} a las ${hh(v.fuente_original_probable.en)} <small>(${esc(v.fuente_original_probable.criterio)})</small></p>`);
  const conf = { fuente_institucional_publico: ['#16865b', 'Una fuente institucional publicó sobre este hecho'], lenguaje_condicional: ['#b45309', 'Aún sin confirmación institucional: los medios usan lenguaje condicional'], sin_fuente_institucional: ['#64748b', 'Sin fuente institucional entre las notas detectadas'] }[v.estado_confirmacion];
  if (conf) extra.push(`<span style="font-size:11px;font-weight:700;color:${conf[0]};border:1px solid ${conf[0]};border-radius:12px;padding:2px 9px;display:inline-block;margin:2px 0">${conf[1]}</span>`);
  if ((v.correcciones || []).length) extra.push(`<div style="margin:8px 0;padding:8px 10px;border-left:3px solid #2563eb;background:var(--soft);border-radius:6px"><b>Correcciones y actualizaciones</b>${v.correcciones.map(c => `<div style="margin-top:4px"><small style="color:var(--mute)">${hh(c.en)} · ${esc(c.medio)} · ${c.tipo === 'correccion' ? '<b>Corrección</b>' : 'Actualización'}</small><br>${ct(c.titulo)}</div>`).join('')}</div>`);
  if ((v.no_confirmado || []).length) extra.push(`<div style="margin:8px 0;padding:8px 10px;border-left:3px solid #b45309;background:var(--soft);border-radius:6px"><b>Información todavía no confirmada</b><br><small style="color:var(--mute)">Estas notas usan expresiones como “presunto”, “según fuentes” o “se investiga”.</small>${v.no_confirmado.map(c => `<div style="margin-top:4px"><small style="color:var(--mute)">${esc(c.medio)}</small> · ${ct(c.titulo)}</div>`).join('')}</div>`);
  const marca = '<p class="rd-note" style="font-size:11px">';
  if (!extra.length) return h;
  return h.includes(marca) ? h.replace(marca, extra.join('') + marca) : h + extra.join('');
};

/* ═════ 10 · Archivo: cronología histórica y enlaces permanentes ═════ */
const _openArchiveBase = openArchive;
openArchive = function () {
  _openArchiveBase();
  const fila = document.querySelector('#archiveForm .introw'); if (!fila) return;
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Ver como cronología'; b.onclick = () => archivoCronologia(); fila.insertBefore(b, fila.lastElementChild);
};
const _searchArchiveBase = searchArchive;
searchArchive = async function (offset = 0) {
  await _searchArchiveBase(offset);
  document.querySelectorAll('#archiveResults .archive-result').forEach((el, i) => { const n = ARCHIVE_NEWS[i]; if (!n || el.nextElementSibling?.classList?.contains('perma')) return;
    const a = document.createElement('a'); a.className = 'perma'; a.href = `${ORIGEN_API}/n/${encodeURIComponent(n.id)}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '🔗 Enlace permanente'; a.style.cssText = 'display:inline-block;font-size:12px;margin:0 0 8px 10px'; el.after(a); });
};
window.archivoCronologia = async function () {
  const box = $id('archiveResults'); if (!box) return;
  const desde = val('arDesde'), hasta = val('arHasta'); if (!desde || !hasta || desde > hasta) { box.innerHTML = '<p>Revisa las fechas.</p>'; return; }
  const p = new URLSearchParams({ desde, hasta });
  for (const [k, id] of [['ciudad', 'arCiudad'], ['categoria', 'arCategoria'], ['fuente', 'arFuente'], ['q', 'arQ']]) { const v = (val(id) || '').trim(); if (v && v !== 'todas') p.set(k, v); }
  box.innerHTML = '<div class="loadwrap"><div class="spinner"></div><div class="loadtxt">Armando la cronología…</div></div>';
  try {
    const j = await get('/archivo/cronologia?' + p);
    box.innerHTML = `<p><b>${j.historias}</b> hechos · ${j.noticias} noticias${j.truncado ? ' (se muestran las primeras 1.500; acota las fechas para ver el resto)' : ''}</p>` + (j.dias.length ? j.dias.map(d => `<h4 style="margin:14px 0 4px">${esc(fdia(d.fecha + 'T12:00:00-05:00'))}</h4>${d.historias.map(h => `<div class="v45card"><div class="v45meta">${hh(h.primera_publicacion)}${h.publicaciones > 1 ? ` → ${hh(h.ultima_actualizacion)} · ${h.publicaciones} publicaciones · ${h.medios} medios` : ''} · ${esc(CAT_NOMBRE[h.categoria] || '')}</div><h4><a href="${safeUrl(h.enlace_permanente)}" target="_blank" rel="noopener">${ct(h.titular)}</a></h4>${h.publicaciones > 1 ? `<details><summary style="cursor:pointer;font-size:13px;font-weight:600">Ver cronología del hecho</summary><div class="v45tl">${h.cronologia.map(c => `<div class="t-${c.tipo}"><small>${hh(c.en)} · ${esc(c.medio)} · ${ETQ_TIPO[c.tipo]}</small><br><a href="${safeUrl(c.enlace_permanente)}" target="_blank" rel="noopener" style="color:inherit">${ct(c.titulo)}</a></div>`).join('')}</div></details>` : ''}</div>`).join('')}`).join('') : '<p>No hay noticias con esos filtros.</p>');
  } catch (e) { box.innerHTML = `<p role="alert">No se pudo armar la cronología: ${esc(e.message)}.</p>`; }
};

})();
