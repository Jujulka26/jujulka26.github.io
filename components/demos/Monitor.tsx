"use client";

import { useState } from "react";
import { limits, roomStatus } from "@/lib/monitor";

const blade = "M60 60C44 42 46 16 62 15C78 18 76 42 60 60Z";

export function Fan({ on = false }: { on?: boolean }) {
  return (
    <svg viewBox="0 0 120 160" aria-hidden="true">
      <path className="stand" d="M60 60V146M34 150H86" />
      <circle className="cage" cx="60" cy="60" r="55" />
      <g className={on ? "blades spin" : "blades"}>
        {[0, 120, 240].map((turn) => <path key={turn} d={blade} transform={`rotate(${turn} 60 60)`} />)}
      </g>
      <circle className="hub" cx="60" cy="60" r="8" />
    </svg>
  );
}

/** A gas cooker. The more gas in the air, the more clouds above it. */
function Cooker({ clouds }: { clouds: number }) {
  return (
    <svg viewBox="0 0 120 160" aria-hidden="true">
      {[[60, 62, 13], [34, 42, 16], [84, 34, 18], [54, 16, 14]].slice(0, clouds).map(([x, y, r]) => <circle key={x} className="cloud" cx={x} cy={y} r={r} />)}
      <path className="stand" d="M10 88H110M24 88V80H46V88M74 88V80H96V88" />
      <path className="cage" d="M12 90H108V150H12Z" />
      <path className="stand thin" d="M28 122H92V140H28Z" />
      {[30, 50, 70, 90].map((x) => <circle key={x} className="knob" cx={x} cy="106" r="5" />)}
    </svg>
  );
}

function Buzzer({ on }: { on: boolean }) {
  return (
    <svg className={on ? "buzzer ringing" : "buzzer"} viewBox="0 0 120 160" aria-hidden="true">
      <path className="cage" d="M28 118C36 108 34 96 34 82C34 62 44 50 60 50C76 50 86 62 86 82C86 96 84 108 92 118Z" />
      <path className="stand" d="M50 132Q60 142 70 132" />
      <path className="waves" d="M22 60Q14 76 20 94M98 60Q106 76 100 94M8 50Q-4 76 6 104M112 50Q124 76 114 104" />
    </svg>
  );
}

function happening(status: ReturnType<typeof roomStatus>, temperature: number, gas: number) {
  if (status === "Critical") return gas >= limits.gasCritical ? "Too much gas. The alarm tells everyone to act." : "Far too hot. The alarm tells everyone to act.";
  if (status === "Warning") return gas >= limits.gasWarn ? "Gas is building up. The fan clears the air." : `It’s ${temperature} °C and rising. The fan starts.`;
  return "The kitchen is safe. Try a gas leak.";
}

export function Monitor() {
  const [temperature, setTemperature] = useState(27);
  const [gas, setGas] = useState(60);
  const status = roomStatus(temperature, gas);
  const fan = status !== "Normal";
  const alarm = status === "Critical";

  return (
    <div className={`monitor ${status.toLowerCase()}`}>
      <div className="kitchen">
        <Cooker clouds={gas < limits.gasWarn ? 0 : gas < 280 ? 1 : gas < limits.gasCritical ? 2 : gas < 500 ? 3 : 4} />
        <Fan on={fan} />
        <Buzzer on={alarm} />
      </div>
      <div className="readout">
        <span>Status <b>{status}</b></span>
        <span>Fan <b>{fan ? "On" : "Off"}</b></span>
        <span>Alarm <b>{alarm ? "On" : "Off"}</b></span>
      </div>
      <p aria-live="polite">{happening(status, temperature, gas)}</p>
      <label>
        <span>Gas <b>{gas}</b></span>
        <input type="range" min={0} max={600} step={10} value={gas} onChange={(e) => setGas(Number(e.target.value))} />
      </label>
      <label>
        <span>Temperature <b>{temperature} °C</b></span>
        <input type="range" min={20} max={42} value={temperature} aria-valuetext={`${temperature} degrees Celsius`} onChange={(e) => setTemperature(Number(e.target.value))} />
      </label>
      <p className="recorded">Humidity, light and sound are recorded too. Only gas and heat raise the alarm.</p>
    </div>
  );
}
