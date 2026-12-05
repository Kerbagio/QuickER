import { describe, expect, it } from "vitest";
import { LEBANON_FACILITY_FACTS } from "@/data/lebanonFacilityFacts";
import { LEBANON_HOSPITAL_SNAPSHOT } from "@/data/lebanonHospitalSnapshot";
import { translateUiText } from "@/i18n/translateUiText";
import {
  FACILITY_NOTES,
  facilityNote,
  isNotAHospital,
  resolveErStatus,
} from "@/services/facilityFacts";

const AUBMC = "node-713413597";
const VET_TAGGED_AS_ER = "node-8210281883";
const PSYCHIATRIC_HOSPITAL = "way-844266947";
const BINT_JBEIL_GOVERNMENTAL = "way-1047470386";

describe("facility facts", () => {
  it("confirms researched emergency departments even without an OSM tag", () => {
    expect(resolveErStatus(AUBMC, {})).toBe("confirmed");
  });

  it("removes places that are not hospitals, even when tagged emergency=yes", () => {
    expect(isNotAHospital(VET_TAGGED_AS_ER)).toBe(true);
    expect(isNotAHospital(AUBMC)).toBe(false);
  });

  it("marks specialised and closed hospitals as having no usable ER", () => {
    expect(resolveErStatus(PSYCHIATRIC_HOSPITAL, { emergency: "yes" })).toBe("none");
    expect(resolveErStatus(BINT_JBEIL_GOVERNMENTAL, {})).toBe("none");
    expect(facilityNote(BINT_JBEIL_GOVERNMENTAL)).toMatch(/closed/i);
  });

  it("falls back to the OSM tag for hospitals without researched facts", () => {
    expect(resolveErStatus("node-1", { emergency: "yes" })).toBe("confirmed");
    expect(resolveErStatus("node-1", {})).toBe("unconfirmed");
  });

  it("gives every fact a source", () => {
    for (const fact of Object.values(LEBANON_FACILITY_FACTS)) {
      expect(fact.source.length).toBeGreaterThan(10);
    }
  });

  it("translates every warning shown to users into Arabic and French", () => {
    const notes = new Set<string>(Object.values(FACILITY_NOTES));
    for (const id of Object.keys(LEBANON_FACILITY_FACTS)) {
      const note = facilityNote(id);
      if (note) notes.add(note);
    }
    for (const note of notes) {
      expect(translateUiText(note, "ar"), note).not.toBe(note);
      expect(translateUiText(note, "fr"), note).not.toBe(note);
    }
  });

  it("keeps non-hospitals out of the built-in snapshot", () => {
    const ids = new Set(LEBANON_HOSPITAL_SNAPSHOT.map((hospital) => hospital.id));
    expect(ids.has(AUBMC)).toBe(true);
    expect(ids.has(VET_TAGGED_AS_ER)).toBe(false);
    // Red Cross stations stay so they can be listed as nearby help offline.
    expect(ids.has("way-478650547")).toBe(true);
  });
});
