// Smooth mode: the same painted garden and the same soundscape, with less work behind them, for phones and slower
// machines. It never removes a part of the picture. It paints the backdrop at a lower resolution (soft brushwork
// barely shows it), sends fewer motes and fireflies through the light, holds the sunbeams still, swaps the frosted
// glass blur for a slightly thicker tint, thins out weather particles, and gives the sound a lighter reverb and
// fewer raindrops.
//
// It turns itself on for phones and tablets, low-memory or low-core devices and data saver, and a few seconds after
// load it watches the frame rate: if the page stutters, it turns on and remembers that for the next visit. The
// visitor can always choose for themselves in the account menu. Add ?smooth=1 or ?smooth=0 to the address to test.
// Whatever turns it on, <html> gets the class `lite`, which the styles key off (the `lite:` variant in app.css).

const KEY = 'bg-smooth';        // 'on' | 'off': the visitor's own choice
const SLOW = 'bg-smooth-auto';  // '1' once the frame-rate check found this device struggling

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
const mq = q => typeof matchMedia === 'function' && matchMedia(q).matches;

function guess() {
  const n = typeof navigator === 'object' ? navigator : {};
  if (n.connection?.saveData) return true;
  if (n.deviceMemory && n.deviceMemory <= 4) return true;
  if (n.hardwareConcurrency && n.hardwareConcurrency <= 4) return true;
  // phones and tablets: a touch screen without a mouse
  if (mq('(pointer: coarse)') && !mq('(any-pointer: fine)')) return true;
  return read(SLOW) === '1';
}

function initial() {
  const q = typeof location === 'object' ? new URLSearchParams(location.search).get('smooth') : null;
  if (q === '1' || q === '0') return { choice: q === '1' ? 'on' : 'off', lite: q === '1' };
  const c = read(KEY);
  if (c === 'on' || c === 'off') return { choice: c, lite: c === 'on' };
  return { choice: 'auto', lite: guess() };
}

export const perf = $state(initial());

function apply() {
  if (typeof document === 'object') document.documentElement.classList.toggle('lite', perf.lite);
}
apply();

/** The visitor's own choice, kept for next time. */
export function setSmooth(on) {
  perf.choice = on ? 'on' : 'off';
  perf.lite = !!on;
  write(KEY, perf.choice);
  apply();
}

/** A few seconds after start-up, once the garden is painted, check that the page keeps up; if not, go smooth. */
let watching = false;
export function watchFrames() {
  if (watching || typeof requestAnimationFrame !== 'function') return;
  watching = true;
  setTimeout(() => {
    if (perf.lite || perf.choice !== 'auto' || document.hidden) return;
    const gaps = [];
    let last = performance.now();
    const end = last + 2500;
    const step = now => {
      gaps.push(now - last);
      last = now;
      if (now < end) requestAnimationFrame(step);
      else judge();
    };
    const judge = () => {
      if (document.hidden || gaps.length < 20 || perf.choice !== 'auto') return;
      gaps.sort((a, b) => a - b);
      const median = gaps[gaps.length >> 1], p90 = gaps[Math.floor(gaps.length * 0.9)];
      // under about 40 frames a second most of the time, or regular long stalls
      if (median > 24 || p90 > 50) {
        perf.lite = true;
        write(SLOW, '1');
        apply();
      }
    };
    requestAnimationFrame(step);
  }, 5000);
}
