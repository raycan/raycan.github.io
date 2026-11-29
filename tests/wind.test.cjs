const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const live = require('./fixtures/minneapolis-open-meteo-2026-11-29.json');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const snippet = (a, b) => {
  const start = html.indexOf(a), end = html.indexOf(b, start);
  assert.ok(start >= 0 && end > start);
  return html.slice(start, end);
};
const capturedAt = live.current.time * 1000;

function fixture({ now = capturedAt + 9 * 60000, cache = null } = {}) {
  const arm = Object.assign(Object.create(null), {
    style: { setProperty() {} },
    setAttribute(key, val) { this[key] = val; },
    removeAttribute(key) { delete this[key]; },
  });
  const vane = Object.create(arm), time = Object.create(arm);
  const speed = Object.create(arm), label = Object.create(arm);
  const clock = { now };
  const context = vm.createContext({
    payload: structuredClone(live), responseOk: true, cache, clock,
    Date: class extends Date { static now() { return clock.now; } },
    document: { getElementById: () => vane },
    localStorage: {
      getItem: (key) => key === 'rc-wind-v2' ? context.cache : null,
      setItem: (key, value) => { assert.equal(key, 'rc-wind-v2'); context.cache = value; },
    },
    fetch: async (url) => {
      assert.match(url, /wind_speed_unit=mph&timeformat=unixtime/);
      return { ok: context.responseOk, json: async () => context.payload };
    },
    vaneTimeEl: time, vaneDirEl: label, vaneSpeedEl: speed, vaneNeedle: Object.create(arm),
    AbortController, setTimeout, clearTimeout,
  });
  vm.runInContext(
    snippet('  const WIND_URL', '  let pollTimer')
    + snippet('  function mapDirBias', '  function mapTurbulence')
    + snippet('  const COMPASS_16', '  function afterWindUpdate')
    + 'var probe = { wind, mapDirBias, loadWind, async refresh(){refreshOk=await fetchWind(); render();}, render };'
    + 'function render(){updateReadingTime();updateVaneReadout();updateVaneNeedle();}',
    context
  );
  return { ...context.probe, context, time, speed, label, vane, clock };
}

test('actual Open-Meteo response renders sustained speed, source direction and reading time', async () => {
  const f = fixture();
  await f.refresh();
  assert.equal(f.speed.textContent, '12 mph');
  assert.equal(f.label.textContent, 'NW');
  assert.equal(f.time.textContent, 'As of 2:15 PM CT');
  assert.equal(f.time['data-reading-time'], '2026-11-29T20:15:00.000Z');
  assert.equal(f.vane['data-wind-state'], 'fresh');
  assert.equal(f.context.vaneNeedle.style.transform, 'rotate(47deg)');
  // Northwest source flows to the southeast on a screen (positive x and y).
  const angle = f.mapDirBias(317);
  assert.ok(Math.cos(angle) > 0 && Math.sin(angle) > 0);
});

test('all cardinal sources map downstream while north and 360 agree', () => {
  const f = fixture();
  for (const [bearing, x, y] of [[0,0,1],[90,-1,0],[180,0,-1],[270,1,0],[360,0,1]]) {
    const a = f.mapDirBias(bearing);
    assert.ok(Math.abs(Math.cos(a) - x) < 1e-9);
    assert.ok(Math.abs(Math.sin(a) - y) < 1e-9);
  }
});

test('fetch failure visibly labels cached data and does not reset the age', async () => {
  const f = fixture();
  await f.refresh();
  f.context.responseOk = false;
  await f.refresh();
  assert.equal(f.time.textContent, 'Cached · 2:15 PM CT');
  f.clock.now = capturedAt + 3600000;
  f.render();
  assert.equal(f.time.textContent, 'Stale · 2:15 PM CT');
  assert.equal(f.speed.textContent, '12 mph');
});

test('successful response can still be stale; cached readings show prior-day date', async () => {
  const f = fixture({ now: capturedAt + 36 * 3600000 });
  await f.refresh();
  assert.equal(f.time.textContent, 'Stale · Nov 29, 2:15 PM CT');
  const g = fixture({ now: f.clock.now, cache: f.context.cache });
  g.loadWind();
  g.render();
  assert.equal(g.time.textContent, f.time.textContent);
});

test('null, malformed, wrong-unit, future, negative and missing data stay unavailable', async () => {
  for (const edit of [
    (p) => { p.current.wind_speed_10m = null; },
    (p) => { p.current.wind_speed_10m = '0'; },
    (p) => { p.current.wind_speed_10m = -1; },
    (p) => { p.current.wind_direction_10m = null; },
    (p) => { p.current_units.wind_speed_10m = 'km/h'; },
    (p) => { p.current.time += 3600; },
    (p) => { delete p.current.time; },
    (p) => { p.current = null; },
  ]) {
    const f = fixture();
    edit(f.context.payload);
    await f.refresh();
    assert.equal(f.time.textContent, 'Wind unavailable');
    assert.equal(f.speed.textContent, '— mph');
  }
  const f = fixture();
  f.context.responseOk = false;
  await f.refresh();
  assert.equal(f.vane['data-wind-state'], 'unavailable');
});

test('out-of-order readings cannot overwrite current data; zero wind and absent gust are valid', async () => {
  const f = fixture();
  delete f.context.payload.current.wind_gusts_10m;
  f.context.payload.current.wind_speed_10m = 0;
  await f.refresh();
  assert.equal(f.speed.textContent, '0 mph');
  assert.equal(f.wind.gust, null);
  f.context.payload.current.time -= 900;
  f.context.payload.current.wind_speed_10m = 77;
  await f.refresh();
  assert.equal(f.speed.textContent, '0 mph');
  assert.equal(f.time['data-reading-time'], '2026-11-29T20:15:00.000Z');
});

test('invalid cached data cannot simulate live weather', () => {
  const f = fixture({cache:JSON.stringify({speed: null,direction:0,gust:0,observedAt:capturedAt})});
  f.loadWind();
  f.render();
  assert.equal(f.vane['data-wind-state'], 'unavailable');
});
