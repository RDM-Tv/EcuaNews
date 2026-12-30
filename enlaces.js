// Enlaces directos a cada sección de Servicios: .../EcuaNews/#monedas
(() => {
  const NOMBRE = { envivo: 'en-vivo', mapa: 'mapa', deportes: 'deportes', emerg: 'emergencias', indicadores: 'indicadores', mercados: 'mercados', tasas: 'tasas', econ: 'monedas', clima: 'clima', movilidad: 'movilidad', publicos: 'servicios-publicos', simuladores: 'simuladores' };
  const TAB = Object.fromEntries(Object.entries(NOMBRE).map(([t, n]) => [n, t]));
  const ponerHash = h => history.replaceState(history.state, '', location.pathname + location.search + h);
  const render = renderSrv, cerrar = closeSrv;
  renderSrv = function () { ponerHash('#' + NOMBRE[SRV_TAB]); return render.apply(this, arguments); };
  closeSrv = function () { if (TAB[location.hash.slice(1)]) ponerHash(''); return cerrar.apply(this, arguments); };
  const abrir = () => { const t = TAB[location.hash.slice(1)]; if (t) openSrv(t); };
  addEventListener('hashchange', abrir);
  abrir();
})();
