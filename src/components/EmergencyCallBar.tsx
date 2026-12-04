import { useMemo } from "react";
import { Phone } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { detectEmergencyContact } from "@/services/emergencyNumbers";

type Lang = "en" | "ar" | "fr";

// Translated here, not in the shared runtime table: country words such as
// "France" would otherwise be swapped inside hospital names like
// "Hotel Dieu de France" elsewhere in the app.
const TEXT: Record<string, Record<Exclude<Lang, "en">, string>> = {
  "Life-threatening emergency?": { ar: "حالة طارئة تهدد الحياة؟", fr: "Urgence vitale ?" },
  "Emergency call": { ar: "اتصال طوارئ", fr: "Appel d’urgence" },
  Call: { ar: "اتصل", fr: "Appeler" },
  "Check your local emergency number": {
    ar: "تحقق من رقم الطوارئ المحلي",
    fr: "Vérifiez le numéro d’urgence local",
  },
  "Lebanese Red Cross ambulance": {
    ar: "إسعاف الصليب الأحمر اللبناني",
    fr: "Ambulance de la Croix-Rouge libanaise",
  },
  "SAMU medical emergency": { ar: "الطوارئ الطبية (SAMU)", fr: "SAMU (urgence médicale)" },
  "Emergency services": { ar: "خدمات الطوارئ", fr: "Services d’urgence" },
  Ambulance: { ar: "الإسعاف", fr: "Ambulance" },
  Lebanon: { ar: "لبنان", fr: "Liban" },
  France: { ar: "فرنسا", fr: "France" },
  "United Kingdom": { ar: "المملكة المتحدة", fr: "Royaume-Uni" },
  "United States": { ar: "الولايات المتحدة", fr: "États-Unis" },
  Canada: { ar: "كندا", fr: "Canada" },
  Australia: { ar: "أستراليا", fr: "Australie" },
  "United Arab Emirates": { ar: "الإمارات العربية المتحدة", fr: "Émirats arabes unis" },
  "Saudi Arabia": { ar: "المملكة العربية السعودية", fr: "Arabie saoudite" },
  Egypt: { ar: "مصر", fr: "Égypte" },
  Jordan: { ar: "الأردن", fr: "Jordanie" },
  Qatar: { ar: "قطر", fr: "Qatar" },
  Kuwait: { ar: "الكويت", fr: "Koweït" },
  Türkiye: { ar: "تركيا", fr: "Turquie" },
  Europe: { ar: "أوروبا", fr: "Europe" },
};

function tr(text: string, language: Lang): string {
  return language === "en" ? text : TEXT[text]?.[language] ?? text;
}

/**
 * Always-visible "call emergency services" bar. The number is detected from the
 * device time zone, so it works offline and before location is shared.
 */
const EmergencyCallBar = () => {
  const contact = useMemo(() => detectEmergencyContact(), []);
  const { language } = useLanguage();

  return (
    <section
      aria-label={tr("Emergency call", language)}
      data-no-runtime-translate="true"
      className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <p className="font-semibold text-foreground">
          {tr("Life-threatening emergency?", language)}
        </p>
        <p className="text-sm text-muted-foreground">
          {tr(contact.service, language)}
          {" · "}
          {contact.known
            ? tr(contact.countryName, language)
            : tr("Check your local emergency number", language)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <a
          href={`tel:${contact.number}`}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-lg font-bold text-primary-foreground shadow-emergency transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:flex-none"
        >
          <Phone className="h-5 w-5" aria-hidden="true" />
          <span>{tr("Call", language)}</span>
          <span dir="ltr">{contact.number}</span>
        </a>
        {contact.alternate ? (
          <a
            href={`tel:${contact.alternate.number}`}
            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-primary/30 px-4 font-semibold text-primary transition-colors hover:bg-primary/10"
            title={tr(contact.alternate.service, language)}
            aria-label={`${tr("Call", language)} ${contact.alternate.number}`}
          >
            <span dir="ltr">{contact.alternate.number}</span>
          </a>
        ) : null}
      </div>
    </section>
  );
};

export default EmergencyCallBar;
