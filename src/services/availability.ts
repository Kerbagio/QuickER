import {
  type ErStatus,
  UNCONFIRMED_ER_HANDICAP_MINUTES,
} from "@/services/emergency";

export type AvailabilityStatus =
  | "accepting"
  | "limited"
  | "diverting"
  | "unknown";

export interface AvailabilityRecord {
  status: AvailabilityStatus;
  updatedAt: string | null;
  source: "demo" | "unknown";
}

const STORAGE_KEY = "quicker.demoAvailability.v1";

function readRecords(): Record<string, AvailabilityRecord> {
  if (typeof window === "undefined") return {};

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Record<string, AvailabilityRecord>) : {};
  } catch {
    return {};
  }
}

export function getAvailability(hospitalId: string): AvailabilityRecord {
  return (
    readRecords()[hospitalId] ?? {
      status: "unknown",
      updatedAt: null,
      source: "unknown",
    }
  );
}

export function setDemoAvailability(
  hospitalId: string,
  status: AvailabilityStatus,
): AvailabilityRecord {
  const records = readRecords();
  const record: AvailabilityRecord = {
    status,
    updatedAt: new Date().toISOString(),
    source: "demo",
  };
  records[hospitalId] = record;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  return record;
}

export function clearDemoAvailability(): void {
  localStorage.removeItem(STORAGE_KEY);
}

const availabilityTier: Record<AvailabilityStatus, number> = {
  accepting: 0,
  limited: 1,
  unknown: 2,
  diverting: 3,
};

function erTier(status: ErStatus | undefined): number {
  return status === "none" ? 1 : 0;
}

function effectiveEta(hospital: {
  etaMinutes: number;
  erStatus?: ErStatus;
}): number {
  return (
    hospital.etaMinutes +
    (hospital.erStatus === "unconfirmed" ? UNCONFIRMED_ER_HANDICAP_MINUTES : 0)
  );
}

/**
 * Ranking order:
 * 1. Availability (accepting → limited → unknown → diverting)
 * 2. Hospitals tagged as having no ER go after every other hospital
 * 3. ETA, where an ER-confirmed hospital wins if it is at most
 *    UNCONFIRMED_ER_HANDICAP_MINUTES slower than an unconfirmed one
 * 4. Equal ETAs: the closer hospital first
 */
export function sortForDispatch<
  T extends {
    etaMinutes: number;
    availability: AvailabilityRecord;
    erStatus?: ErStatus;
    distanceKm?: number;
  },
>(hospitals: T[]): T[] {
  return [...hospitals].sort((first, second) => {
    const tierDifference =
      availabilityTier[first.availability.status] -
      availabilityTier[second.availability.status];
    return (
      tierDifference ||
      erTier(first.erStatus) - erTier(second.erStatus) ||
      effectiveEta(first) - effectiveEta(second) ||
      first.etaMinutes - second.etaMinutes ||
      (first.distanceKm ?? 0) - (second.distanceKm ?? 0)
    );
  });
}

export function availabilityLabel(status: AvailabilityStatus): string {
  switch (status) {
    case "accepting":
      return "Accepting (demo)";
    case "limited":
      return "Limited (demo)";
    case "diverting":
      return "Diverting (demo)";
    default:
      return "Availability unknown";
  }
}
