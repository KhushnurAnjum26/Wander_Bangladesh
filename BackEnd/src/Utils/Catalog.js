// Read-only helpers over the static division/place data (see Data/Divisions.data.js).
import { divisionsData } from "../Data/Divisions.data.js";

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const divisionList = divisionsData.map((d) => ({ id: d.id, name: d.name, tagline: d.tagline, capital: d.capital }));
export const divisionIds = new Set(divisionsData.map((d) => d.id));
export const divisionName = (id) => divisionsData.find((d) => d.id === id)?.name ?? id;

export const places = divisionsData.flatMap((d) =>
  d.touristSpots.map((s) => ({
    id: `${d.id}:${slug(s.name)}`,
    divisionId: d.id,
    divisionName: d.name,
    name: s.name,
    type: s.type,
    description: s.description,
    image: s.image
  }))
);

export const findPlace = (divisionId, name) => places.find((p) => p.divisionId === divisionId && p.name === name);

/** Approximate cost of travelling in each division, BDT per traveller per day. */
const DAILY_RATE = {
  dhaka: 5500, chattogram: 7000, sylhet: 7500, khulna: 8000,
  rajshahi: 5000, rangpur: 4800, mymensingh: 4800, barishal: 5500
};

export function estimateTotal({ divisions, travelers, days }) {
  const avg = divisions.reduce((sum, id) => sum + (DAILY_RATE[id] ?? 6000), 0) / divisions.length;
  return Math.round((avg * days * travelers) / 100) * 100;
}
