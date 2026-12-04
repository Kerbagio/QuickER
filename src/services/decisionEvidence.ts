import type { AvailabilityStatus } from "@/services/availability";
import type { ErStatus } from "@/services/emergency";

export type DecisionReason =
  | "nearest-is-best"
  | "faster-than-nearest"
  | "availability-tradeoff"
  | "er-tradeoff";

export interface ComparableHospital {
  id: string;
  name: string;
  etaMinutes: number;
  distanceKm: number;
  availability: { status: AvailabilityStatus };
  erStatus?: ErStatus;
}

export interface DecisionEvidence<T extends ComparableHospital> {
  recommended: T;
  nearestByDistance: T;
  fastestByEta: T;
  reason: DecisionReason;
  /** Positive means the recommendation is faster than the nearest option. */
  timeDeltaVsNearest: number;
  /** Positive means suitability/availability adds time over the raw fastest ETA. */
  timeDeltaVsFastest: number;
  distanceDeltaVsNearest: number;
}

export function buildDecisionEvidence<T extends ComparableHospital>(
  rankedHospitals: T[],
): DecisionEvidence<T> | null {
  const recommended = rankedHospitals[0];
  if (!recommended) return null;

  const nearestByDistance = rankedHospitals.reduce((nearest, hospital) =>
    hospital.distanceKm < nearest.distanceKm ? hospital : nearest,
  );
  const fastestByEta = rankedHospitals.reduce((fastest, hospital) =>
    hospital.etaMinutes < fastest.etaMinutes ? hospital : fastest,
  );
  const timeDeltaVsNearest =
    nearestByDistance.etaMinutes - recommended.etaMinutes;
  const timeDeltaVsFastest =
    recommended.etaMinutes - fastestByEta.etaMinutes;

  // Fall-through: the recommendation ties the nearest option on ETA.
  let reason: DecisionReason = "nearest-is-best";
  if (
    recommended.id === nearestByDistance.id &&
    recommended.id === fastestByEta.id
  ) {
    reason = "nearest-is-best";
  } else if (
    recommended.id !== fastestByEta.id &&
    timeDeltaVsFastest > 0
  ) {
    const erMovedItAhead =
      recommended.availability.status === fastestByEta.availability.status &&
      recommended.erStatus === "confirmed" &&
      fastestByEta.erStatus !== "confirmed";
    reason = erMovedItAhead ? "er-tradeoff" : "availability-tradeoff";
  } else if (timeDeltaVsNearest > 0) {
    reason = "faster-than-nearest";
  }

  return {
    recommended,
    nearestByDistance,
    fastestByEta,
    reason,
    timeDeltaVsNearest,
    timeDeltaVsFastest,
    distanceDeltaVsNearest:
      recommended.distanceKm - nearestByDistance.distanceKm,
  };
}
