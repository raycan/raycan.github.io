const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = (start, end) => {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from !== -1 && to > from, `Could not find ${start}`);
  return source.slice(from, to);
};

const render = (direction, speed) => {
  const state = {
    wind: { direction, speed, gust: 16.6 },
    vaneNeedle: { style: {} }, vaneDirEl: {}, vaneSpeedEl: {},
    document: { getElementById: () => null },
  };
  vm.runInNewContext(
    pick('function mapDirBias(', 'function mapTurbulence') +
    pick('const COMPASS_16', 'const vaneTimeFmt') +
    'updateVaneReadout(); updateVaneNeedle(); angle = mapDirBias(wind.direction);',
    state
  );
  return state;
};
const bearingVector = radians => [Math.cos(radians), Math.sin(radians)];
const expected = (actual, target) =>
  actual.forEach((value, i) => assert.ok(Math.abs(value - target[i]) < 1e-9));

for (const [from, label, downwind] of [
  [0, 'N', [0, 1]], [90, 'E', [-1, 0]], [180, 'S', [0, -1]],
  [270, 'W', [1, 0]], [360, 'N', [0, 1]],
  // Open-Meteo Minneapolis, 2026-11-29 3:45 p.m. CT, 8.6 mph from 313°.
  [313, 'NW', [0.7313537016191705, 0.6819983600624985]]
]) {
  test(`wind from ${from}° keeps its source label but moves downwind`, () => {
    const r = render(from, 8.6);
    assert.equal(r.vaneDirEl.textContent, label);
    assert.equal(r.vaneSpeedEl.textContent, '9 mph');
    expected(bearingVector(r.angle), downwind);
    const rotation = Number(r.vaneNeedle.style.transform.match(/^rotate\((\d+)deg\)$/)[1]);
    expected(bearingVector((rotation + 180) * Math.PI / 180), downwind);
  });
}

test('missing readings retain the prior placeholders and fallback angle', () => {
  const r = render(null, null);
  assert.equal(r.vaneDirEl.textContent, '—');
  assert.equal(r.vaneSpeedEl.textContent, '— mph');
  assert.equal(r.vaneNeedle.style.transform, 'rotate(0deg)');
  assert.equal(r.angle, 0);
});
