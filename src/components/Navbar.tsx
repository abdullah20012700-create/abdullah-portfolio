"use client";

import { useState } from "react";
import { Globe, Menu, X } from "lucide-react";
import { UI_COPY } from "@/lib/i18n";
import { PortfolioSectionId } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { useLanguage } from "./LanguageProvider";

interface NavbarProps {
  brandName: string;
  activeSection: PortfolioSectionId;
}

const SECTION_IDS: PortfolioSectionId[] = [
  "hero",
  "education",
  "skills",
  "projects",
  "contact",
];

export function Navbar({ brandName, activeSection }: NavbarProps) {
  const { locale, setLocale } = useLanguage();
  const copy = UI_COPY[locale].nav;
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <nav
        aria-label="Primary"
        className="glass-panel mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-4 py-3 sm:px-6"
      >
        <a
          href="#hero"
          className="flex items-center gap-2.5 text-charcoal-900 transition hover:text-tealglass-600"
        >
          <BrandLogo />
          <span className="text-sm font-bold tracking-tight sm:text-base">
            {brandName}
          </span>
        </a>

        <div className="hidden items-center gap-1 md:flex">
          {SECTION_IDS.map((id) => {
            const isActive = activeSection === id;
            return (
              <a
                key={id}
                href={`#${id}`}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-tealglass-500/15 text-charcoal-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-tealglass-500/20"
                    : "text-charcoal-600 hover:bg-white/45 hover:text-tealglass-600"
                }`}
              >
                {copy[id]}
              </a>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={locale === "ar" ? "تغيير اللغة" : "Language switcher"}
            className="glass-tile inline-flex items-center gap-0.5 rounded-xl p-1"
          >
            <Globe className="mx-1.5 hidden h-3.5 w-3.5 text-tealglass-600 sm:inline" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setLocale("ar")}
              aria-label="Switch to Arabic"
              aria-pressed={locale === "ar"}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition sm:text-[13px] ${
                locale === "ar"
                  ? "bg-gradient-to-r from-tealglass-500 to-charcoal-900 text-mist-50 shadow-sm"
                  : "text-charcoal-700 hover:bg-white/60 hover:text-tealglass-700"
              }`}
            >
              عربي
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-label="Switch to English"
              aria-pressed={locale === "en"}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition sm:text-[13px] ${
                locale === "en"
                  ? "bg-gradient-to-r from-tealglass-500 to-charcoal-900 text-mist-50 shadow-sm"
                  : "text-charcoal-700 hover:bg-white/60 hover:text-tealglass-700"
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={copy.menu}
            aria-expanded={menuOpen}
            className="glass-tile inline-flex h-9 w-9 items-center justify-center rounded-xl text-charcoal-900 md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div className="glass-panel animate-fade-slide mx-auto mt-2 max-w-6xl rounded-2xl p-3 md:hidden">
          <div className="flex flex-col gap-1">
            {SECTION_IDS.map((id) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={() => setMenuOpen(false)}
                className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  activeSection === id
                    ? "bg-tealglass-500/15 text-charcoal-900"
                    : "text-charcoal-700 hover:bg-white/45"
                }`}
              >
                {copy[id]}
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </header>
  );
}
