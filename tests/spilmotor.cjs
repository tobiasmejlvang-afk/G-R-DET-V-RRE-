'use strict';
// Fra projektmappen, kør node tests/spilmotor.cjs med Node 20 eller nyere.
// Her testes spillets regler i Spil.html med et simuleret dokument. Ingen spillerdata anvendes.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.resolve(root, name), 'utf8');
const cards = JSON.parse(read('06-Kort/kort.json'));
const props = JSON.parse(read('05-Grafik/rekvisitter.json'));
const key = s => s.normalize('NFC').trim().toLocaleLowerCase('da-DK');
const pool = new Map(props.map(p => [key(p.name), p]));
assert.equal(pool.size, 200);
assert.equal(cards.length, 36);
assert.equal(new Set(cards.map(c => c.id)).size, 36);
assert.equal(new Set(cards.flatMap(c => c.items.map(key))).size, 192);
for (const c of cards) {
  assert.equal(new Set(c.items.map(key)).size, 6);
  assert.equal(new Set(c.answers).size, 3);
  assert.ok(c.answers[c.correct]);
  for (const item of c.items) assert.ok(pool.get(key(item))?.cards.includes(c.id), c.id + ' ' + item);
}
assert.equal(props.reduce((n, p) => n + p.cards.length, 0), 216);
assert.equal(cards.find(c => c.id === 'C01').answers[cards.find(c => c.id === 'C01').correct], 'En oppustelig sexdukke');

const noop = () => {};
const el = () => ({
  addEventListener: noop, removeEventListener: noop, setAttribute: noop,
  getAttribute: () => '', focus: noop, replaceChildren: noop, contains: () => true,
  querySelectorAll: () => [], querySelector: () => ({focus: noop, classList:{add:noop}}), classList: { toggle: noop, add: noop, remove: noop },
  showModal() { this.open = true; }, close() { this.open = false; },
  dataset: {}, style: { setProperty: noop }, value: '', innerHTML: '', textContent: ''
});
const elements = new Map();
const node = s => {
  if (!elements.has(s)) elements.set(s, el());
  return elements.get(s);
};
const saves = new Map();
const document = { body: el(), documentElement: el(), addEventListener: noop, querySelector: node,
  getElementById: s => node('#' + s), querySelectorAll: () => [], createElement: el };
