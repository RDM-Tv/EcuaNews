const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = ['index.html', 'app.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
const match = html.match(/function calcularHipoteca\(\)\s*\{[\s\S]*?\n\}/);
assert.ok(match, 'La función calcularHipoteca debe existir en el frontend');
function ejecutar({ monto, tasa, anios }) {
  const elementos = {simMonto:{value:String(monto)},simTasa:{value:String(tasa)},simAnios:{value:String(anios)},simResultado:{innerHTML:''}};
  const context = {document:{getElementById:id=>elementos[id]||null},Intl,Number,String,Math,fpct:v=>`${v} %`};
  vm.runInNewContext(match[0], context); context.calcularHipoteca();
  return elementos.simResultado.innerHTML;
}
test('calcula la cuota para USD 60.000 al 2,99 % durante 20 años',()=>{
  const html=ejecutar({monto:60000,tasa:'2,99',anios:20});
  assert.match(html,/Cuota mensual estimada/); assert.match(html,/Total pagado al final/);
  assert.match(html,/Intereses estimados/); assert.match(html,/240 cuotas mensuales/);
});
test('admite tasa cero sin división entre cero',()=>{
  const html=ejecutar({monto:60000,tasa:0,anios:20});
  assert.match(html,/Cuota mensual estimada/); assert.match(html,/250,00/);
});
test('valida los datos fuera de rango',()=>assert.match(ejecutar({monto:500,tasa:2.99,anios:20}),/Revisa los datos/));
