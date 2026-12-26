"use client";

import { Fragment } from "react";
import {
  ArrowDownRight,
  Download,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
  Terminal,
} from "lucide-react";
import { UI_COPY } from "@/lib/i18n";
import { ProfileData, SocialLinks } from "@/lib/types";
import { toSafeHref, toSafeMailtoHref } from "@/lib/validation";
import { useLanguage } from "./LanguageProvider";

interface HeroSectionProps {
  profile: ProfileData;
  social: SocialLinks;
}

export function HeroSection({ profile, social }: HeroSectionProps) {
  const { locale } = useLanguage();
  const copy = UI_COPY[locale].hero;
  const safeCv = toSafeHref(profile.cvUrl, true);
  const cvHref = safeCv.startsWith("/api/cv") ? `/api/cv?lang=${locale}` : safeCv;
  const githubHref = toSafeHref(social.github);
  const linkedinHref = toSafeHref(social.linkedin);
  const mailtoHref = toSafeMailtoHref(social.email);

  const renderNonBreakingTitle = (title: string) =>
    title.split("Full-Stack").map((part, idx) => (
      <Fragment key={idx}>
        {idx > 0 ? <span className="whitespace-nowrap">Full-Stack</span> : null}
        {part}
      </Fragment>
    ));

  return (
    <section
      id="hero"
      className="scroll-mt-24 px-4 pb-10 pt-6 sm:px-6 sm:pb-14 sm:pt-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="glass-panel relative overflow-hidden rounded-[2rem] p-6 sm:p-9 lg:p-11">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -end-20 -top-24 h-72 w-72 rounded-full bg-tealglass-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -start-20 h-72 w-72 rounded-full bg-sand-300/45 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 end-1/3 h-40 w-40 rounded-full bg-taupe-500/20 blur-3xl"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="glass-tile mb-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-espresso-900">
                <Sparkles className="h-3.5 w-3.5 text-tealglass-500" aria-hidden="true" />
                <span>{profile.availability[locale] || copy.badge}</span>
              </div>

              <p className="mb-2 text-sm font-bold uppercase tracking-wider text-tealglass-700">
                {profile.name[locale]}
              </p>

              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-charcoal-900 sm:text-4xl lg:text-5xl">
                {renderNonBreakingTitle(profile.roleTitle[locale])}
              </h1>

              <p className="glass-espresso mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl px-4 py-2 font-mono text-xs font-semibold text-sand-100 sm:text-sm">
                <Terminal className="h-4 w-4 shrink-0 text-sand-300" aria-hidden="true" />
                <span>{renderNonBreakingTitle(profile.tagline[locale])}</span>
              </p>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-charcoal-600 sm:text-base">
                {profile.bio[locale]}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {cvHref ? (
                  <a href={cvHref} className="btn-royal">
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>{copy.downloadCv}</span>
                  </a>
                ) : null}
                <a href="#projects" className="btn-ice">
                  <span>{copy.viewProjects}</span>
                  <ArrowDownRight className="h-4 w-4 rtl:rotate-90" aria-hidden="true" />
                </a>
                <a href="#contact" className="btn-ice">
                  <Mail className="h-4 w-4 text-tealglass-500" aria-hidden="true" />
                  <span>{copy.contactMe}</span>
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {githubHref ? (
                  <a
                    href={githubHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="glass-tile inline-flex h-10 w-10 items-center justify-center rounded-xl text-charcoal-800 transition hover:border-tealglass-500/45 hover:bg-white/70 hover:text-tealglass-600"
                  >
                    <Github className="h-5 w-5" />
                  </a>
                ) : null}
                {linkedinHref ? (
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="glass-tile inline-flex h-10 w-10 items-center justify-center rounded-xl text-charcoal-800 transition hover:border-tealglass-500/45 hover:bg-white/70 hover:text-tealglass-600"
                  >
                    <Linkedin className="h-5 w-5" />
                  </a>
                ) : null}
                {mailtoHref ? (
                  <a
                    href={mailtoHref}
                    aria-label="Email"
                    className="glass-tile inline-flex h-10 w-10 items-center justify-center rounded-xl text-charcoal-800 transition hover:border-tealglass-500/45 hover:bg-white/70 hover:text-tealglass-600"
                  >
                    <Mail className="h-5 w-5" />
                  </a>
                ) : null}
                <span className="ms-2 inline-flex items-center gap-1.5 text-sm font-medium text-taupe-600">
                  <MapPin className="h-4 w-4 text-tealglass-500" aria-hidden="true" />
                  {profile.location[locale]}
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-taupe-600">
                  {copy.stackLabel}
                </p>
                <p className="mt-2 font-mono text-lg font-bold text-espresso-900">
                  {copy.stackValue}
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-taupe-600">
                  {copy.yearsLabel}
                </p>
                <p className="mt-2 text-3xl font-extrabold text-tealglass-500">
                  {profile.yearsExperience}
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5 sm:col-span-2 lg:col-span-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-taupe-600">
                  {copy.locationLabel}
                </p>
                <p className="mt-2 flex items-center gap-2 text-base font-bold text-charcoal-900">
                  <MapPin className="h-4 w-4 text-tealglass-500" aria-hidden="true" />
                  <span>{profile.location[locale]}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
