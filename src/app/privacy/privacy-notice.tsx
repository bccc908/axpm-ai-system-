"use client";

import { useSearchParams } from "next/navigation";
import { PRIVACY_DRAFT, privacyLangFromQuery } from "@/lib/privacy/draft-notice";
import { cn } from "@/lib/utils";

export function PrivacyNotice() {
  const searchParams = useSearchParams();
  const lang = privacyLangFromQuery(searchParams.get("lang"));
  const copy = PRIVACY_DRAFT[lang];

  return (
    <main className="kc-public min-h-dvh">
      <div className="mx-auto flex w-full max-w-3xl flex-col px-6 py-10 sm:px-10 sm:py-14">
        <header className="flex items-start justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">KD</p>
            <p className="mt-2 text-sm font-semibold tracking-tight text-foreground">{copy.kicker}</p>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.08em]" role="group" aria-label={copy.title}>
            {(["en", "ms"] as const).map((code, index) => (
              <span key={code} className="flex items-center gap-2">
                {index > 0 ? (
                  <span className="text-muted/40" aria-hidden>
                    /
                  </span>
                ) : null}
                <a
                  href={code === "en" ? "/privacy" : "/privacy?lang=ms"}
                  data-privacy-lang={code}
                  className={cn(lang === code ? "text-foreground" : "text-muted hover:text-foreground")}
                  aria-current={lang === code ? "true" : undefined}
                >
                  {PRIVACY_DRAFT[code].langLabel}
                </a>
              </span>
            ))}
          </div>
        </header>

        <div className="mt-8 h-0.5 w-10 bg-accent" aria-hidden />

        <p className="mt-6 inline-flex w-fit border border-dashed border-[#e8bc63]/70 bg-[#e8bc63]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e8bc63]">
          {copy.badge}
        </p>

        <h1 className="mt-4 text-[32px] font-semibold tracking-tight text-foreground">{copy.title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-foreground/90">{copy.lede}</p>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">{copy.distinct}</p>

        <h2 className="mt-10 text-xs font-semibold uppercase tracking-[0.16em] text-accent">{copy.sectionsTitle}</h2>
        <div className="mt-4 divide-y divide-card-border border-y border-card-border">
          {copy.sections.map((section) => (
            <section key={section.id} className="py-4" aria-labelledby={`privacy-${section.id}`}>
              <h3 id={`privacy-${section.id}`} className="text-sm font-semibold text-foreground">
                {section.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-muted">{section.body}</p>
            </section>
          ))}
        </div>

        <p className="mt-10 text-xs leading-5 text-muted">
          <a href="/customer/login" className="font-medium text-accent hover:underline">
            {copy.back}
          </a>
          <span aria-hidden> · </span>
          <a href="/login" className="font-medium text-accent hover:underline">
            {copy.staff}
          </a>
        </p>
      </div>
    </main>
  );
}
