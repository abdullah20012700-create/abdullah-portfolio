"use client";

import { UI_COPY } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";

interface FooterProps {
  name: string;
}

/**
 * Intentionally contains ZERO links to any edit, login, or admin route.
 */
export function Footer({ name }: FooterProps) {
  const { locale } = useLanguage();
  const copy = UI_COPY[locale].footer;
  const year = new Date().getFullYear();

  return (
    <footer className="px-4 pb-16 pt-4 sm:px-6">
      <div className="glass-panel mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 rounded-2xl px-6 py-5 text-center text-xs text-charcoal-600 sm:flex-row sm:text-start sm:text-sm">
        <p className="font-medium text-charcoal-900">
          {`© ${year} ${name}. ${copy.rights}`}
        </p>
        <p className="text-taupe-600">{copy.builtWith}</p>
      </div>
    </footer>
  );
}
