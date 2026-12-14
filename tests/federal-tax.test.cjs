const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('script.js', 'utf8');
function start(type = 'main', init = {}, dataset = {}) {
  function field(value='') {
    return {value, textContent: '', listeners: {}, getAttribute:()=>null,
      setAttribute:()=>{}, addEventListener(k, f){this.listeners[k]=f;}};
  }
  const hourly = type !== 'salary-to-hourly' && field(init.hourly);
  const yearly = type !== 'hourly-to-salary' && field(init.yearly);
  const vals = Object.fromEntries(['gross-yearly','gross-hourly','monthly-gross','tax-estimate','net-yearly'].map(k=>[k,field()]));
  const c = {dataset:{calculator:type,...dataset},querySelector(s){
    if (s==='[data-input="hourly"]') return hourly;
    if (s==='[data-input="yearly"]') return yearly;
    return vals[s.match(/data-output="([^"]+)"/)?.[1]] || null;
  }};
  vm.runInNewContext(code,{document:{querySelectorAll:()=>[c]}});
  return { set(k,value){const f=k==='hourly'?hourly:yearly;f.value=String(value);f.listeners.input();},
    amt(k){return Number(vals[k].textContent.replace(/[^0-9.-]/g,''));},
    value(k){return (k==='hourly'?hourly:yearly).value;} };
}
test('no net drop for the reported $1 raise',()=>{
  const x=start();x.set('yearly',44725);assert.equal(x.amt('net-yearly'),41538);
  x.set('yearly',44726);assert.equal(x.amt('net-yearly'),41539);
});
test('federal estimates match IRS single-filer fixtures',()=>{
  for (const [gross,tax,remaining] of [[16100,0,16100],[52000,4060,47940],[75000,7670,67330],[100000,13170,86830]]) {
    const x=start('salary-to-hourly',{yearly:gross});assert.equal(x.amt('tax-estimate'),tax);assert.equal(x.amt('net-yearly'),remaining);
  }
});
test('income after estimated federal tax does not drop at any bracket',()=>{
  const x=start();
  for (const boundary of [16100,28500,66500,121800,217875,272325,656700]) {
    x.set('yearly',boundary);const amount=x.amt('net-yearly');
    x.set('yearly',boundary+1);assert.ok(x.amt('net-yearly')>=amount);
  }
});
test('hourly conversion and clearing either field do not reuse old pay',()=>{
  const x=start();x.set('hourly',25);assert.equal(x.amt('gross-yearly'),52000);
  x.set('yearly','');assert.equal(x.amt('net-yearly'),0);assert.equal(x.value('hourly'),'');
  x.set('yearly',62400);assert.equal(x.value('hourly'),'30.00');
  x.set('hourly','');assert.equal(x.amt('gross-yearly'),0);assert.equal(x.value('yearly'),'');
  assert.equal(x.amt('monthly-gross'),0);
});
test('gross-only calculators do not apply federal tax',()=>{
  const x=start('main',{hourly:25},{noTax:'true'});
  assert.equal(x.amt('gross-yearly'),52000);assert.equal(x.amt('tax-estimate'),0);
});

test('hourly results preserve cents when converting in both directions', () => {
  const calculator = start('main', {hourly: 25.50});
  assert.equal(calculator.amt('gross-yearly'), 53040);
  assert.equal(calculator.amt('gross-hourly'), 25.50);
  calculator.set('yearly', 54912);
  assert.equal(calculator.amt('gross-hourly'), 26.40);
});