const ctx = vm.createContext({
  document, console, Math: Object.create(Math), structuredClone, assert, key, reference: cards, pool,
  localStorage: { getItem: k => saves.get(k) ?? null, setItem: (k, v) => saves.set(k, v), removeItem: k => saves.delete(k) },
  matchMedia: () => ({ matches: true, addEventListener: noop }),
  location: { protocol: 'file:', hash: '', search: '' }, navigator: {}, URL, URLSearchParams, TextEncoder,
  setInterval: noop, clearInterval: noop, setTimeout: noop, clearTimeout: noop,
  addEventListener: noop, requestAnimationFrame: noop, scrollTo: noop, performance
});
ctx.window = ctx;
let seed = 0x1337;
ctx.Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const page = read('Spil.html');
const scripts = [...page.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
assert.ok(scripts.length);
for (const source of scripts) vm.runInContext(source, ctx, { filename: 'Spil.html', timeout: 120000 });
vm.runInContext('render = () => {};', ctx);

function runMatrix() {
  const people = ['Tobias', 'Åse', 'Øjvind', 'Søren', 'Ægir', 'Thea', 'Jo', 'Elise'];
  const hostList = ['bjarne', 'finn', 'connie'];
  const byId = new Map(reference.map(c => [c.id, c]));
  const seen = new Set(), bonus = new Set(), first = new Set();
  const report = { games: 0, turns: 0, skips: 0, props: 0, awards: 0, hostRotations: 0 };
  const matches = (x, y) => assert.equal(JSON.stringify(x), JSON.stringify(y));
  const act = id => {
    const target = { disabled: false, dataset: { act: id }, isConnected: true };
    target.closest = () => target;
    action({ target, detail: 0, preventDefault() {}, stopPropagation() {} });
  };
  const start = (count, laps, host) => {
    names = people.slice(0, count);
    state = 'setup';
    mode = host;
    rounds = laps;
    source = 'base';
    begin();
    assert.equal(state, 'pass');
    assert.equal(game.total, count * laps);
    matches(game.players, names);
  };
  for (const host of [...hostList, 'alle']) {
    for (let count = 3; count <= 8; count++) {
      for (let laps = 1; laps <= 3; laps++) {
        start(count, laps, host);
        first.add(game.card.id);
        const history = new Map();
        const scores = names.map(() => 0);
        const rotations = names.map(() => new Set());
        const total = count * laps;
        for (let turn = 0; turn < total; turn++) {
          const pos = turn % count;
          const c = game.card;
          const ref = byId.get(c.id);
          assert.ok(ref);
          matches(c, ref);
          seen.add(c.id);
          assert.equal(game.turn, turn);
          assert.equal(game.pos, pos);
          assert.equal(state, 'pass');
          assert.equal(game.items.length, 0);
          assert.equal(game.wins.size, 0);
          assert.ok(!game.extraProp && !game.extra);
          matches(game.points, scores);
          if (host !== 'alle') assert.equal(c.host, host);
          rotations[pos].add(c.host);
          const deck = history.get(c.host) ?? [];
          const size = reference.filter(x => x.host === c.host).length;
          assert.ok(!deck.slice(deck.length - deck.length % size).includes(c.id), 'Premature repeat: ' + c.id);
          if (deck.length) assert.notEqual(deck.at(-1), c.id);
          deck.push(c.id);
          history.set(c.host, deck);
          act('see');
          assert.equal(state, 'secret');
          const i = turn % 6, j = (turn + 1) % 6;
          act('item:' + i);
          act('item:' + j);
          matches(game.items, [i, j]);
          act('lock');
          assert.equal(state, 'guess');
          act('worse');
          assert.equal(state, 'twist');
          for (let k = 0; k < 3; k++) {
            const last = game.extraProp;
            act('addProp');
            const name = key(game.extraProp);
            assert.ok(pool.has(name) && !c.items.map(key).includes(name) && key(last || '') !== name);
            if (pool.get(name).id >= 193) bonus.add(name);
            report.props++;
          }
          if (turn % 2 === 0) {
            act('undoProp');
            assert.ok(!game.extraProp);
          }
          assert.equal(game.card.correct, ref.correct);
          matches(game.card.answers, ref.answers);
          if (turn % 7 === 5) {
            act('skip');
            act('passed');
            report.skips++;
          } else {
            act('reveal');
            assert.equal(state, 'points');
            act('win:' + pos);
            assert.ok(!game.wins.has(pos), 'Narrator awarded a point');
            for (let p = 0; p < count; p++) {
              if (p === pos || (p + turn) % 3 === 1) continue;
              act('win:' + p);
              scores[p]++;
              report.awards++;
            }
            act('next');
          }
          matches(game.points, scores);
          report.turns++;
        }
        assert.equal(state, 'result');
        if (host === 'alle') {
          for (const list of rotations) assert.equal(list.size, laps);
          if (laps === 3) report.hostRotations += count;
        }
        report.games++;
        act('again');
        assert.equal(state, 'pass');
        assert.equal(game.turn, 0);
        matches(game.points, names.map(() => 0));
        matches(game.players, names);
      }
    }
  }
  assert.equal(report.games, 72);
  assert.equal(report.turns, 792);
  assert.equal(report.hostRotations, 33);
  assert.equal(seen.size, 36);
  assert.equal(bonus.size, 8);
  assert.ok(first.size >= 12, 'Very little variation in first draws');
  return { ...report, cardsSeen: seen.size, firstDraws: first.size, bonusProps: bonus.size, placements: 216 };
}
console.log(JSON.stringify(vm.runInContext('(' + runMatrix.toString() + ')()', ctx, { timeout: 120000 })));

