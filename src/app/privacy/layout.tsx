import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Privacy notice — Kayden Chiew" },
  applicationName: "Kayden Chiew",
  description: "Draft CRM privacy notice placeholder. Counsel-approved text is still pending.",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    title: "Kayden Chiew",
  },
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
