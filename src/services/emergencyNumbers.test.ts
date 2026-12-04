import { describe, expect, it } from "vitest";
import { emergencyContactFor } from "@/services/emergencyNumbers";

describe("emergencyContactFor", () => {
  it("uses the Lebanese Red Cross ambulance number in Lebanon", () => {
    const contact = emergencyContactFor("Asia/Beirut");
    expect(contact.number).toBe("140");
    expect(contact.alternate?.number).toBe("112");
    expect(contact.known).toBe(true);
  });

  it("detects common countries from the time zone", () => {
    expect(emergencyContactFor("Europe/Paris").number).toBe("15");
    expect(emergencyContactFor("Europe/London").number).toBe("999");
    expect(emergencyContactFor("America/New_York").number).toBe("911");
    expect(emergencyContactFor("Asia/Dubai").number).toBe("998");
  });

  it("uses 112 for other European time zones", () => {
    const contact = emergencyContactFor("Europe/Berlin");
    expect(contact.number).toBe("112");
    expect(contact.known).toBe(true);
  });

  it("falls back to the browser language region", () => {
    expect(emergencyContactFor("Etc/UTC", ["ar-LB"]).number).toBe("140");
  });

  it("marks unknown places as a guess", () => {
    const contact = emergencyContactFor("Asia/Tokyo", ["ja-JP"]);
    expect(contact.number).toBe("112");
    expect(contact.known).toBe(false);
  });
});
