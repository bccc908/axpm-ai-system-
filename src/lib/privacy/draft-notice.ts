export type PrivacyLang = "en" | "ms";

export interface PrivacySection {
  id: string;
  title: string;
  body: string;
}

export interface PrivacyCopy {
  langLabel: string;
  otherLang: string;
  badge: string;
  kicker: string;
  title: string;
  lede: string;
  distinct: string;
  sectionsTitle: string;
  sections: readonly PrivacySection[];
  back: string;
  staff: string;
}

/**
 * Placeholder shell only. Counsel has not supplied a CRM privacy notice.
 * Do not add retention periods, legal bases, registration numbers, or clause text here.
 */
export const PRIVACY_DRAFT: Record<PrivacyLang, PrivacyCopy> = {
  en: {
    langLabel: "English",
    otherLang: "Bahasa Malaysia",
    badge: "DRAFT — not for go-live",
    kicker: "Kayden Chiew",
    title: "Privacy notice",
    lede:
      "The CRM privacy notice is pending counsel-approved text. This page is a placeholder shell for review. It is not a privacy policy and it is not approved for production.",
    distinct: "This placeholder is for the CRM app on this site. A privacy page on another site is not this notice.",
    sectionsTitle: "Sections waiting for counsel",
    sections: [
      {
        id: "account",
        title: "Account and email",
        body: "Placeholder. Counsel-approved text has not been supplied.",
      },
      {
        id: "ip",
        title: "IP address and country (language suggestion)",
        body: "Placeholder. Counsel-approved text has not been supplied.",
      },
      {
        id: "google",
        title: "Google Sign-In",
        body: "Not part of this draft sign-in. No notice text.",
      },
    ],
    back: "Customer sign in",
    staff: "Staff sign in",
  },
  ms: {
    langLabel: "Bahasa Malaysia",
    otherLang: "English",
    badge: "DRAF — bukan untuk dilancarkan",
    kicker: "Kayden Chiew",
    title: "Notis privasi",
    lede:
      "Notis privasi CRM masih menunggu teks yang diluluskan oleh peguam. Halaman ini ialah rangka sementara untuk semakan. Ia bukan polisi privasi dan tidak diluluskan untuk pengeluaran.",
    distinct: "Rangka ini untuk aplikasi CRM di tapak ini. Halaman privasi di tapak lain bukan notis ini.",
    sectionsTitle: "Bahagian yang menunggu peguam",
    sections: [
      {
        id: "account",
        title: "Akaun dan e-mel",
        body: "Sementara. Teks yang diluluskan oleh peguam belum dibekalkan.",
      },
      {
        id: "ip",
        title: "Alamat IP dan negara (cadangan bahasa)",
        body: "Sementara. Teks yang diluluskan oleh peguam belum dibekalkan.",
      },
      {
        id: "google",
        title: "Google Sign-In",
        body: "Tiada dalam log masuk draf ini. Tiada teks notis.",
      },
    ],
    back: "Log masuk pelanggan",
    staff: "Log masuk kakitangan",
  },
};

export function privacyLangFromQuery(value: string | null | undefined): PrivacyLang {
  if (value === "ms" || value === "bm") return "ms";
  return "en";
}
