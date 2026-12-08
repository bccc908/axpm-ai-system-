import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Customer sign in — Kayden Chiew" },
  applicationName: "Kayden Chiew",
  description: "Customer sign in for Kayden Chiew.",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    title: "Kayden Chiew",
  },
};

export default function CustomerLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
