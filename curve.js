// Firing curve calculations, all in °C, °C/h and minutes. No DOM here, so it can be tested in Node.

const COOLING_TO_ROOM_RATE = 20; // °C/h
export const FULL_SPEED = 999; // °C/h, "as fast as the kiln can go"

const tableFor = (list, category, oven) =>
  list.find((t) => t.kategori === category && (oven === undefined || t.ugn === oven)).tabell;

// size is the largest dimension of the piece: the diameter, if it is round.
const lookup = (table, size, layers) =>
  table.find((row) => String(size) in row)[size][layers];

export const ovensFor = (data, glass) =>
  data["Tider for uppvarmning"].filter((t) => t.kategori === glass.kategori).map((t) => t.ugn);

export const sizesFor = (data, glass) =>
  tableFor(data["Halltider"], glass.kategori).map((row) => Number(Object.keys(row)[0]));

// The table's [min, max] range, or null when it has a single value (tack fuse).
export function topRange(glass, firing) {
  const value = glass[`${firing}_topptemp`];
  return Array.isArray(value) ? value : null;
}

export function defaultTop(glass, firing) {
  const range = topRange(glass, firing);
  return range ? Math.round((range[0] + range[1]) / 2) : glass[`${firing}_topptemp`];
}

// Builds the five standard phases. A phase holds only what can be edited;
// computeCurve always works out start temperature and time.
export function buildPhases(data, { glass, oven, size, layers, top, hold, room }) {
  const melt = data["Inledande_smaltpunkt"];
  const upper = glass.o_astemp;
  const lower = glass.n_astemp;
  const heatTime = lookup(tableFor(data["Tider for uppvarmning"], glass.kategori, oven), size, layers);
  const coolTime = lookup(tableFor(data["Halltider"], glass.kategori), size, layers);
  const annealTime = lookup(tableFor(data["Avspanningstider"], glass.kategori), size, layers);
  const rate = (from, to, minutes) => Math.trunc((60 * Math.abs(to - from)) / minutes);

  return [
    { name: "Initial heating", rate: Math.min(FULL_SPEED, rate(room, melt, heatTime)), endTemp: melt, hold: 0 },
    { name: "Heat to top", rate: FULL_SPEED, endTemp: top, hold },
    { name: "Cool to annealing", rate: rate(top, upper, coolTime), endTemp: upper, hold: 0 },
    { name: "Anneal", rate: rate(upper, lower, annealTime), endTemp: lower, hold: 0 },
    { name: "Final cooling", rate: COOLING_TO_ROOM_RATE, endTemp: room, hold: 0 },
  ];
}

// Whether two lists of phases are the same schedule. The tolerance is just over half a degree
// Fahrenheit, the most that rounding can add when a value is typed back in in °F.
export function sameSchedule(a, b) {
  const close = (x, y) => Math.abs(x - y) < 0.3;
  return a.length === b.length && a.every((p, i) => !p.custom === !b[i].custom && p.name === b[i].name &&
    close(p.endTemp, b[i].endTemp) && close(p.rate, b[i].rate) && p.hold === b[i].hold);
}

// Walks the phases from room temperature and works out everything that depends on a neighbour.
export function computeCurve(room, phases) {
  let startTemp = room;
  let startTime = 0;
  const steps = phases.map((phase) => {
    // The small margin stops rounding noise from °F input or a link adding a whole minute.
    const exactTime = Math.abs((phase.endTemp - startTemp) / (phase.rate / 60)) + phase.hold;
    const time = Math.ceil(exactTime - 1e-3);
    const step = {
      ...phase,
      startTemp,
      startTime,
      time,
      endTime: startTime + time,
      direction: Math.sign(phase.endTemp - startTemp),
    };
    startTemp = phase.endTemp;
    startTime = step.endTime;
    return step;
  });
  return { steps, totalTime: startTime };
}

// Corner points [minute, temperature] for the chart.
export function curvePoints(room, steps) {
  const points = [[0, room]];
  for (const s of steps) {
    if (s.hold > 0) points.push([s.endTime - s.hold, s.endTemp]);
    points.push([s.endTime, s.endTemp]);
  }
  return points;
}
