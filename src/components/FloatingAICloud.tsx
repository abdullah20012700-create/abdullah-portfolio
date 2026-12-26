"use client";

import { useEffect, useState } from "react";
import { Minus, Sparkles } from "lucide-react";
import {
  AI_CLOUD_SECTION_MESSAGES,
  AI_CLOUD_SERVICES_TIPS,
  UI_COPY,
} from "@/lib/i18n";
import { PortfolioSectionId } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

interface FloatingAICloudProps {
  activeSection: PortfolioSectionId;
}

function CloudAvatar() {
  return (
    <div className="relative flex h-12 w-[62px] animate-float-slow items-center justify-center drop-shadow-[0_10px_18px_rgba(47,35,21,0.28)]">
      <svg
        viewBox="0 0 120 84"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <defs>
          <linearGradient id="aiCloudBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="55%" stopColor="#E8EAE9" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#CBC5AB" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="aiCloudRim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#46676C" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#2F2315" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Soft glow halo */}
        <ellipse cx="60" cy="74" rx="34" ry="6" fill="#2F2315" fillOpacity="0.22" />

        {/* Friendly puffy frosted glass cloud shape */}
        <path
          d="M32 66h58c12.15 0 22-9.2 22-20.5 0-9.95-7.6-18.25-17.65-20.1C91.5 14.3 80.7 6 67.8 6c-11.2 0-20.9 6.3-25.25 15.4C39.6 20.1 36.25 19.4 32.7 19.4 19.6 19.4 9 29.4 9 41.7 9 55.1 19.3 66 32 66Z"
          fill="url(#aiCloudBody)"
          stroke="url(#aiCloudRim)"
          strokeWidth="3"
        />

        {/* Little AI sparkle antenna */}
        <circle cx="66" cy="4" r="3.4" fill="#395559" />

        {/* Cute blinking eyes */}
        <g
          className="animate-cloud-blink origin-center"
          style={{ transformBox: "fill-box" }}
        >
          <ellipse cx="48" cy="41" rx="4.2" ry="5" fill="#242625" />
          <ellipse cx="72" cy="41" rx="4.2" ry="5" fill="#242625" />
          <circle cx="49.5" cy="39.2" r="1.4" fill="#FFFFFF" />
          <circle cx="73.5" cy="39.2" r="1.4" fill="#FFFFFF" />
        </g>

        {/* Warm sand/taupe cheeks */}
        <ellipse cx="38" cy="47.5" rx="4.5" ry="2.4" fill="#907B66" fillOpacity="0.38" />
        <ellipse cx="82" cy="47.5" rx="4.5" ry="2.4" fill="#907B66" fillOpacity="0.38" />

        {/* Warm smile */}
        <path
          d="M52 48.5c2.2 4.2 13.8 4.2 16 0"
          fill="none"
          stroke="#46676C"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * Fixed single-corner frosted-glass AI Cloud companion.
 * Opens on click, closes on Escape, cycles service tips, and dynamically explains
 * hovered/focused portfolio cards that declare `data-cloud-tip-en` / `data-cloud-tip-ar`.
 */
export function FloatingAICloud({ activeSection }: FloatingAICloudProps) {
  const { locale } = useLanguage();
  const copy = UI_COPY[locale].cloud;

  const [open, setOpen] = useState(false);
  const [serviceTip, setServiceTip] = useState<{
    section: PortfolioSectionId;
    index: number;
  } | null>(null);
  const [hoveredTip, setHoveredTip] = useState<{
    section: PortfolioSectionId;
    en: string;
    ar: string;
  } | null>(null);

  const serviceTips = AI_CLOUD_SERVICES_TIPS[locale];
  const activeServiceIndex =
    serviceTip?.section === activeSection ? serviceTip.index : null;
  const activeHoveredTip =
    open && hoveredTip?.section === activeSection ? hoveredTip : null;

  const baseOrServiceMessage =
    activeServiceIndex !== null
      ? (serviceTips[activeServiceIndex % serviceTips.length] ??
        AI_CLOUD_SECTION_MESSAGES[locale][activeSection])
      : AI_CLOUD_SECTION_MESSAGES[locale][activeSection];

  const activeMessage = activeHoveredTip
    ? activeHoveredTip[locale]
    : baseOrServiceMessage;

  // Wire card hover/focus explanations & Escape dismissal when the companion is open
  useEffect(() => {
    if (!open) {
      return;
    }

    const extractTip = (target: EventTarget | null): { en: string; ar: string } | null => {
      if (!(target instanceof Element)) return null;
      const tipHost = target.closest<HTMLElement>("[data-cloud-tip-en]");
      if (!tipHost) return null;
      const en = tipHost.dataset.cloudTipEn?.trim();
      const ar = tipHost.dataset.cloudTipAr?.trim();
      if (!en && !ar) return null;
      return { en: en || ar || "", ar: ar || en || "" };
    };

    const handlePointerOrFocus = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-testid='ai-cloud-widget']")) {
        return;
      }
      const next = extractTip(target);
      if (next) {
        setHoveredTip({ section: activeSection, ...next });
      } else if (event.type === "mouseover") {
        setHoveredTip(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setHoveredTip(null);
      }
    };

    document.addEventListener("mouseover", handlePointerOrFocus, { passive: true });
    document.addEventListener("focusin", handlePointerOrFocus);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mouseover", handlePointerOrFocus);
      document.removeEventListener("focusin", handlePointerOrFocus);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, activeSection]);

  return (
    <aside
      aria-label={copy.label}
      data-testid="ai-cloud-widget"
      data-section={activeSection}
      className="fixed bottom-4 end-4 z-40 flex flex-col items-end gap-2.5 sm:bottom-6 sm:end-6"
    >
      {open ? (
        <div
          key={`${locale}-${activeSection}-${activeServiceIndex ?? "base"}-${activeHoveredTip ? "tip" : "idle"}`}
          data-testid="ai-cloud-message"
          role="dialog"
          aria-label={copy.label}
          className="animate-fade-slide glass-panel w-[272px] rounded-2xl p-4 shadow-cloud sm:w-[292px]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-tealglass-700">
              <Sparkles className="h-3.5 w-3.5 text-tealglass-500" aria-hidden="true" />
              {copy.label}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setHoveredTip(null);
              }}
              aria-label={copy.collapse}
              className="rounded-lg p-1 text-taupe-600 transition hover:bg-sand-300/40 hover:text-charcoal-900"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs font-medium leading-relaxed text-charcoal-900 sm:text-[13px]">
            {activeMessage}
          </p>

          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setHoveredTip(null);
                setServiceTip((prev) => ({
                  section: activeSection,
                  index:
                    prev && prev.section === activeSection
                      ? (prev.index + 1) % serviceTips.length
                      : 0,
                }));
              }}
              className="glass-tile rounded-lg px-3 py-1.5 text-[11px] font-semibold text-charcoal-900 transition hover:bg-white/75"
            >
              {locale === "ar" ? "اعرف خدماتنا" : "Our Services"}
            </button>
            <a
              href="#contact"
              onClick={() => {
                setOpen(false);
                setHoveredTip(null);
              }}
              className="rounded-lg bg-gradient-to-r from-tealglass-500 to-charcoal-900 px-3 py-1.5 text-[11px] font-semibold text-mist-50 shadow-glass-btn transition hover:brightness-110"
            >
              {copy.workBtn}
            </a>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          setHoveredTip(null);
        }}
        aria-expanded={open}
        aria-label={open ? copy.collapse : copy.expand}
        title={open ? copy.collapse : copy.label}
        className="glass-panel flex h-14 w-14 items-center justify-center rounded-full border-tealglass-500/40 shadow-cloud ring-1 ring-tealglass-500/20 transition hover:scale-105 hover:border-tealglass-500/60 active:scale-95 sm:h-16 sm:w-16"
      >
        <div className="scale-[0.78] sm:scale-[0.86]">
          <CloudAvatar />
        </div>
      </button>
    </aside>
  );
}
