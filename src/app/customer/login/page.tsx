"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { Loader2 } from "lucide-react";
import { LocaleProvider, useLocale } from "@/components/providers/locale-provider";
import { otherLoginPath, postLoginPath } from "@/lib/auth/login-space";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function LocaleToggle() {
  const { locale, setLocale, t } = useLocale();
  const options: { value: Locale; label: string }[] = [
    { value: "en", label: "EN" },
    { value: "zh", label: "中文" },
  ];
  return (
    <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.08em]">
      {options.map((opt, index) => (
        <span key={opt.value} className="flex items-center gap-2">
          {index > 0 ? (
            <span className="text-muted/40" aria-hidden>
              /
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setLocale(opt.value)}
            className={cn("uppercase", locale === opt.value ? "text-foreground" : "text-muted hover:text-foreground")}
            aria-pressed={locale === opt.value}
            aria-label={t("lang.switch")}
          >
            {opt.label}
          </button>
        </span>
      ))}
    </div>
  );
}

function CustomerLoginForm() {
  const { t } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me?space=customer")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) router.replace(postLoginPath("customer", next) as Route);
      })
      .finally(() => setLoading(false));
  }, [next, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/customer-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(res.status === 401 || res.status === 400 ? t("auth.invalidCredentials") : (data.error ?? t("auth.failed")));
        return;
      }
      router.replace(postLoginPath("customer", next) as Route);
    } catch {
      setError(t("auth.failed"));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="kc-public flex min-h-dvh items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <main className="kc-public grid min-h-dvh grid-rows-[auto_1fr] md:grid-cols-[minmax(300px,5fr)_minmax(420px,6fr)] md:grid-rows-1">
      <section className="flex flex-col justify-center border-b border-card-border px-6 py-8 sm:px-10 md:border-b-0 md:border-r md:px-12 md:py-16 lg:px-16">
        <div className="flex items-start justify-between gap-4 md:block">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">KD</p>
            <p className="mt-2 text-lg font-semibold tracking-tight text-foreground md:text-2xl">Kayden Chiew</p>
          </div>
          <div className="pt-1 md:hidden">
            <LocaleToggle />
          </div>
        </div>
        <div className="mt-6 h-0.5 w-10 bg-accent" aria-hidden />
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">{t("auth.customerLoginKicker")}</p>
        <p className="mt-2 max-w-[18rem] text-sm leading-6 text-foreground/90">{t("auth.customerSecureNote")}</p>
      </section>

      <section className="relative flex items-start px-6 pb-12 pt-8 sm:px-10 md:items-center md:px-14 md:py-10 lg:px-20">
        <div className="absolute right-6 top-6 hidden md:block lg:right-10 lg:top-8">
          <LocaleToggle />
        </div>
        <div className="w-full max-w-[400px] md:mx-auto">
          <h1 className="text-[26px] font-semibold tracking-tight text-foreground">{t("auth.customerLoginTitle")}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{t("auth.customerLoginDesc")}</p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="customer-email" className="mb-1.5 block text-xs font-medium text-muted">
                {t("auth.email")}
              </label>
              <input
                id="customer-email"
                type="email"
                className="input-premium w-full rounded-md px-3 py-2.5 text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            <div>
              <label htmlFor="customer-password" className="mb-1.5 block text-xs font-medium text-muted">
                {t("auth.password")}
              </label>
              <input
                id="customer-password"
                type="password"
                className="input-premium w-full rounded-md px-3 py-2.5 text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
                autoComplete="current-password"
              />
            </div>
            {error ? <p className="text-sm text-danger">{error}</p> : null}
            <button
              type="submit"
              disabled={submitting}
              className="btn-premium mt-2 flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("auth.loginBtn")}
            </button>
          </form>

          <p className="mt-8 border-t border-card-border pt-5 text-xs leading-5 text-muted">
            {t("auth.staffLoginNote")}{" "}
            <a href={otherLoginPath("customer", next)} className="font-medium text-accent hover:underline">
              {t("auth.staffLoginLink")}
            </a>
            <a href="/signup" className="mt-1 block font-medium text-accent hover:underline">
              {t("auth.signupLink")}
            </a>
            <a href="/privacy" className="mt-1 block font-medium text-accent hover:underline">
              {t("auth.privacyLink")}
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function CustomerLoginPage() {
  return (
    <LocaleProvider>
      <Suspense
        fallback={
          <div className="kc-public flex min-h-dvh items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
          </div>
        }
      >
        <CustomerLoginForm />
      </Suspense>
    </LocaleProvider>
  );
}
