import { FIRST_AID_POINTS } from "@/data/firstAidPoints";

/**
 * Places that can help in an emergency but are not hospitals: ambulance
 * stations (e.g. Lebanese Red Cross), Civil Defense and fire stations,
 * first-aid points (school infirmaries, defibrillators) and clinics.
 * They are listed separately from the hospital ranking, never instead of it.
 */
export type HelpKind = "ambulance" | "civil-defense" | "first-aid" | "clinic";

export interface NearbyHelp {
  id: string;
  /** Empty when the map has no name; show the kind label instead. */
  name: string;
  kind: HelpKind;
  lat: number;
  lng: number;
  /** Straight-line distance; these places are not routed. */
  distanceKm: number;
  note: string;
  phone?: string;
  hours?: string;
  /** Added by hand (src/data/firstAidPoints.ts), not from the map. */
  curated?: boolean;
}

/** A hand-checked help point, for places the map does not have. */
export interface CuratedHelpPoint {
  id: string;
  name: string;
  kind: HelpKind;
  lat: number;
  lng: number;
  note?: string;
  hours?: string;
  phone?: string;
  /** Who confirmed it and how. */
  source: string;
  /** When it was last confirmed, e.g. "December 2026". */
  checked: string;
}

export interface HelpCandidate {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: HelpKind;
  tags?: Record<string, string>;
}

export const HELP_RADIUS_KM = 4;
const MAX_HELP_PLACES = 8;
/** Same-kind places closer than this are one place mapped twice. */
const SAME_PLACE_KM = 0.1;
const LIMIT_PER_KIND: Record<HelpKind, number> = {
  ambulance: 2,
  "civil-defense": 2,
  "first-aid": 2,
  clinic: 3,
};

export const HELP_KIND_LABELS: Record<HelpKind, string> = {
  ambulance: "Ambulance station",
  "civil-defense": "Civil Defense / fire station",
  "first-aid": "First aid",
  clinic: "Clinic / health centre",
};

export const HELP_NOTES: Record<HelpKind, string> = {
  ambulance:
    "Not a hospital. Calling the ambulance number is usually faster than going there.",
  "civil-defense":
    "Not a hospital. Rescue and first aid; crews may be out on calls.",
  "first-aid": "Basic first aid only. Not a hospital.",
  clinic:
    "No emergency department. May help with minor injuries during opening hours.",
};

// Clinics that cannot help in an emergency (labs, diet, IVF, dental, eye,
// pharmacies, hearing, disability care…), in English, French and Arabic.
const NOT_EMERGENCY_CLINIC =
  /lab(s|orat\w*)?\b|\b(diet|nutrition\w*|ivf|fertili\w*|dental|dentist\w*|orthodont\w*|eye|optic\w*|vision|beauty|aesthetic\w*|cosmetic\w*|laser|derma\w*|therapy|physio\w*|radiolog\w*|imaging|scan|diagnostic\w*|psych\w*|hair|spa|vet|veterin\w*|pharmac\w*|audio\w*|hearing|disab\w*)\b|smile|مختبر|أشع|اشع|أسنان|اسنان|تجميل|بيطري|نظر|عيون|جراحة العين|صيدلي|سمعي|معوق/i;
const NOT_EMERGENCY_SPECIALITY =
  /dentist|ophthalmolog|dermatolog|psychiatr|radiolog|fertility|nutrition|plastic|cosmetic|optometr/i;

const FIRST_AID_EMERGENCY_TAGS = new Set([
  "first_aid",
  "first_aid_kit",
  "defibrillator",
]);

/** What kind of help an OpenStreetMap place offers, or null if none. */
export function helpKindFromTags(
  tags: Record<string, string> = {},
  name = "",
): HelpKind | null {
  const { emergency, amenity, healthcare } = tags;
  if (emergency === "ambulance_station") return "ambulance";
  if (
    amenity === "fire_station" ||
    amenity === "civil_defence" ||
    emergency === "civil_defence"
  ) {
    return "civil-defense";
  }
  if (
    (emergency && FIRST_AID_EMERGENCY_TAGS.has(emergency)) ||
    amenity === "first_aid" ||
    healthcare === "first_aid"
  ) {
    return "first-aid";
  }
  if (
    amenity === "clinic" ||
    healthcare === "clinic" ||
    healthcare === "centre"
  ) {
    if (!name.trim()) return null;
    // Check every language: a dental clinic may only say so in its English name.
    const allNames = [name, tags["name:en"], tags["name:fr"], tags["name:ar"]]
      .filter(Boolean)
      .join(" ");
    if (NOT_EMERGENCY_CLINIC.test(allNames)) return null;
    if (NOT_EMERGENCY_SPECIALITY.test(tags["healthcare:speciality"] ?? "")) {
      return null;
    }
    return "clinic";
  }
  return null;
}

/** First phone number from map tags, cleaned for a tel: link. */
export function phoneFromTags(
  tags: Record<string, string> | undefined,
): string | undefined {
  const raw = tags?.phone ?? tags?.["contact:phone"];
  if (!raw) return undefined;
  const first = raw.split(/[;,]/)[0].replace(/[^\d+]/g, "");
  return first.length >= 3 ? first : undefined;
}

function distanceKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * The closest help places within radiusKm: a few of each kind so clinics do
 * not crowd out ambulance stations. Hand-checked points are always kept.
 */
export function selectNearbyHelp(
  origin: { lat: number; lng: number },
  candidates: HelpCandidate[],
  radiusKm = HELP_RADIUS_KM,
  curatedPoints: CuratedHelpPoint[] = FIRST_AID_POINTS,
): NearbyHelp[] {
  const curated: NearbyHelp[] = curatedPoints.map((point) => ({
    id: point.id,
    name: point.name,
    kind: point.kind,
    lat: point.lat,
    lng: point.lng,
    distanceKm: distanceKm(origin, point),
    note: point.note ?? HELP_NOTES[point.kind],
    phone: point.phone,
    hours: point.hours,
    curated: true,
  }));
  const fromMap: NearbyHelp[] = [
    ...new Map(candidates.map((place) => [place.id, place])).values(),
  ].map((place) => ({
    id: place.id,
    name: place.name,
    kind: place.kind,
    lat: place.lat,
    lng: place.lng,
    distanceKm: distanceKm(origin, place),
    note: HELP_NOTES[place.kind],
    phone: phoneFromTags(place.tags),
    hours: place.tags?.opening_hours,
  }));

  const byDistance = (first: NearbyHelp, second: NearbyHelp) =>
    first.distanceKm - second.distanceKm;
  const nearbyCurated = curated
    .filter((place) => place.distanceKm <= radiusKm)
    .sort(byDistance);

  const perKind: Record<HelpKind, number> = {
    ambulance: 0,
    "civil-defense": 0,
    "first-aid": 0,
    clinic: 0,
  };
  const picked: NearbyHelp[] = [];
  for (const place of fromMap
    .filter((candidate) => candidate.distanceKm <= radiusKm)
    .sort(byDistance)) {
    if (perKind[place.kind] >= LIMIT_PER_KIND[place.kind]) continue;
    const mappedTwice = picked.some(
      (other) =>
        other.kind === place.kind && distanceKm(other, place) < SAME_PLACE_KM,
    );
    if (mappedTwice) continue;
    perKind[place.kind] += 1;
    picked.push(place);
  }

  const room = Math.max(MAX_HELP_PLACES - nearbyCurated.length, 0);
  return [...nearbyCurated, ...picked.slice(0, room)].sort(byDistance);
}
