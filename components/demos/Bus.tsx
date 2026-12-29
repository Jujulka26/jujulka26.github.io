"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { prefersLessMotion } from "@/lib/motion";

/** Route A, drawn like a transit map. `x` and `y` are places on the 400 by 240 map, and `label` says on which side the name stands. */
const stops = [
  { name: "Tradewinds", x: 60, y: 50, label: "above start" },
  { name: "TNB", x: 60, y: 125, label: "right" },
  { name: "DKG 5", x: 140, y: 190, label: "below" },
  { name: "DKG 6", x: 260, y: 190, label: "below" },
  { name: "DKG 1", x: 340, y: 125, label: "left" },
  { name: "Health Centre", x: 340, y: 50, label: "above end" },
];
const ROUTE = "M60 50V150L100 190H300L340 150V50Z";
const DRIVE = 2300; // from one stop to the next, in milliseconds
const WAIT = 900; // at each stop
const LEG = WAIT + DRIVE;
const MINUTES = 3; // what one leg stands for on the real road

type Bus = "unknown" | "coming" | "here" | "gone";

const messages: Record<Bus, (stop: string) => string> = {
  unknown: (stop) => `You’re waiting at ${stop}. You can’t see the bus from here.`,
  coming: () => "It’s on the way. You know how long to wait.",
  here: () => "It’s here. Time to get on.",
  gone: () => "It has already left this stop.",
};

const ROADS = "M0 100H30L60 125M340 125L370 100H400M140 190V240M260 190V240M200 0V50";
const BUS = <><rect x="-15" y="-15" width="30" height="30" /><path d="M-8 -8H8V5H-8ZM-8 -1H8M-5 5V8M5 5V8" /></>;

/** The map with the bus on its way, for the row of all projects. */
export function BusPicture() {
  return (
    <svg className="transit" viewBox="0 0 400 240" aria-hidden="true">
      <path className="road" d={ROADS} />
      <path className="route" d={ROUTE} />
      {stops.map(({ name, x, y }) => <circle key={name} className="stop" cx={x} cy={y} r="8" />)}
      <g className="marker" transform="translate(200 50)">{BUS}</g>
    </svg>
  );
}

/** How far along the route each stop is. */
function measure(route: SVGPathElement) {
  const length = route.getTotalLength();
  const found = stops.map(({ x, y }) => {
    let best = 0;
    let nearest = Infinity;
    for (let at = 0; at < length; at += 1) {
      const p = route.getPointAtLength(at);
      const far = Math.hypot(p.x - x, p.y - y);
      if (far < nearest) [nearest, best] = [far, at];
    }
    return best;
  });
  return [...found, length];
}

export function Bus() {
  const [open, setOpen] = useState(false);
  const [mine, setMine] = useState(3);
  const [time, setTime] = useState({ leg: 0, minutes: 0, waiting: true });
  const route = useRef<SVGPathElement>(null);
  const bus = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!open || !route.current || !bus.current) return;
    const path = route.current;
    const marker = bus.current;
    const places = measure(path);
    const jump = prefersLessMotion();
    const began = performance.now();
    let frame = 0;
    let shown = "";
    const drive = (now: number) => {
      const passed = Math.max(0, now - began) % (LEG * stops.length);
      const leg = Math.floor(passed / LEG);
      const part = Math.max(0, (passed % LEG) - WAIT) / DRIVE;
      const eased = jump ? 0 : part * part * (3 - 2 * part);
      const { x, y } = path.getPointAtLength(places[leg] + (places[leg + 1] - places[leg]) * eased);
      marker.setAttribute("transform", `translate(${x} ${y})`);
      // Draw the words again only when they change
      const minutes = Math.ceil((1 - part) * MINUTES);
      const waiting = part === 0;
      if (shown !== (shown = `${leg} ${minutes} ${waiting}`)) setTime({ leg, minutes, waiting });
      frame = requestAnimationFrame(drive);
    };
    frame = requestAnimationFrame(drive);
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const { leg, minutes, waiting } = time;
  const state: Bus = !open ? "unknown" : mine > leg ? "coming" : mine === leg && waiting ? "here" : "gone";
  const left = (mine - leg - 1) * MINUTES + minutes;
  const stop = stops[mine].name;
  return (
    <div className="bus">
      <div className="actions">
        <button className={open ? "btn" : "btn accent"} onClick={() => { setTime({ leg: 0, minutes: MINUTES, waiting: true }); setOpen(!open); }}>
          {open ? "Close GitBus" : "Open GitBus"}
        </button>
        <strong>Route A</strong>
      </div>
      <div className="bus-map">
        <svg className="transit" viewBox="0 0 400 240" aria-hidden="true">
          <path className="road" d={ROADS} />
          <path className="route" d={ROUTE} ref={route} />
          {stops.map(({ name, x, y }, i) => <circle key={name} className={i === mine ? "stop mine" : "stop"} cx={x} cy={y} r="8" />)}
          <g ref={bus} className="marker" transform={`translate(${stops[0].x} ${stops[0].y})`} style={{ visibility: open ? "visible" : "hidden" }}>
            {BUS}
          </g>
        </svg>
        <ul aria-label="Your stop">
          {stops.map(({ name, x, y, label }, i) => (
            <li key={name} className={label} style={{ "--x": `${x / 4}%`, "--y": `${y / 2.4}%` } as CSSProperties}>
              <button aria-pressed={i === mine} onClick={() => setMine(i)}>{name}</button>
            </li>
          ))}
        </ul>
        <p className="bus-next">
          {state === "unknown" && <>Bus to {stop} <strong>Where is it?</strong></>}
          {state === "coming" && <>Reaches {stop} in <strong>About {left} min</strong></>}
          {state === "here" && <>Bus at {stop} <strong>Now</strong></>}
          {state === "gone" && <>Bus at {stop} <strong>Already left</strong></>}
        </p>
      </div>
      <p aria-live="polite">{messages[state](stop)}</p>
      <p className="hint">Choose another stop to wait there.</p>
    </div>
  );
}
