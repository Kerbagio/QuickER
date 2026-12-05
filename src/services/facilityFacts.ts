import {
  LEBANON_FACILITY_FACTS,
  LEBANON_FACTS_CHECKED,
} from "@/data/lebanonFacilityFacts";
import { erStatusFromTags, type ErStatus } from "@/services/emergency";
import type { HelpKind } from "@/services/nearbyHelp";

/**
 * Researched facts that override OpenStreetMap tags for specific facilities.
 * - er: has an emergency department (confirmed by research)
 * - no-er: a real hospital, but without an emergency department
 *   (psychiatric, elderly care, rehabilitation, chronic care, eye-only…)
 * - closed: reported closed; ranked last with a warning
 * - restricted: may not treat the public (e.g. military hospitals)
 * - not-hospital: mapped as a hospital but is not one (Red Cross station,
 *   vet, lab, pharmacy, outpatient clinic, duplicate entry…); removed from
 *   the ranking, and listed as nearby help when `help` is set
 */
export type FacilityStatus =
  | "er"
  | "no-er"
  | "closed"
  | "restricted"
  | "not-hospital";

export interface FacilityFact {
  status: FacilityStatus;
  /** Short English explanation, shown to the user for warnings. */
  note?: string;
  /** For not-hospital entries that can still help (Red Cross, clinics…). */
  help?: HelpKind;
  /** Where the fact comes from. */
  source: string;
}

export const FACILITY_NOTES = {
  noEr: "No emergency department (specialised hospital). Choose another hospital for emergencies.",
  closed: "Reported closed. Call before going.",
  restricted: "Military hospital. It may only treat military patients; call first.",
} as const;

export { LEBANON_FACTS_CHECKED };

export function facilityFact(osmId: string): FacilityFact | undefined {
  return LEBANON_FACILITY_FACTS[osmId];
}

export function isNotAHospital(osmId: string): boolean {
  return facilityFact(osmId)?.status === "not-hospital";
}

/** The kind of help a mapped "hospital" that is not one can still give. */
export function facilityHelpKind(osmId: string): HelpKind | undefined {
  const fact = facilityFact(osmId);
  return fact?.status === "not-hospital" ? fact.help : undefined;
}

/** ER status from researched facts first, then from the OSM emergency tag. */
export function resolveErStatus(
  osmId: string,
  tags: Record<string, string> | undefined,
): ErStatus {
  const fact = facilityFact(osmId);
  switch (fact?.status) {
    case "er":
      return "confirmed";
    case "no-er":
    case "closed":
    case "restricted":
    case "not-hospital":
      return "none";
    default:
      return erStatusFromTags(tags);
  }
}

/** A warning to show next to the hospital, if any. */
export function facilityNote(osmId: string): string | undefined {
  const fact = facilityFact(osmId);
  if (!fact) return undefined;
  if (fact.note) return fact.note;
  if (fact.status === "no-er") return FACILITY_NOTES.noEr;
  if (fact.status === "closed") return FACILITY_NOTES.closed;
  if (fact.status === "restricted") return FACILITY_NOTES.restricted;
  return undefined;
}
