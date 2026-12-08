import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRIVACY_DRAFT } from "@/lib/privacy/draft-notice";

const PUBLIC_FILES = [
  "src/app/customer/login/page.tsx",
  "src/app/customer/login/layout.tsx",
  "src/app/privacy/page.tsx",
  "src/app/privacy/layout.tsx",
  "src/app/privacy/privacy-notice.tsx",
  "src/lib/privacy/draft-notice.ts",
];

describe("draft CRM privacy notice", () => {
  it("has an English and a Bahasa Malaysia placeholder, both marked as draft", () => {
    expect(PRIVACY_DRAFT.en.badge).toMatch(/DRAFT/i);
    expect(PRIVACY_DRAFT.ms.badge).toMatch(/DRAF/i);
    expect(PRIVACY_DRAFT.en.title).toBe("Privacy notice");
    expect(PRIVACY_DRAFT.ms.title).toBe("Notis privasi");
    expect(PRIVACY_DRAFT.en.lede.toLowerCase()).toContain("pending counsel-approved text");
    expect(PRIVACY_DRAFT.ms.lede.toLowerCase()).toContain("menunggu teks");
    for (const lang of ["en", "ms"] as const) {
      expect(PRIVACY_DRAFT[lang].sections.map((section) => section.id)).toEqual(["account", "ip", "google"]);
    }
  });

  it("does not invent retention periods or statute clauses", () => {
    const blob = JSON.stringify(PRIVACY_DRAFT);
    expect(blob).not.toMatch(/\b\d+\s*(day|days|month|months|year|years|hari|bulan|tahun)\b/i);
    expect(blob).not.toMatch(/PDPA|GDPR|legal basis|asas undang/i);
  });

  it("keeps the internal broker name off the new public pages", () => {
    for (const file of PUBLIC_FILES) {
      const source = readFileSync(path.join(process.cwd(), file), "utf8");
      expect(source, file).not.toMatch(/axpm/i);
      expect(source, file).not.toMatch(/#ff6a32|#dc7122/i);
    }
  });
});
