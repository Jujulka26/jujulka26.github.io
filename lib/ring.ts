import { prefersLessMotion } from "./motion";

/** Space from one card to the next, in card widths. The styles use the same number. */
const GAP = 1.12;
/** Pixels a pointer moves before it counts as a drag and not a click. */
const DRAG = 8;
/** How quickly the row follows. It never swings past its place. */
const SPEED = 13;
/** Cards this far from the middle are hidden, so one can move from the end of the loop to its start unseen. */
const HIDDEN = 2.94;

/** The shortest way round a loop of `count` cards, from -count/2 to count/2. */
export function nearest(distance: number, count: number) {
  const d = ((distance % count) + count) % count;
  return d > count / 2 ? d - count : d;
}

/** Turns the row of project cards. Its place is where the page is scrolled to, plus what the visitor swiped or dragged.
    When nothing moves, one card always stands exactly in the middle. */
export function startRing(root: HTMLElement, here: number) {
  const pin = root.querySelector<HTMLElement>(".ring-pin")!;
  const view = root.querySelector<HTMLElement>(".ring-view")!;
  const bar = root.querySelector<HTMLElement>(".ring-dashes")!;
  const cards = [...view.querySelectorAll("li")];
  const dashes = [...bar.children] as HTMLElement[];
  const count = cards.length;
  const drawn = Number(getComputedStyle(root).getPropertyValue("--draw")); // cards are laid out this many times larger than they look
  const listening = new AbortController();
  const { signal } = listening;

  let moved = 0; // by the visitor, in cards
  let at: number | null = null; // where the row is now
  let speed = 0;
  let frame = 0;
  let last = 0;
  let resting = 0;
  let scrolling = 0;
  let dragged = false;
  let drag: { from: number; x: number; lastX: number; time: number; speed: number; live: boolean } | null = null;

  const step = () => (cards[0].offsetWidth / drawn) * GAP;

  /** Cards the page has turned the row by: none until the row fills the screen, and a whole number once the page stops. */
  const scrolled = () => {
    const steps = Number(getComputedStyle(root).getPropertyValue("--steps"));
    const past = (parseFloat(getComputedStyle(pin).top) || 0) - root.getBoundingClientRect().top;
    const turned = Math.min(1, Math.max(0, past / Math.max(1, root.offsetHeight - pin.offsetHeight))) * steps;
    return scrolling ? turned : Math.round(turned);
  };

  const draw = (place: number) => {
    for (let i = 0; i < count; i++) {
      const d = nearest(i - here - place, count);
      const far = Math.abs(d);
      cards[i].style.setProperty("--d", d.toFixed(4));
      cards[i].style.visibility = far > HIDDEN && !cards[i].contains(document.activeElement) ? "hidden" : "";
      dashes[i].style.setProperty("--d", d.toFixed(4));
    }
  };

  const tick = (now: number) => {
    const time = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
    last = now;
    const goal = scrolled() + moved;
    if (at === null || drag?.live) {
      at = goal;
      speed = 0;
    } else {
      speed += (SPEED * SPEED * (goal - at) - 2 * SPEED * speed) * time;
      at += speed * time;
    }
    draw(at);
    frame = Math.abs(goal - at) > 0.0005 || Math.abs(speed) > 0.001 ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (frame || prefersLessMotion()) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Stops with a card exactly in the middle. */
  const settle = (extra = 0) => {
    moved = Math.round(moved + extra);
    wake();
  };
  const show = (i: number) => {
    const from = Math.round(scrolled());
    const place = at ?? from;
    moved = Math.round(place + nearest(i - here - place, count)) - from;
    wake();
  };

  window.addEventListener("scroll", () => {
    // Out of sight above: the next visit starts at the open project again
    if (root.getBoundingClientRect().top > window.innerHeight) moved = 0;
    window.clearTimeout(scrolling);
    scrolling = window.setTimeout(() => {
      scrolling = 0;
      wake();
    }, 120);
    wake();
  }, { passive: true, signal });
  window.addEventListener("resize", wake, { signal });

  // Two fingers sideways on a trackpad, or Shift and the wheel. Up and down stays with the page.
  pin.addEventListener("wheel", (e) => {
    if (prefersLessMotion() || e.ctrlKey) return;
    const across = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (!across || (!e.shiftKey && Math.abs(across) <= Math.abs(e.deltaY))) return;
    e.preventDefault(); // or the browser goes back a page
    moved += (across * (e.deltaMode ? 30 : 1)) / step();
    wake();
    window.clearTimeout(resting);
    resting = window.setTimeout(settle, 140);
  }, { passive: false, signal });

  view.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (e.button || !e.isPrimary || prefersLessMotion()) return;
    window.clearTimeout(resting);
    drag = { from: moved, x: e.clientX, lastX: e.clientX, time: e.timeStamp, speed: 0, live: false };
  }, { signal });
  window.addEventListener("pointermove", (e) => {
    if (!drag || !e.isPrimary) return;
    if (!drag.live) {
      if (Math.abs(e.clientX - drag.x) < DRAG) return;
      drag.live = dragged = true;
      drag.x = drag.lastX = e.clientX;
      drag.from = (at ?? scrolled()) - scrolled(); // from where the row is now, even while it is turning
      view.setPointerCapture(e.pointerId);
      view.classList.add("dragging");
    }
    drag.speed = 0.7 * ((e.clientX - drag.lastX) / Math.max(1, e.timeStamp - drag.time)) + 0.3 * drag.speed;
    drag.lastX = e.clientX;
    drag.time = e.timeStamp;
    moved = drag.from - (e.clientX - drag.x) / step();
    wake();
  }, { signal });
  const drop = (e: PointerEvent) => {
    if (!drag || !e.isPrimary) return;
    const { live, speed: flick, time } = drag;
    drag = null;
    view.classList.remove("dragging");
    if (!live) return;
    const thrown = e.timeStamp - time > 80 ? 0 : (-flick * 1000) / step();
    settle(thrown * 0.12);
    speed = thrown;
  };
  window.addEventListener("pointerup", drop, { signal });
  window.addEventListener("pointercancel", drop, { signal });
  view.addEventListener("dragstart", (e) => e.preventDefault(), { signal });

  // Press a dash, or slide along them
  const choose = (e: PointerEvent) => {
    const box = bar.getBoundingClientRect();
    show(Math.max(0, Math.min(count - 1, Math.floor(((e.clientX - box.left) / box.width) * count))));
  };
  bar.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    window.clearTimeout(resting);
    bar.setPointerCapture(e.pointerId);
    choose(e);
  }, { signal });
  bar.addEventListener("pointermove", (e) => {
    if (bar.hasPointerCapture(e.pointerId)) choose(e);
  }, { signal });

  view.addEventListener("focusin", (e) => {
    const link = e.target as HTMLElement;
    if (link.matches(":focus-visible")) show(cards.findIndex((card) => card.contains(link)));
  }, { signal });

  wake();

  return {
    wasDragged: () => dragged,
    stop: () => {
      listening.abort();
      cancelAnimationFrame(frame);
      window.clearTimeout(resting);
      window.clearTimeout(scrolling);
    },
  };
}
