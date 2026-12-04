// Emergency phone numbers, detected from the device's time zone (no network
// request, no location sent anywhere). Only numbers that have been checked are
// listed; everywhere else falls back to 112 with a "check your local number" note.
//
// ⚠️ Safety-critical data: re-verify these numbers before each release.

export interface EmergencyContact {
  /** ISO country code, or null when the country could not be detected. */
  countryCode: string | null;
  countryName: string;
  /** The number to call for a medical emergency. */
  number: string;
  /** Who answers that number. */
  service: string;
  /** Another number that also works (for example the general 112). */
  alternate?: { number: string; service: string };
  /** False when we are guessing (unknown country). */
  known: boolean;
}

type CountryEntry = Omit<EmergencyContact, "countryCode" | "known">;

const COUNTRIES: Record<string, CountryEntry> = {
  LB: {
    countryName: "Lebanon",
    number: "140",
    service: "Lebanese Red Cross ambulance",
    alternate: { number: "112", service: "Emergency services" },
  },
  FR: {
    countryName: "France",
    number: "15",
    service: "SAMU medical emergency",
    alternate: { number: "112", service: "Emergency services" },
  },
  GB: {
    countryName: "United Kingdom",
    number: "999",
    service: "Emergency services",
    alternate: { number: "112", service: "Emergency services" },
  },
  US: { countryName: "United States", number: "911", service: "Emergency services" },
  CA: { countryName: "Canada", number: "911", service: "Emergency services" },
  AU: { countryName: "Australia", number: "000", service: "Emergency services" },
  AE: {
    countryName: "United Arab Emirates",
    number: "998",
    service: "Ambulance",
    alternate: { number: "999", service: "Emergency services" },
  },
  SA: {
    countryName: "Saudi Arabia",
    number: "997",
    service: "Ambulance",
    alternate: { number: "911", service: "Emergency services" },
  },
  EG: { countryName: "Egypt", number: "123", service: "Ambulance" },
  JO: { countryName: "Jordan", number: "911", service: "Emergency services" },
  QA: { countryName: "Qatar", number: "999", service: "Emergency services" },
  KW: { countryName: "Kuwait", number: "112", service: "Emergency services" },
  TR: { countryName: "Türkiye", number: "112", service: "Emergency services" },
};

/** EU and other European countries where 112 reaches emergency services. */
const EUROPE_112: CountryEntry = {
  countryName: "Europe",
  number: "112",
  service: "Emergency services",
};

const TIME_ZONE_COUNTRY: Record<string, string> = {
  "Asia/Beirut": "LB",
  "Europe/Paris": "FR",
  "Europe/London": "GB",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU",
  "Australia/Perth": "AU",
  "Australia/Adelaide": "AU",
  "Australia/Hobart": "AU",
  "Australia/Darwin": "AU",
  "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA",
  "Africa/Cairo": "EG",
  "Asia/Amman": "JO",
  "Asia/Qatar": "QA",
  "Asia/Kuwait": "KW",
  "Europe/Istanbul": "TR",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Anchorage": "US",
  "America/Detroit": "US",
  "Pacific/Honolulu": "US",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Edmonton": "CA",
  "America/Winnipeg": "CA",
  "America/Halifax": "CA",
  "America/St_Johns": "CA",
  "America/Regina": "CA",
};

const FALLBACK: EmergencyContact = {
  countryCode: null,
  countryName: "your area",
  number: "112",
  service: "Emergency services",
  known: false,
};

function fromCountry(code: string): EmergencyContact | null {
  const entry = COUNTRIES[code];
  return entry ? { ...entry, countryCode: code, known: true } : null;
}

export function emergencyContactFor(
  timeZone: string | undefined,
  languageTags: readonly string[] = [],
): EmergencyContact {
  if (timeZone) {
    const code = TIME_ZONE_COUNTRY[timeZone];
    const byZone = code ? fromCountry(code) : null;
    if (byZone) return byZone;
    if (timeZone.startsWith("Europe/")) {
      return { ...EUROPE_112, countryCode: null, known: true };
    }
  }

  // Fall back to the region in the browser language, e.g. "ar-LB" or "en-US".
  for (const tag of languageTags) {
    const region = tag.split("-")[1]?.toUpperCase();
    const byLanguage = region ? fromCountry(region) : null;
    if (byLanguage) return byLanguage;
  }

  return FALLBACK;
}

export function detectEmergencyContact(): EmergencyContact {
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timeZone = undefined;
  }
  const languages =
    typeof navigator === "undefined"
      ? []
      : navigator.languages?.length
        ? navigator.languages
        : [navigator.language];
  return emergencyContactFor(timeZone, languages);
}
