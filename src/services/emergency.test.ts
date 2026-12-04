import { describe, expect, it } from "vitest";
import { erStatusFromTags } from "@/services/emergency";

describe("erStatusFromTags", () => {
  it("reads the OpenStreetMap emergency tag", () => {
    expect(erStatusFromTags({ emergency: "yes" })).toBe("confirmed");
    expect(erStatusFromTags({ emergency: "YES " })).toBe("confirmed");
    expect(erStatusFromTags({ emergency: "no" })).toBe("none");
  });

  it("treats missing or unusual values as unconfirmed", () => {
    expect(erStatusFromTags(undefined)).toBe("unconfirmed");
    expect(erStatusFromTags({})).toBe("unconfirmed");
    expect(erStatusFromTags({ emergency: "designated" })).toBe("unconfirmed");
  });
});
