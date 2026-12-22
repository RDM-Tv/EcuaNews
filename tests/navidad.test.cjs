const test = require('node:test');
const assert = require('node:assert/strict');
const { navidadActiva } = require('../navidad.js');

test('Navidad: aparece el 1 de diciembre y desaparece el 7 de enero (hora de Ecuador)', () => {
  const ec = (iso) => navidadActiva(new Date(iso));
  assert.equal(ec('2026-11-30T23:59:00-05:00'), false, '30 de noviembre: todavía no');
  assert.equal(ec('2026-12-01T00:00:00-05:00'), true, '1 de diciembre: aparece');
  assert.equal(ec('2026-12-21T12:00:00-05:00'), true);
  assert.equal(ec('2026-12-31T23:59:00-05:00'), true);
  assert.equal(ec('2027-01-01T00:00:00-05:00'), true);
  assert.equal(ec('2027-01-06T23:59:00-05:00'), true, 'último momento visible');
  assert.equal(ec('2027-01-07T00:00:00-05:00'), false, '7 de enero: desaparece');
  assert.equal(ec('2027-02-15T12:00:00-05:00'), false);
  assert.equal(ec('2027-12-01T09:00:00-05:00'), true, 'se repite cada año');
});
test('Navidad: usa el día de Ecuador aunque el servidor esté en UTC', () => {
  assert.equal(navidadActiva(new Date('2027-01-07T04:59:00Z')), true, '23:59 del 6 de enero en Ecuador');
  assert.equal(navidadActiva(new Date('2027-01-07T05:00:00Z')), false, '00:00 del 7 de enero en Ecuador');
  assert.equal(navidadActiva(new Date('2026-12-01T04:59:00Z')), false, 'aún es 30 de noviembre en Ecuador');
  assert.equal(navidadActiva(new Date('2026-12-01T05:00:00Z')), true);
});
