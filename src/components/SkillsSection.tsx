"use client";

import { Database, Layout, Server, ShieldCheck } from "lucide-react";
import { UI_COPY } from "@/lib/i18n";
import { SkillCategory, SkillItem } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

interface SkillsSectionProps {
  skills: SkillItem[];
}

const CATEGORY_ORDER: SkillCategory[] = ["backend", "frontend", "database", "devops"];

const CATEGORY_ICONS: Record<SkillCategory, typeof Server> = {
  backend: Server,
  frontend: Layout,
  database: Database,
  devops: ShieldCheck,
};

const CATEGORY_TIPS: Record<SkillCategory, { en: string; ar: string }> = {
  backend: {
    en: "Backend & APIs: We build fast, clean REST/GraphQL APIs using Node.js, TypeScript & Express/Fastify.",
    ar: "الباك إند والـ APIs: بنبني واجهات برمجية سريعة ومنظمة بـ Node.js و TypeScript و Express/Fastify.",
  },
  frontend: {
    en: "Frontend & UI: Modern, responsive React & Next.js interfaces with smooth RTL/LTR support.",
    ar: "الواجهات الأمامية: تصميمات عصرية ومتجاوبة بـ React و Next.js بدعم كامل للعربي والإنجليزي.",
  },
  database: {
    en: "Databases & Cache: Scalable PostgreSQL/Supabase, MongoDB modeling & Redis caching for speed.",
    ar: "قواعد البيانات والكاش: تنظيم وتخزين البيانات بأمان في PostgreSQL و Supabase و MongoDB مع تسريع الأداء بـ Redis.",
  },
  devops: {
    en: "Security & DevOps: JWT, HttpOnly cookies, OWASP hardening, Docker & automated CI/CD pipelines.",
    ar: "الأمان و DevOps: حماية بـ JWT و HttpOnly Cookies ومعايير OWASP و Docker و CI/CD آلي.",
  },
};

export function SkillsSection({ skills }: SkillsSectionProps) {
  const { locale } = useLanguage();
  const copy = UI_COPY[locale].skills;

  const getLevelLabel = (level: number) => {
    if (level >= 88) return copy.levels.advanced;
    if (level >= 78) return copy.levels.proficient;
    return copy.levels.intermediate;
  };

  return (
    <section id="skills" className="scroll-mt-24 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-tealglass-500">
            {copy.eyebrow}
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold text-charcoal-900 sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3 text-base text-charcoal-600">{copy.subtitle}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {CATEGORY_ORDER.map((category) => {
            const items = skills.filter((skill) => skill.category === category);
            if (items.length === 0) return null;
            const Icon = CATEGORY_ICONS[category];

            return (
              <div
                key={category}
                data-cloud-tip-en={CATEGORY_TIPS[category].en}
                data-cloud-tip-ar={CATEGORY_TIPS[category].ar}
                className="glass-card rounded-3xl p-6 sm:p-7"
              >
                <div className="mb-5 flex items-center gap-3">
                  <span className="glass-tile flex h-11 w-11 items-center justify-center rounded-xl text-tealglass-500">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold text-charcoal-900">
                    {copy.categories[category]}
                  </h3>
                </div>

                <div className="space-y-4">
                  {items.map((skill) => (
                    <div key={skill.id}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="font-semibold text-charcoal-800">{skill.name}</span>
                        <span className="rounded-md border border-tealglass-500/20 bg-tealglass-500/10 px-2 py-0.5 text-[11px] font-bold text-tealglass-700">
                          {getLevelLabel(skill.level)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-charcoal-900/10 shadow-[inset_0_1px_2px_rgba(47,35,21,0.12)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-tealglass-500 via-tealglass-600 to-charcoal-900 transition-all duration-700"
                          style={{ width: `${skill.level}%` }}
                          role="progressbar"
                          aria-label={skill.name}
                          aria-valuenow={skill.level}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
