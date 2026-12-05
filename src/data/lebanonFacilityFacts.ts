// Researched facts about facilities that OpenStreetMap lists as hospitals in
// Lebanon. Keys are OSM ids in the app's "<type>-<id>" form.
//
// Rules used when researching (December 2026):
// - "er" only when a source explicitly lists an emergency department/room.
//   A profile that does not mention one is NOT treated as "no ER".
// - "no-er" only for hospitals whose own profile describes specialised or
//   long-term care (psychiatric, elderly, chronic, eye/ENT…).
// - "closed" from WHO Lebanon situation reports or the OSM name itself.
// - "not-hospital" for entries that are clearly not emergency hospitals
//   (Red Cross stations, a vet, labs, pharmacies, dispensaries, outpatient
//   centres, duplicate map entries).
//
// ⚠️ Facilities change, especially during conflict. Re-check before releases.

import type { FacilityFact } from "@/services/facilityFacts";

export const LEBANON_FACTS_CHECKED = "December 2026";

const SYNDICATE = (id: number) =>
  `Syndicate of Hospitals in Lebanon profile: https://syndicateofhospitals.org.lb/Hospitals/Details/${id}`;
const WHO_SITREP_25 =
  "WHO Lebanon Emergency Sitrep 25 (2026): https://www.emro.who.int/images/stories/lebanon/Lebanon-Emergency-Sitrep-25-2026.pdf";
const OSM_ENTRY = "OpenStreetMap entry: name/tags show it is not an emergency hospital";
const WHO_CLOSED_NOTE =
  "Reported closed by WHO (mid-2026). Call before going.";

