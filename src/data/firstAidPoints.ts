// Hand-checked first-aid points that the map does not have, such as school
// infirmaries. They show up in "Other emergency help nearby" for anyone
// within a few kilometres.
//
// Only add a place after confirming it with the place itself: where exactly
// the infirmary is, when it is staffed, and who can use it. Example:
//
// {
//   id: "curated-example-school-infirmary",
//   name: "Example School infirmary",
//   kind: "first-aid",
//   lat: 33.8664,
//   lng: 35.5776,
//   note: "School infirmary. For students and staff during school hours; ask at the main gate.",
//   hours: "Mo-Fr 07:30-15:00",
//   phone: "+9611000000",
//   source: "Confirmed by phone with the school office",
//   checked: "December 2026",
// },
//
// A custom note must also be added to src/i18n/runtimeTranslations.ts in
// Arabic and French (a test checks this).

import type { CuratedHelpPoint } from "@/services/nearbyHelp";

export const FIRST_AID_POINTS: CuratedHelpPoint[] = [];
