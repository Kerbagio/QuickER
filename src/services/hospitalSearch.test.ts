import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchHospitalsFromOSM: vi.fn(),
  fetchHelpPointsFromOSM: vi.fn(),
  calculateHospitalEtas: vi.fn(),
  recordDecision: vi.fn(),
}));

vi.mock("@/services/osm", () => ({
  fetchHospitalsFromOSM: mocks.fetchHospitalsFromOSM,
  fetchHelpPointsFromOSM: mocks.fetchHelpPointsFromOSM,
}));

vi.mock("@/services/routing", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/routing")>();
  return {
    ...actual,
    calculateHospitalEtas: mocks.calculateHospitalEtas,
  };
});

vi.mock("@/services/analytics", () => ({
  recordDecision: mocks.recordDecision,
}));

import {
  HospitalSearchError,
  searchHospitals,
} from "@/services/hospitalSearch";

describe("searchHospitals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("navigator", { onLine: true });
    mocks.fetchHelpPointsFromOSM.mockResolvedValue([]);
  });

  afterAll(() => vi.unstubAllGlobals());

  it("runs discovery and routing, then returns and records the fastest option", async () => {
    mocks.fetchHospitalsFromOSM.mockResolvedValue([
      {
        id: "hospital-a",
        name: "Hospital A",
        lat: 33.9,
        lng: 35.5,
        tags: { emergency: "yes" },
      },
      {
        id: "hospital-b",
        name: "Hospital B",
        lat: 33.91,
        lng: 35.51,
        tags: { emergency: "yes" },
      },
    ]);
    mocks.calculateHospitalEtas.mockResolvedValue({
      estimates: [
        {
          hospitalId: "hospital-a",
          durationMinutes: 12,
          distanceKm: 4.2,
          source: "road-network",
        },
        {
          hospitalId: "hospital-b",
          durationMinutes: 7,
          distanceKm: 3.4,
          source: "road-network",
        },
      ],
      source: "road-network",
      notice: "Road ETAs",
      generatedAt: "2026-07-20T00:00:00.000Z",
    });

    const result = await searchHospitals(33.89, 35.5, {
      radius: 8,
      emergencyType: "general",
    });

    expect(result.bestOption.name).toBe("Hospital B");
    expect(result.bestOption.etaMinutes).toBe(7);
    expect(result.hospitals).toHaveLength(2);
    expect(mocks.recordDecision).toHaveBeenCalledWith(
      expect.objectContaining({
        recommendedHospital: "Hospital B",
        etaMinutes: 7,
        candidateCount: 2,
      }),
    );
  });

  it("labels the result when specialty metadata is unavailable", async () => {
    mocks.fetchHospitalsFromOSM.mockResolvedValue([
      {
        id: "general-hospital",
        name: "General Hospital",
        lat: 33.9,
        lng: 35.5,
        tags: { emergency: "yes" },
      },
    ]);
    mocks.calculateHospitalEtas.mockResolvedValue({
      estimates: [
        {
          hospitalId: "general-hospital",
          durationMinutes: 9,
          distanceKm: 2.5,
          source: "road-network",
        },
      ],
      source: "road-network",
      notice: "Road ETAs",
      generatedAt: "2026-07-20T00:00:00.000Z",
    });

    const result = await searchHospitals(33.89, 35.5, {
      emergencyType: "pediatric",
    });

    expect(result.specialtyFallback).toBe(true);
    expect(result.bestOption.specialtyMatch).toBe("unknown");
  });

  it("can build a dashboard or scenario snapshot without inflating decision history", async () => {
    mocks.fetchHospitalsFromOSM.mockResolvedValue([
      {
        id: "hospital-a",
        name: "Hospital A",
        lat: 33.9,
        lng: 35.5,
        tags: { emergency: "yes" },
      },
    ]);
    mocks.calculateHospitalEtas.mockResolvedValue({
      estimates: [
        {
          hospitalId: "hospital-a",
          durationMinutes: 6,
          distanceKm: 2,
          source: "road-network",
        },
      ],
      source: "road-network",
      notice: "Road ETAs",
      generatedAt: "2026-07-20T00:00:00.000Z",
    });

    await searchHospitals(33.89, 35.5, {
      emergencyType: "general",
      recordDecision: false,
    });

    expect(mocks.recordDecision).not.toHaveBeenCalled();
  });

  it("removes researched non-hospitals and applies researched ER facts", async () => {
    mocks.fetchHospitalsFromOSM.mockResolvedValue([
      {
        id: "node-8210281883",
        name: "Pet market & Vet hospital",
        lat: 33.9,
        lng: 35.5,
        tags: { emergency: "yes" },
      },
      {
        id: "node-713413597",
        name: "American University Hospital",
        lat: 33.9,
        lng: 35.48,
        tags: {},
      },
    ]);
    mocks.calculateHospitalEtas.mockResolvedValue({
      estimates: [
        {
          hospitalId: "node-713413597",
          durationMinutes: 6,
          distanceKm: 2,
          source: "road-network",
        },
      ],
      source: "road-network",
      notice: "Road ETAs",
      generatedAt: "2026-12-05T00:00:00.000Z",
    });

    const result = await searchHospitals(33.89, 35.5, { recordDecision: false });

    expect(result.hospitals.map((hospital) => hospital.name)).toEqual([
      "American University Hospital",
    ]);
    expect(result.bestOption.erStatus).toBe("confirmed");
    const routed = mocks.calculateHospitalEtas.mock.calls[0][1] as Array<{ id: string }>;
    expect(routed.map((candidate) => candidate.id)).toEqual(["node-713413597"]);
  });

  it("lists Red Cross stations and clinics as nearby help, not as hospitals", async () => {
    mocks.fetchHospitalsFromOSM.mockResolvedValue([
      {
        id: "way-478650547",
        name: "Lebanese Red Cross",
        lat: 33.8945,
        lng: 35.5,
        tags: { amenity: "hospital", name: "Lebanese Red Cross" },
      },
      {
        id: "node-713413597",
        name: "American University Hospital",
        lat: 33.9,
        lng: 35.48,
        tags: {},
      },
    ]);
    mocks.fetchHelpPointsFromOSM.mockResolvedValue([
      {
        id: "node-1",
        name: "Civil Defense",
        lat: 33.89,
        lng: 35.51,
        tags: { amenity: "civil_defence", name: "Civil Defense" },
      },
      {
        id: "node-2",
        name: "Clinilab",
        lat: 33.89,
        lng: 35.501,
        tags: { amenity: "clinic", name: "Clinilab" },
      },
    ]);
    mocks.calculateHospitalEtas.mockResolvedValue({
      estimates: [
        {
          hospitalId: "node-713413597",
          durationMinutes: 6,
          distanceKm: 2,
          source: "road-network",
        },
      ],
      source: "road-network",
      notice: "Road ETAs",
      generatedAt: "2026-12-05T00:00:00.000Z",
    });

    const result = await searchHospitals(33.89, 35.5, { recordDecision: false });

    expect(result.hospitals.map((hospital) => hospital.id)).toEqual(["node-713413597"]);
    expect(result.nearbyHelp.map((place) => [place.name, place.kind])).toEqual([
      ["Lebanese Red Cross", "ambulance"],
      ["Civil Defense", "civil-defense"],
    ]);
  });

  it("still returns hospitals when the nearby-help lookup fails", async () => {
    mocks.fetchHelpPointsFromOSM.mockRejectedValue(new Error("Overpass down"));
    mocks.fetchHospitalsFromOSM.mockResolvedValue([
      { id: "node-1", name: "Hospital", lat: 33.9, lng: 35.5, tags: {} },
    ]);
    mocks.calculateHospitalEtas.mockResolvedValue({
      estimates: [
        { hospitalId: "node-1", durationMinutes: 5, distanceKm: 1, source: "road-network" },
      ],
      source: "road-network",
      notice: "Road ETAs",
      generatedAt: "2026-12-05T00:00:00.000Z",
    });

    const result = await searchHospitals(33.89, 35.5, { recordDecision: false });

    expect(result.hospitals).toHaveLength(1);
    expect(result.nearbyHelp).toEqual([]);
  });

  it("returns a typed error when discovery finds no hospitals", async () => {
    mocks.fetchHospitalsFromOSM.mockResolvedValue([]);

    await expect(searchHospitals(33.89, 35.5)).rejects.toMatchObject({
      name: "HospitalSearchError",
      code: "no-hospitals",
    } satisfies Partial<HospitalSearchError>);
  });

  it("distinguishes a public provider outage from an empty local result", async () => {
    mocks.fetchHospitalsFromOSM.mockRejectedValue(new Error("provider down"));

    await expect(searchHospitals(33.89, 35.5)).rejects.toMatchObject({
      name: "HospitalSearchError",
      code: "provider-unavailable",
    } satisfies Partial<HospitalSearchError>);
  });
});