export const LEBANON_FACILITY_FACTS: Record<string, FacilityFact> = {
  // ── Emergency department confirmed ─────────────────────────────────────
  "node-713413597": { status: "er", source: SYNDICATE(208) }, // AUBMC
  "way-835250420": { status: "er", source: SYNDICATE(40) }, // Hôtel-Dieu de France
  "way-284813931": { status: "er", source: SYNDICATE(118) }, // Saint George Hospital UMC
  "way-566103031": { status: "er", source: SYNDICATE(216) }, // Clemenceau Medical Center
  "way-642515061": { status: "er", source: SYNDICATE(81) }, // Al Zahraa University Hospital
  "way-993570500": {
    status: "er",
    source: "Wikipedia, Rafik Hariri University Hospital: https://en.wikipedia.org/wiki/Rafik_Hariri_University_Hospital",
  },
  "way-835249938": {
    status: "er",
    source: "LAU Medical Center–Rizk Hospital emergency department: https://www.laumcrh.com/departments/medical-departments/internal-medicine/emergency-department",
  },
  "way-994902555": { status: "er", source: SYNDICATE(231) }, // Bellevue Medical Center
  "way-583705258": { status: "er", source: SYNDICATE(105) }, // Sacré-Cœur
  "way-311095794": { status: "er", source: SYNDICATE(227) }, // St Georges Hadath
  "node-9591749608": { status: "er", source: SYNDICATE(132) }, // Haroun
  "way-802992023": { status: "er", source: SYNDICATE(8) }, // Bhannes
  "way-993574780": { status: "er", source: SYNDICATE(111) }, // Beit Chabab
  "way-837158168": { status: "er", source: SYNDICATE(108) }, // Saint Georges Ajaltoun
  "node-3854937270": { status: "er", source: SYNDICATE(91) }, // CHU Notre Dame des Secours, Jbeil
  "node-3199589439": { status: "er", source: SYNDICATE(50) }, // Notre Dame Maritime, Jbeil
  "way-1037370069": { status: "er", source: SYNDICATE(58) }, // Saint Michel
  "way-842359835": { status: "er", source: SYNDICATE(49) }, // Ain Wazein
  "way-301703319": { status: "er", source: SYNDICATE(89) }, // Al Salam (La Paix), Tripoli
  "node-7824062502": { status: "er", source: SYNDICATE(80) }, // Al Hanan, Tripoli
  "node-1857670915": { status: "er", source: SYNDICATE(52) }, // Nini, Tripoli
  "way-995463969": { status: "er", source: SYNDICATE(178) }, // Haykel, Tripoli
  "way-843483047": { status: "er", source: SYNDICATE(176) }, // Al Koura
  "way-836104720": { status: "er", source: SYNDICATE(177) }, // El Youssef Hospital Center
  "way-1052150692": { status: "er", source: SYNDICATE(160) }, // Bekaa Hospital
  "way-1181973647": { status: "er", source: SYNDICATE(163) }, // Khoury General Hospital, Zahle
  "way-302980705": { status: "er", source: SYNDICATE(168) }, // Tal Chiha, Zahle
  "way-1047497756": { status: "er", source: SYNDICATE(61) }, // Rayak
  "node-7875413039": { status: "er", source: SYNDICATE(73) }, // Tatari
  "way-1116373787": { status: "er", source: SYNDICATE(157) }, // Dar El Hikmah, Baalbek
  "way-1015254075": { status: "er", source: SYNDICATE(107) }, // Alaeddine
  "way-834333291": { status: "er", source: SYNDICATE(110) }, // Labib Medical Center, Saida
  "way-1553951611": { status: "er", source: SYNDICATE(191) }, // Dalla'a, Saida
  "node-2706923700": { status: "er", source: SYNDICATE(200) }, // Secours Populaire, Nabatieh

  // ── Hospitals without an emergency department ──────────────────────────
  "way-844266947": {
    status: "no-er",
    note: "Psychiatric hospital. No general emergency department; choose another hospital.",
    source: SYNDICATE(137),
  },
  "way-5087545": {
    status: "no-er",
    note: "Long-term, psychiatric and elderly care. No emergency department listed; choose another hospital.",
    source: SYNDICATE(54),
  },
  "way-1043717503": {
    status: "no-er",
    note: "Long-term chronic care. No emergency department listed; choose another hospital.",
    source: SYNDICATE(142),
  },
  "way-1043711498": {
    status: "no-er",
    note: "Long-term care. No emergency department listed; choose another hospital.",
    source: SYNDICATE(144),
  },
  "node-4907285125": {
    status: "no-er",
    note: "Eye and ENT specialty hospital. No general emergency department listed.",
    source: SYNDICATE(74),
  },
  "node-9213700291": {
    status: "no-er",
    note: "Children's cancer centre. For emergencies use the main hospital emergency department.",
    source: "Wikipedia, Children's Cancer Center of Lebanon: https://en.wikipedia.org/wiki/Children%27s_Cancer_Center_of_Lebanon",
  },

  // ── Reported closed ────────────────────────────────────────────────────
  "way-1047470386": { status: "closed", note: WHO_CLOSED_NOTE, source: WHO_SITREP_25 }, // Bint Jbeil Governmental
  "way-1042395104": { status: "closed", note: WHO_CLOSED_NOTE, source: WHO_SITREP_25 }, // Mays El Jabal Governmental
  "way-837924565": { status: "closed", note: WHO_CLOSED_NOTE, source: WHO_SITREP_25 }, // Salah Ghandour
  "node-348352536": {
    status: "closed",
    note: "Marked closed on OpenStreetMap. Choose another hospital.",
    source: "OpenStreetMap name: \"Barbir (closed)\"",
  },

  // ── May not treat the public ───────────────────────────────────────────
  "way-26804248": {
    status: "restricted",
    source: "Lebanese Army, Military Healthcare: https://lebarmy.gov.lb/en/node/4181",
  },
  "way-261397620": {
    status: "restricted",
    note: "UN peacekeeping (UNIFIL) hospital. It may not treat the public; call first.",
    source: "OpenStreetMap entry: UNIFIL hospital",
  },

  // ── Not hospitals ──────────────────────────────────────────────────────
  // Removed from the hospital ranking. Those with `help` are listed under
  // "Other emergency help nearby" instead (Red Cross, Civil Defense, clinics).
  "node-311125957": { status: "not-hospital", help: "ambulance", source: OSM_ENTRY }, // Lebanese Red Cross station
  "way-478650547": { status: "not-hospital", help: "ambulance", source: OSM_ENTRY }, // Lebanese Red Cross station
  "way-617004379": { status: "not-hospital", help: "ambulance", source: OSM_ENTRY }, // Lebanese Red Cross station
  "node-3068442398": { status: "not-hospital", help: "ambulance", source: OSM_ENTRY }, // Red Cross station
  "node-3893208566": { status: "not-hospital", help: "ambulance", source: OSM_ENTRY }, // Croix Rouge Libanaise station
  "node-7930789032": { status: "not-hospital", help: "civil-defense", source: OSM_ENTRY }, // Civil Defense
  "node-8210281883": { status: "not-hospital", source: OSM_ENTRY }, // Pet market & vet hospital
  "node-6442822186": { status: "not-hospital", source: OSM_ENTRY }, // Khaldé laboratory
  "node-2214678948": { status: "not-hospital", source: OSM_ENTRY }, // Ras Beirut pharmacy
  "node-4547573490": { status: "not-hospital", source: OSM_ENTRY }, // Cosmetic surgery building
  "way-211453309": { status: "not-hospital", source: OSM_ENTRY }, // AUH Family Medicine (outpatient)
  "node-7248082285": { status: "not-hospital", source: OSM_ENTRY }, // AUBMC Halim & Aida Daniel (outpatient)
  "node-4422870691": { status: "not-hospital", help: "clinic", source: OSM_ENTRY }, // Wadi Khaled dispensary
  "node-4048571547": { status: "not-hospital", help: "clinic", source: OSM_ENTRY }, // Wadi Khaled health centre
  "way-1044458284": { status: "not-hospital", help: "clinic", source: OSM_ENTRY }, // Health centre, Akkar
  "node-1889842734": { status: "not-hospital", help: "clinic", source: OSM_ENTRY }, // Hariri dispensary
  "node-9294354428": { status: "not-hospital", help: "clinic", source: OSM_ENTRY }, // Sarba dispensary
  "node-9690248574": { status: "not-hospital", help: "clinic", source: OSM_ENTRY }, // Hariri health centre
  "way-585187493": { status: "not-hospital", source: "Duplicate map entry of Clemenceau Medical Center" },
  "way-483236077": { status: "not-hospital", source: "Duplicate map entry of Al Rasoul Al Azam Hospital" },
};
