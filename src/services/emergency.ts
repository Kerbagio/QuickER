export const EMERGENCY_TYPES = [
  "general",
  "cardiac",
  "pediatric",
  "maternity",
] as const;

export type EmergencyType = (typeof EMERGENCY_TYPES)[number];

export function isEmergencyType(value: unknown): value is EmergencyType {
  return (
    typeof value === "string" &&
    EMERGENCY_TYPES.includes(value as EmergencyType)
  );
}

export function normalizeEmergencyType(
  value: string | null | undefined,
): EmergencyType {
  return isEmergencyType(value) ? value : "general";
}

/**
 * Whether OpenStreetMap says a hospital has an emergency department.
 * - confirmed: tagged emergency=yes
 * - none: tagged emergency=no (explicitly no emergency department)
 * - unconfirmed: no tag (most hospitals; their ER status is unknown)
 */
export type ErStatus = "confirmed" | "unconfirmed" | "none";

/**
 * Minutes an ER-confirmed hospital may be slower and still rank ahead of an
 * unconfirmed one. Most hospitals in OSM are untagged, so a strict
 * "confirmed first" rule would send people to a far small clinic over a
 * nearby major hospital.
 */
export const UNCONFIRMED_ER_HANDICAP_MINUTES = 5;

export function erStatusFromTags(
  tags: Record<string, string> | undefined,
): ErStatus {
  const value = tags?.emergency?.trim().toLowerCase();
  if (value === "yes") return "confirmed";
  if (value === "no") return "none";
  return "unconfirmed";
}

export function erStatusLabel(status: ErStatus): string {
  switch (status) {
    case "confirmed":
      return "ER confirmed";
    case "none":
      return "No ER listed";
    default:
      return "ER not confirmed";
  }
}

export function emergencyTypeLabel(value: EmergencyType): string {
  return value === "general"
    ? "General ER"
    : `${value[0].toUpperCase()}${value.slice(1)}`;
}
