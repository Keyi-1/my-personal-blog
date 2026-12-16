import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/moon-festival.js", import.meta.url), "utf8");

function festival(random) {
  const timers = new Map(), nodes = new Map(), notes = [];
  let now = 0, sequence = 0;
  function element() {
    return {
      style: {}, append() {}, focus() {}, showModal() { this.open = true; },
      addEventListener(type, fn) { this[type] = fn; },
      setAttribute(name) {
        if (name === "data-on") {
          // Player clicks can arrive in the same tick. Only demos require a dark gap.
          if (get("notes-start").disabled) assert.ok(!this.on);
          this.on = true;
          notes.push({ key: keys.indexOf(this), now });
        }
      },
      removeAttribute() { this.on = false; }
    };
  }
  const keys = Array.from({ length: 4 }, element);
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  get("notes-lamps").querySelectorAll = () => keys;
  const document = { ...element(), getElementById: get, createElement: element };
  runInNewContext(source, {
    window: {}, document, matchMedia: () => ({ matches: true }),
    Math: Object.assign(Object.create(Math), { random }),
    setTimeout(fn, delay) { timers.set(++sequence, { fn, at: now + delay }); return sequence; },
    clearTimeout(id) { timers.delete(id); }
  });
  function listen() {
    notes.length = 0;
    while (timers.size) {
      const [id, task] = [...timers].sort((a,b) => a[1].at - b[1].at)[0];
      timers.delete(id);
      now = task.at;
      task.fn();
    }
    return notes.map(note => note.key);
  }
  get("moon-play").onclick();
  get("notes-start").onclick();
  return { listen, notes, keys, get, document };
}

test("all 16 ordered lamp pairs including repeats survive the draw and replay", () => {
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const draws = [a,b,b];
    const { listen, get, keys } = festival(() => draws.shift() / 4);
    assert.deepEqual(listen(), [a,b,b]);
    keys[(a+1)%4].click();
    get("notes-start").onclick();
    assert.deepEqual(listen(), [a,b,b]);
  }
});

test("each round redraws every beat, accelerates and keeps the three-round reward", () => {
  let count = 0, interval = Infinity;
  const { listen, notes, keys, get, document } = festival(() => (count++ % 4) / 4);
  for (let round = 1; round <= 7; round++) {
    const tune = listen();
    assert.equal(tune.length, round + 2);
    assert.equal(count, round * (round + 5) / 2);
    const beat = notes[1].now - notes[0].now;
    assert.ok(beat < interval);
    interval = beat;
    tune.forEach(i => keys[i].click());
    if (round === 3) {
      assert.match(get("notes-gift").textContent, /已解锁/);
      document.hidden = true;
      document.visibilitychange();
      document.hidden = false;
      get("notes-start").onclick();
    }
  }
  assert.equal(get("notes-start").textContent, "再来一局");
});
