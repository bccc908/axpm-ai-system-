import { Suspense } from "react";
import { PrivacyNotice } from "./privacy-notice";

export default function PrivacyPage() {
  return (
    <Suspense
      fallback={<main className="kc-public min-h-dvh" aria-hidden />}
    >
      <PrivacyNotice />
    </Suspense>
  );
}
