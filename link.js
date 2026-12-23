// Turns a schedule into the part of the link after #, and back. No DOM here, so it can be tested in Node.
//
// Every phase is in the link, also when the schedule is not edited. A link on an old firing sheet
// therefore keeps its schedule even if tables.json has changed since.

import { ovensFor, sizesFor, buildPhases } from "./curve.js";

export const LIMITS = { top: [550, 900], room: [10, 30], hold: [1, 15], layers: [1, 5] };
const PHASE_LIMITS = { endTemp: [0, 1000], rate: [0.5, 9999], hold: [0, 1440] };
const MAX_PHASES = 40;
export const MAX_NAME = 40;

// Six decimals keep a value typed in °F exact enough to show the same number again.
const short = (n) => String(Number(n.toFixed(6)));

// The names are single letters to keep the QR code on the firing sheet easy to scan.
export function encodeSchedule(data, { settings: s, phases, edited, unit }) {
  const standard = buildPhases(data, s).map((p) => p.name);
  const params = new URLSearchParams({
    g: s.glass.namn, k: s.oven, f: s.firing, s: s.size, l: s.layers,
    t: short(s.top), h: s.hold, r: short(s.room), u: unit,
  });
  if (edited) params.set("e", 1);
  // One phase is kind_endTemp_rate_hold. The kind is a standard phase's number, or 0 for the user's own.
  params.set("p", phases.map((p) =>
    [p.custom ? 0 : standard.indexOf(p.name) + 1, short(p.endTemp), short(p.rate), p.hold].join("_")).join("*"));
  for (const p of phases) if (p.custom) params.append("n", p.name);
  return params.toString();
}

// Returns null if anything is missing or out of range, so a damaged link never gives half a schedule.
export function decodeSchedule(data, text) {
  const params = new URLSearchParams(text);
  const number = (value, [min, max]) => {
    const n = value === null || value === undefined || value.trim() === "" ? NaN : Number(value);
    if (!(n >= min - 1e-3 && n <= max + 1e-3)) throw new RangeError("out of range");
    return n;
  };
  const whole = (value, limits) => {
    const n = number(value, limits);
    if (!Number.isInteger(n)) throw new RangeError("not a whole number");
    return n;
  };
  const oneOf = (value, allowed) => {
    if (!allowed.includes(value)) throw new RangeError("unknown value");
    return value;
  };
  try {
    const glassIndex = data.Glassorter.findIndex((g) => g.namn === params.get("g"));
    const glass = data.Glassorter[glassIndex];
    if (!glass) return null;
    const settings = {
      glassIndex: String(glassIndex),
      glass,
      oven: oneOf(params.get("k"), ovensFor(data, glass)),
      firing: oneOf(params.get("f"), ["f", "s", "t"]),
      size: oneOf(Number(params.get("s")), sizesFor(data, glass)),
      layers: whole(params.get("l"), LIMITS.layers),
      top: number(params.get("t"), LIMITS.top),
      hold: whole(params.get("h"), LIMITS.hold),
      room: number(params.get("r"), LIMITS.room),
    };
    const calculated = buildPhases(data, settings);
    const names = params.getAll("n");
    const parts = (params.get("p") ?? "").split("*");
    if (parts.length > MAX_PHASES) return null;
    const phases = parts.map((part) => {
      const [kind, endTemp, rate, hold, ...extra] = part.split("_");
      if (extra.length) throw new RangeError("too many values");
      const values = {
        rate: number(rate, PHASE_LIMITS.rate),
        endTemp: number(endTemp, PHASE_LIMITS.endTemp),
        hold: whole(hold, PHASE_LIMITS.hold),
      };
      const index = whole(kind, [0, calculated.length]);
      if (index > 0) return { name: calculated[index - 1].name, ...values };
      return { name: (names.shift() ?? "").trim().slice(0, MAX_NAME) || "Your phase", custom: true, ...values };
    });
    const close = (a, b) => Math.abs(a - b) < 1e-3;
    const matches = phases.length === calculated.length && phases.every((p, i) => !p.custom &&
      p.name === calculated[i].name && ["rate", "endTemp", "hold"].every((key) => close(p[key], calculated[i][key])));
    return {
      settings, phases,
      edited: params.has("e") || !matches,
      // Not edited by the user, yet different: the tables have changed since the link was made.
      outdated: !params.has("e") && !matches,
      unit: params.get("u") === "F" ? "F" : "C",
    };
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}
