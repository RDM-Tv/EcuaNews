const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../simuladores.js');

test('crédito francés: USD 60.000 al 0 % en 20 años = 250,00 por mes', () => {
  const c = S.credito({ monto: 60000, tasaAnual: 0, meses: 240 });
  assert.equal(c.primeraCuota, 250); assert.equal(c.intereses, 0); assert.equal(c.total, 60000);
});
test('crédito francés: cuota conocida (100.000, 8 %, 20 años ≈ 836,44)', () => {
  const c = S.credito({ monto: 100000, tasaAnual: 8, meses: 240, tabla: true });
  assert.ok(Math.abs(c.primeraCuota - 836.44) < 0.01, String(c.primeraCuota));
  assert.equal(c.tabla.length, 240); assert.ok(c.tabla[239].saldo < 0.05);
  assert.ok(Math.abs(c.total - 836.44 * 240) < 3);
});
test('crédito alemán: capital fijo y cuotas decrecientes', () => {
  const c = S.credito({ monto: 12000, tasaAnual: 12, meses: 12, sistema: 'aleman' });
  assert.equal(c.primeraCuota, 1120); assert.ok(c.ultimaCuota < c.primeraCuota); assert.equal(c.intereses, 780);
});
test('crédito: valida datos', () => {
  assert.equal(S.credito({ monto: 0, tasaAnual: 5, meses: 12 }).ok, false);
  assert.equal(S.credito({ monto: 1000, tasaAnual: 150, meses: 12 }).ok, false);
  assert.equal(S.credito({ monto: '1000', tasaAnual: '5,5', meses: '12' }).ok, true);
});
test('vivienda: entrada, monto financiado y aviso de financiamiento máximo', () => {
  const v = S.vivienda({ valor: 100000, entradaPct: 10, tasaAnual: 5, anios: 20, maxFinanciamientoPct: 80 });
  assert.equal(v.entrada, 10000); assert.equal(v.monto, 90000); assert.equal(v.excedeFinanciamiento, true); assert.match(v.aviso, /20/);
  assert.equal(S.vivienda({ valor: 100000, entradaPct: 20, tasaAnual: 5, anios: 20, maxFinanciamientoPct: 80 }).excedeFinanciamiento, false);
});
test('plazo fijo: interés simple a 360 días', () => {
  const p = S.plazoFijo({ capital: 10000, tasaAnual: 6, dias: 360 });
  assert.equal(p.interes, 600); assert.equal(p.total, 10600);
  assert.equal(S.plazoFijo({ capital: 10000, tasaAnual: 6, dias: 180 }).interes, 300);
  assert.equal(S.plazoFijo({ capital: 10000, tasaAnual: 6, dias: 360, retencionPct: 2 }).interesNeto, 588);
});
test('décimos', () => {
  assert.equal(S.decimoTercero({ remuneracionMensual: 1200, mesesTrabajados: 12 }).valor, 1200);
  assert.equal(S.decimoTercero({ remuneracionMensual: 1200, mesesTrabajados: 6 }).valor, 600);
  assert.equal(S.decimoCuarto({ sbu: 480, diasTrabajados: 180 }).valor, 240);
  assert.equal(S.decimoCuarto({ sbu: 0, diasTrabajados: 180 }).ok, false);
});
test('fechas 30/360 con extremos incluidos', () => {
  const a = S.parseFecha('2025-01-01'), b = S.parseFecha('2025-12-31');
  assert.equal(S.dias360(a, b), 360);
  assert.equal(S.parseFecha('2025-02-30'), null);
});
test('liquidación: renuncia tras 2 años, sin bonificación ni indemnización', () => {
  const l = S.liquidacion({ remuneracion: 900, sbu: 482, inicio: '2024-01-01', fin: '2025-12-31', causa: 'renuncia', region: 'sierra', diasPendientes: 10, vacacionesTomadas: 15 });
  assert.equal(l.ok, true);
  const por = Object.fromEntries(l.lineas.map(x => [x.concepto, x.valor]));
  assert.equal(por['Remuneración pendiente del último mes'], 300);
  assert.equal(por['Décimo tercer sueldo proporcional'], 75);             // 1 dic – 31 dic de 2025 = 30 días → 900 × 30/360
  assert.equal(por['Bonificación por desahucio (25 %)'], undefined);
  assert.equal(por['Indemnización por despido intempestivo (Art. 188)'], undefined);
});
test('liquidación: despido intempestivo con 5 años → 5 remuneraciones + 25 % × 5 años', () => {
  const l = S.liquidacion({ remuneracion: 1000, sbu: 482, inicio: '2020-01-01', fin: '2024-12-31', causa: 'despido', vacacionesTomadas: 75 });
  const por = Object.fromEntries(l.lineas.map(x => [x.concepto, x.valor]));
  assert.equal(por['Indemnización por despido intempestivo (Art. 188)'], 5000);
  assert.equal(por['Bonificación por desahucio (25 %)'], 1250);
  assert.equal(l.aniosServicio, 5);
});
test('liquidación: despido con menos de 3 años = 3 remuneraciones (mínimo)', () => {
  const l = S.liquidacion({ remuneracion: 800, sbu: 482, inicio: '2024-06-01', fin: '2025-03-31', causa: 'despido' });
  assert.equal(Object.fromEntries(l.lineas.map(x => [x.concepto, x.valor]))['Indemnización por despido intempestivo (Art. 188)'], 2400);
});
test('liquidación: valida fechas y datos', () => {
  assert.equal(S.liquidacion({ remuneracion: 900, sbu: 482, inicio: '2025-05-01', fin: '2025-01-01' }).ok, false);
  assert.equal(S.liquidacion({ remuneracion: 0, sbu: 482, inicio: '2025-01-01', fin: '2025-02-01' }).ok, false);
});
test('comparador: ordena por costo total', () => {
  const r = S.compararTasas({ monto: 50000, anios: 15, filas: [{ entidad: 'B', tasa: 9 }, { entidad: 'A', tasa: 5 }, { entidad: 'X', tasa: 'abc' }] });
  assert.deepEqual(r.map(x => x.entidad), ['A', 'B']);
});
