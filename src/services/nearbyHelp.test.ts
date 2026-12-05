import { describe, expect, it } from "vitest";
import { translateUiText } from "@/i18n/translateUiText";
import {
  HELP_KIND_LABELS,
  HELP_NOTES,
  helpKindFromTags,
  selectNearbyHelp,
  type CuratedHelpPoint,
  type HelpCandidate,
} from "@/services/nearbyHelp";
import { FIRST_AID_POINTS } from "@/data/firstAidPoints";

const ORIGIN = { lat: 33.89, lng: 35.5 };

function place(
  id: string,
  kind: HelpCandidate["kind"],
  kmNorth: number,
): HelpCandidate {
  return { id, name: id, kind, lat: ORIGIN.lat + kmNorth / 111.2, lng: ORIGIN.lng };
}

describe("helpKindFromTags", () => {
  it("recognises ambulance, Civil Defense and first-aid places", () => {
    expect(helpKindFromTags({ emergency: "ambulance_station" })).toBe("ambulance");
    expect(helpKindFromTags({ amenity: "civil_defence" })).toBe("civil-defense");
    expect(helpKindFromTags({ amenity: "fire_station" })).toBe("civil-defense");
    expect(helpKindFromTags({ emergency: "defibrillator" })).toBe("first-aid");
  });

  it("keeps general clinics and dispensaries", () => {
    expect(helpKindFromTags({ amenity: "clinic" }, "Ebn-Nafis Polyclinic")).toBe("clinic");
    expect(helpKindFromTags({ healthcare: "centre" }, "مستوصف الأونروا")).toBe("clinic");
  });

  it("skips clinics that cannot help in an emergency", () => {
    for (const name of [
      "Clinilab",
      "Confidence Laboratory",
      "Fakih ivf",
      "ProSmile Clinic",
      "Diet Delights Nutrition Centre",
      "Advanced Eye Care",
      "مركز الاطباء للأشعه",
      "صيدلية هادي - الريف",
      "عيادة د.هيثم الرافعي لطب وجراحة العين",
      "مركز يموت للسمعيات",
      "الجمية اللبنانية لرعاية المعوقين",
      "",
    ]) {
      expect(helpKindFromTags({ amenity: "clinic" }, name), name).toBeNull();
    }
  });

  it("checks the English name too", () => {
    expect(
      helpKindFromTags({ amenity: "clinic", "name:en": "ProSmile Clinic" }, "عيادة بروسمايل"),
    ).toBeNull();
  });

  it("ignores schools and other places without help tags", () => {
    expect(helpKindFromTags({ amenity: "school" }, "Mont La Salle")).toBeNull();
  });
});

describe("selectNearbyHelp", () => {
  it("drops places outside the radius and sorts by distance", () => {
    const result = selectNearbyHelp(
      ORIGIN,
      [place("far", "ambulance", 6), place("b", "clinic", 2), place("a", "ambulance", 1)],
      4,
      [],
    );
    expect(result.map((help) => help.id)).toEqual(["a", "b"]);
  });

  it("limits each kind so clinics cannot crowd out ambulance stations", () => {
    const clinics = Array.from({ length: 10 }, (_, index) =>
      place(`clinic-${index}`, "clinic", 0.1 + index * 0.1),
    );
    const result = selectNearbyHelp(
      ORIGIN,
      [...clinics, place("red-cross", "ambulance", 3)],
      4,
      [],
    );
    expect(result.filter((help) => help.kind === "clinic")).toHaveLength(3);
    expect(result.some((help) => help.id === "red-cross")).toBe(true);
  });

  it("shows a place mapped twice only once", () => {
    const result = selectNearbyHelp(
      ORIGIN,
      [place("red-cross-a", "ambulance", 0.6), place("red-cross-b", "ambulance", 0.65)],
      4,
      [],
    );
    expect(result.map((help) => help.id)).toEqual(["red-cross-a"]);
  });

  it("always keeps hand-checked points such as school infirmaries", () => {
    const infirmary: CuratedHelpPoint = {
      id: "curated-school",
      name: "School infirmary",
      kind: "first-aid",
      lat: ORIGIN.lat + 1 / 111.2,
      lng: ORIGIN.lng,
      note: "Basic first aid only. Not a hospital.",
      source: "test",
      checked: "December 2026",
    };
    const result = selectNearbyHelp(
      ORIGIN,
      [place("aed-1", "first-aid", 0.1), place("aed-2", "first-aid", 0.5)],
      4,
      [infirmary],
    );
    expect(result.map((help) => help.id)).toEqual(["aed-1", "aed-2", "curated-school"]);
    expect(result[2].curated).toBe(true);
  });
});

describe("nearby help text", () => {
  it("is translated into Arabic and French", () => {
    const texts = new Set<string>([
      ...Object.values(HELP_KIND_LABELS),
      ...Object.values(HELP_NOTES),
      ...FIRST_AID_POINTS.flatMap((point) => (point.note ? [point.note] : [])),
      "Other emergency help nearby",
      "Directions",
      "Call this place",
      "1.2 km away (straight line)",
    ]);
    for (const text of texts) {
      expect(translateUiText(text, "ar"), text).not.toBe(text);
      expect(translateUiText(text, "fr"), text).not.toBe(text);
    }
  });
});

describe("built-in Lebanon help list", () => {
  it("has ambulance stations and Civil Defense centres the app recognises", async () => {
    const { LEBANON_HELP_SNAPSHOT } = await import("@/data/lebanonHelpSnapshot");
    const kinds = new Set(
      LEBANON_HELP_SNAPSHOT.map((place) => helpKindFromTags(place.tags, place.tags?.name ?? "")),
    );
    expect(kinds.has("ambulance")).toBe(true);
    expect(kinds.has("civil-defense")).toBe(true);
  });
});
