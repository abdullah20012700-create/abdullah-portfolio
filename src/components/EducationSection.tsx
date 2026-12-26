"use client";

import { Calendar, CheckCircle2, GraduationCap, MapPin } from "lucide-react";
import { UI_COPY } from "@/lib/i18n";
import { EducationData } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

interface EducationSectionProps {
  education: EducationData;
}

export function EducationSection({ education }: EducationSectionProps) {
  const { locale } = useLanguage();
  const copy = UI_COPY[locale].education;

  return (
    <section id="education" className="scroll-mt-24 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-tealglass-500">
            {copy.eyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold text-charcoal-900 sm:text-4xl">
            {copy.title}
          </h2>
        </div>

        <article
          data-cloud-tip-en="B.Sc. in Management Information Systems — Alexandria University. Strong base in software engineering, SQL & security."
          data-cloud-tip-ar="بكالوريوس نظم ومعلومات إدارية — جامعة الإسكندرية. أساس قوي في هندسة البرمجيات وقواعد البيانات والأمان."
          className="glass-card rounded-3xl p-7 sm:p-10"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-tealglass-500 to-charcoal-900 text-mist-50 shadow-glass-btn">
                <GraduationCap className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-charcoal-900 sm:text-2xl">
                  {education.degree[locale]}
                </h3>
                <p className="mt-1 text-base font-semibold text-tealglass-600">
                  {education.institution[locale]}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-charcoal-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-tealglass-500" aria-hidden="true" />
                    {education.location[locale]}
                  </span>
                  <span className="glass-tile inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold text-espresso-900">
                    <Calendar className="h-3.5 w-3.5 text-tealglass-500" aria-hidden="true" />
                    {copy.gradLabel} {education.graduationYear}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-taupe-500/20 pt-6">
            <p className="mb-4 text-xs font-bold uppercase tracking-wider text-taupe-600">
              {copy.highlightsTitle}
            </p>
            <ul className="grid gap-3 md:grid-cols-3">
              {education.highlights[locale].map((item, index) => (
                <li
                  key={index}
                  className="glass-tile flex items-start gap-2.5 rounded-2xl p-4 text-sm leading-relaxed text-charcoal-800"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-tealglass-500"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </div>
    </section>
  );
}
