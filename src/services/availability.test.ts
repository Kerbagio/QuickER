import { describe, expect, it } from "vitest";
import {
  sortForDispatch,
  type AvailabilityRecord,
  type AvailabilityStatus,
} from "@/services/availability";

const record = (status: AvailabilityStatus): AvailabilityRecord => ({
  status,
  source: status === "unknown" ? "unknown" : "demo",
  updatedAt: status === "unknown" ? null : "2026-07-20T00:00:00.000Z",
});

describe("sortForDispatch", () => {
  it("prioritizes eligibility tiers before ETA", () => {
    const result = sortForDispatch([
      { name: "Diverting", etaMinutes: 2, availability: record("diverting") },
      { name: "Unknown", etaMinutes: 3, availability: record("unknown") },
      { name: "Limited", etaMinutes: 7, availability: record("limited") },
      { name: "Accepting slow", etaMinutes: 12, availability: record("accepting") },
      { name: "Accepting fast", etaMinutes: 8, availability: record("accepting") },
    ]);

    expect(result.map((hospital) => hospital.name)).toEqual([
      "Accepting fast",
      "Accepting slow",
      "Limited",
      "Unknown",
      "Diverting",
    ]);
  });

  it("prefers an ER-confirmed hospital when it is at most 5 minutes slower", () => {
    const result = sortForDispatch([
      { name: "Untagged fast", etaMinutes: 8, erStatus: "unconfirmed" as const, availability: record("unknown") },
      { name: "ER slightly slower", etaMinutes: 12, erStatus: "confirmed" as const, availability: record("unknown") },
    ]);

    expect(result.map((hospital) => hospital.name)).toEqual([
      "ER slightly slower",
      "Untagged fast",
    ]);
  });

  it("keeps a much faster untagged hospital ahead of a far ER-confirmed one", () => {
    const result = sortForDispatch([
      { name: "ER far", etaMinutes: 20, erStatus: "confirmed" as const, availability: record("unknown") },
      { name: "Untagged near", etaMinutes: 6, erStatus: "unconfirmed" as const, availability: record("unknown") },
    ]);

    expect(result[0].name).toBe("Untagged near");
  });

  it("ranks hospitals tagged with no ER after every other hospital", () => {
    const result = sortForDispatch([
      { name: "No ER, very close", etaMinutes: 2, erStatus: "none" as const, availability: record("unknown") },
      { name: "Untagged", etaMinutes: 25, erStatus: "unconfirmed" as const, availability: record("unknown") },
      { name: "ER", etaMinutes: 30, erStatus: "confirmed" as const, availability: record("unknown") },
    ]);

    expect(result.map((hospital) => hospital.name)).toEqual([
      "Untagged",
      "ER",
      "No ER, very close",
    ]);
  });

  it("still applies availability before ER status", () => {
    const result = sortForDispatch([
      { name: "ER diverting", etaMinutes: 5, erStatus: "confirmed" as const, availability: record("diverting") },
      { name: "Untagged accepting", etaMinutes: 15, erStatus: "unconfirmed" as const, availability: record("accepting") },
    ]);

    expect(result[0].name).toBe("Untagged accepting");
  });

  it("puts the closer hospital first when ETAs are equal", () => {
    const result = sortForDispatch([
      { name: "Farther", etaMinutes: 4, distanceKm: 2.4, erStatus: "confirmed" as const, availability: record("unknown") },
      { name: "Closer", etaMinutes: 4, distanceKm: 2.1, erStatus: "confirmed" as const, availability: record("unknown") },
    ]);

    expect(result[0].name).toBe("Closer");
  });

  it("does not mutate the input array", () => {
    const input = [
      { name: "Second", etaMinutes: 10, availability: record("unknown") },
      { name: "First", etaMinutes: 5, availability: record("unknown") },
    ];

    sortForDispatch(input);
    expect(input.map((hospital) => hospital.name)).toEqual(["Second", "First"]);
  });
});
