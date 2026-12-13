/* EcuaNews 4.5 · Simuladores financieros y laborales de Ecuador (cálculo puro, sin red).
   Todas las cifras son estimaciones informativas; no reemplazan a la entidad financiera ni al Ministerio del Trabajo. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SIM = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const num = v => { const n = Number(String(v == null ? '' : v).trim().replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

  /* ── Crédito: cuota fija (sistema francés) o capital fijo (alemán) ── */
  function credito({ monto, tasaAnual, meses, sistema = 'frances', seguroMensualPct = 0, tabla = false }) {
    monto = num(monto); tasaAnual = num(tasaAnual); meses = Math.round(num(meses)); seguroMensualPct = num(seguroMensualPct) || 0;
    if (!(monto > 0) || !(tasaAnual >= 0 && tasaAnual <= 100) || !(meses >= 1 && meses <= 600)) return { ok: false, error: 'Revisa monto (>0), tasa (0–100 %) y plazo (1–600 meses).' };
    const i = tasaAnual / 1200;
    let saldo = monto, totalInt = 0, filas = [], primera = 0, ultima = 0;
    const cuotaF = i === 0 ? monto / meses : monto * i / (1 - Math.pow(1 + i, -meses));
    for (let k = 1; k <= meses; k++) {
      const interes = saldo * i;
      const capital = sistema === 'aleman' ? monto / meses : cuotaF - interes;
      const seguro = saldo * seguroMensualPct / 100;
      const cuota = capital + interes;
      saldo = Math.max(0, saldo - capital); totalInt += interes;
      if (k === 1) primera = cuota + seguro; if (k === meses) ultima = cuota + seguro;
      if (tabla) filas.push({ n: k, cuota: r2(cuota + seguro), capital: r2(capital), interes: r2(interes), seguro: r2(seguro), saldo: r2(saldo) });
    }
    const seguros = tabla ? filas.reduce((s, f) => s + f.seguro, 0) : null;
    return { ok: true, sistema, meses, primeraCuota: r2(primera), ultimaCuota: r2(ultima), intereses: r2(totalInt), total: r2(monto + totalInt), seguros: seguros === null ? undefined : r2(seguros), tabla: filas };
  }

  /* ── Vivienda con entrada (hipotecario bancario / BIESS) ── */
  function vivienda({ valor, entradaPct, tasaAnual, anios, seguroMensualPct = 0, maxFinanciamientoPct = 100 }) {
    valor = num(valor); entradaPct = num(entradaPct); anios = num(anios);
    if (!(valor > 0) || !(entradaPct >= 0 && entradaPct < 100) || !(anios >= 1 && anios <= 40)) return { ok: false, error: 'Revisa valor de la vivienda, entrada (0–99 %) y plazo (1–40 años).' };
    const entrada = valor * entradaPct / 100, monto = valor - entrada;
    const financiadoPct = 100 - entradaPct, excede = financiadoPct > maxFinanciamientoPct + 1e-9;
    const c = credito({ monto, tasaAnual, meses: anios * 12, seguroMensualPct });
    if (!c.ok) return c;
    return { ...c, entrada: r2(entrada), monto: r2(monto), financiadoPct: r2(financiadoPct), excedeFinanciamiento: excede,
      aviso: excede ? `La entidad financia como máximo el ${maxFinanciamientoPct} % del valor: necesitarías una entrada de al menos ${r2(100 - maxFinanciamientoPct)} %.` : '' };
  }

  /* ── Depósito a plazo fijo (interés simple, año comercial de 360 días) ── */
  function plazoFijo({ capital, tasaAnual, dias, retencionPct = 0 }) {
    capital = num(capital); tasaAnual = num(tasaAnual); dias = Math.round(num(dias)); retencionPct = num(retencionPct) || 0;
    if (!(capital > 0) || !(tasaAnual >= 0 && tasaAnual <= 100) || !(dias >= 1 && dias <= 3650)) return { ok: false, error: 'Revisa capital (>0), tasa (0–100 %) y plazo (1–3650 días).' };
    const interes = capital * (tasaAnual / 100) * dias / 360, retencion = interes * retencionPct / 100;
    return { ok: true, interes: r2(interes), retencion: r2(retencion), interesNeto: r2(interes - retencion), total: r2(capital + interes - retencion), rendimientoPct: r2((interes - retencion) / capital * 100) };
  }

  /* ── Fechas con año comercial 30/360, ambos extremos incluidos ── */
  function parseFecha(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null; const d = { y: +m[1], m: +m[2], d: +m[3] }; const t = new Date(Date.UTC(d.y, d.m - 1, d.d)); return t.getUTCFullYear() === d.y && t.getUTCMonth() === d.m - 1 && t.getUTCDate() === d.d ? d : null; }
  const dias360 = (a, b) => Math.max(0, (b.y - a.y) * 360 + (b.m - a.m) * 30 + (Math.min(b.d, 30) - Math.min(a.d, 30)) + 1);
  const mayor = (a, b) => (a.y * 372 + a.m * 31 + a.d >= b.y * 372 + b.m * 31 + b.d ? a : b);
  const cmp = (a, b) => (a.y * 372 + a.m * 31 + a.d) - (b.y * 372 + b.m * 31 + b.d);

  /* ── Décimos ── */
  function decimoTercero({ remuneracionMensual, mesesTrabajados = 12 }) {
    const r = num(remuneracionMensual), m = num(mesesTrabajados);
    if (!(r > 0) || !(m > 0 && m <= 12)) return { ok: false, error: 'Revisa la remuneración mensual y los meses (1–12).' };
    return { ok: true, valor: r2(r * m / 12), nota: 'Equivale a la doceava parte de todo lo ganado entre el 1 de diciembre y el 30 de noviembre. Se paga hasta el 24 de diciembre.' };
  }
  function decimoCuarto({ sbu, diasTrabajados = 360 }) {
    const s = num(sbu), d = num(diasTrabajados);
    if (!(s > 0) || !(d > 0 && d <= 360)) return { ok: false, error: 'Revisa el SBU y los días (1–360).' };
    return { ok: true, valor: r2(s * d / 360), nota: 'Es un salario básico unificado por año completo (proporcional a los días trabajados). Costa y Galápagos: hasta el 15 de marzo; Sierra y Oriente: hasta el 15 de agosto.' };
  }

  /* ── Liquidación de haberes al terminar una relación laboral (referencial) ── */
  function liquidacion(p) {
    const rem = num(p.remuneracion), sbu = num(p.sbu);
    const ini = parseFecha(p.inicio), fin = parseFecha(p.fin);
    if (!(rem > 0) || !(sbu > 0)) return { ok: false, error: 'Ingresa la última remuneración mensual y el SBU vigente.' };
    if (!ini || !fin) return { ok: false, error: 'Las fechas deben tener formato AAAA-MM-DD y ser válidas.' };
    if (cmp(fin, ini) < 0) return { ok: false, error: 'La fecha de salida no puede ser anterior a la de ingreso.' };
    const region = p.region === 'costa' ? 'costa' : 'sierra';
    const causa = ['renuncia', 'desahucio', 'despido', 'mutuo'].includes(p.causa) ? p.causa : 'renuncia';
    const diasTot = dias360(ini, fin), anios = diasTot / 360;
    const lineas = [];
    const add = (concepto, valor, detalle) => lineas.push({ concepto, valor: r2(valor), detalle });

    const dp = Math.max(0, Math.min(30, num(p.diasPendientes) || 0));
    if (dp > 0) add('Remuneración pendiente del último mes', rem / 30 * dp, `${dp} días × ${r2(rem / 30)} por día`);

    // Décimo tercero: período 1 dic – 30 nov
    const inicioP13 = { y: fin.m === 12 ? fin.y : fin.y - 1, m: 12, d: 1 };
    const d13 = dias360(mayor(ini, inicioP13), fin);
    add('Décimo tercer sueldo proporcional', rem * d13 / 360, `${d13} días del período (1 dic – ${fin.d}/${fin.m})`);

    // Décimo cuarto: Sierra/Oriente 1 ago – 31 jul · Costa/Galápagos 1 mar – 28/29 feb
    const mesIni = region === 'costa' ? 3 : 8;
    const inicioP14 = { y: fin.m >= mesIni ? fin.y : fin.y - 1, m: mesIni, d: 1 };
    const d14 = dias360(mayor(ini, inicioP14), fin);
    add('Décimo cuarto sueldo proporcional', sbu * d14 / 360, `${d14} días del período (desde el 1/${mesIni}); 1 SBU por año`);

    // Vacaciones: 15 días por año (+1 por año desde el 6.º, hasta 15 adicionales)
    const aniosCompletos = Math.floor(diasTot / 360), extra = aniosCompletos > 5 ? Math.min(15, aniosCompletos - 5) : 0;
    const diasPorAnio = 15 + extra, acumuladas = diasPorAnio * diasTot / 360, tomadas = Math.max(0, num(p.vacacionesTomadas) || 0);
    const pendientes = Math.max(0, acumuladas - tomadas);
    add('Vacaciones no gozadas', rem / 30 * pendientes, `${r2(acumuladas)} días acumulados − ${tomadas} tomados = ${r2(pendientes)} días × ${r2(rem / 30)}`);

    if (p.fondosAdeudados && diasTot > 360) add('Fondos de reserva adeudados (8,33 %)', rem * (diasTot - 360) / 360, `${r2((diasTot - 360) / 30)} meses después del primer año × 1/12 de la remuneración. Solo si no se depositaron en el IESS ni se pagaron mensualmente`);

    const aniosServicio = p.fraccionCuentaComoAnio === false ? Math.floor(anios) : Math.ceil(Math.max(0, anios - 1e-9));
    if (causa === 'despido') {
      const meses = aniosServicio <= 3 ? 3 : Math.min(25, aniosServicio);
      add('Indemnización por despido intempestivo (Art. 188)', rem * meses, `${meses} remuneración(es): ${aniosServicio <= 3 ? 'hasta 3 años de servicio = 3 meses' : '1 mes por año de servicio, máximo 25'}`);
    }
    if (causa === 'despido' || causa === 'desahucio') add('Bonificación por desahucio (25 %)', rem * 0.25 * aniosServicio, `25 % de la remuneración × ${aniosServicio} año(s) de servicio (la fracción de año se cuenta como año completo)`);

    const deducciones = Math.max(0, num(p.descuentos) || 0);
    const bruto = lineas.reduce((s, l) => s + l.valor, 0);
    return { ok: true, causa, region, diasTrabajados: diasTot, aniosServicio: r2(anios), lineas, bruto: r2(bruto), descuentos: r2(deducciones), neto: r2(Math.max(0, bruto - deducciones)),
      notas: ['Cálculo referencial: usa año comercial de 360 días. No incluye horas extra, comisiones, utilidades ni otros ingresos variables.',
        'Los aportes al IESS (9,45 %) se descargan de lo ganado en el mes, no de los décimos ni de la indemnización.',
        'El finiquito válido lo legaliza el Ministerio del Trabajo; confirma montos y causa con un abogado laboral o con esa entidad.'] };
  }

  /* ── Comparador de tasas: misma cuota para el mismo monto y plazo ── */
  function compararTasas({ monto, anios, filas }) {
    return (filas || []).map(f => {
      const c = credito({ monto, tasaAnual: f.tasa, meses: num(anios) * 12 });
      return c.ok ? { entidad: f.entidad, producto: f.producto || '', tasa: Number(f.tasa), cuota: c.primeraCuota, intereses: c.intereses, total: c.total } : null;
    }).filter(Boolean).sort((a, b) => a.total - b.total);
  }

  return { credito, vivienda, plazoFijo, decimoTercero, decimoCuarto, liquidacion, compararTasas, dias360, parseFecha, num };
});
