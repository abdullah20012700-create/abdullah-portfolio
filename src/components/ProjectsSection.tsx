"use client";

import { useState } from "react";
import { ExternalLink, FolderGit2, Github, Star } from "lucide-react";
import { UI_COPY } from "@/lib/i18n";
import { ProjectCategory, ProjectItem } from "@/lib/types";
import { toSafeHref } from "@/lib/validation";
import { useLanguage } from "./LanguageProvider";

interface ProjectsSectionProps {
  projects: ProjectItem[];
}

const FILTERS: Array<"all" | ProjectCategory> = [
  "all",
  "backend",
  "fullstack",
  "api",
  "devops",
];

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  const { locale } = useLanguage();
  const copy = UI_COPY[locale].projects;
  const [filter, setFilter] = useState<"all" | ProjectCategory>("all");

  const filtered =
    filter === "all"
      ? projects
      : projects.filter((project) => project.category === filter);

  return (
    <section id="projects" className="scroll-mt-24 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-tealglass-500">
              {copy.eyebrow}
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold text-charcoal-900 sm:text-4xl">
              {copy.title}
            </h2>
            <p className="mt-3 text-base text-charcoal-600">{copy.subtitle}</p>
          </div>

          <div
            role="tablist"
            aria-label={locale === "ar" ? "تصفية المشاريع" : "Filter projects"}
            className="glass-panel inline-flex flex-wrap gap-1.5 rounded-2xl p-1.5"
          >
            {FILTERS.map((item) => {
              const active = filter === item;
              const label = item === "all" ? copy.all : copy.categories[item];
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-tealglass-500 to-charcoal-900 text-mist-50 shadow-glass-btn"
                      : "text-charcoal-600 hover:bg-white/50 hover:text-tealglass-600"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center text-charcoal-600">
            {copy.empty}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filtered.map((project) => (
              <article
                key={project.id}
                data-cloud-tip-en={`${project.title.en} — built with ${project.techStack.join(", ")}.`}
                data-cloud-tip-ar={`${project.title.ar} — مبني بـ ${project.techStack.join("، ")}.`}
                className="glass-card flex h-full flex-col justify-between rounded-3xl p-6 sm:p-8"
              >
                <div>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="glass-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-tealglass-500">
                        <FolderGit2 className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="inline-block text-xs font-bold uppercase tracking-wider text-tealglass-500">
                          {copy.categories[project.category]}
                        </span>
                        <h3 className="text-lg font-bold text-charcoal-900 sm:text-xl">
                          {project.title[locale]}
                        </h3>
                      </div>
                    </div>

                    {project.featured ? (
                      <span className="glass-espresso inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-sand-100">
                        <Star className="h-3.5 w-3.5 fill-sand-300 text-sand-300" />
                        {copy.featured}
                      </span>
                    ) : null}
                  </div>

                  <p className="text-sm leading-relaxed text-charcoal-600 sm:text-[15px]">
                    {project.description[locale]}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {project.techStack.map((tech) => (
                      <span
                        key={tech}
                        className="glass-tile rounded-lg px-2.5 py-1 font-mono text-xs font-semibold text-espresso-900"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-taupe-500/20 pt-5">
                  {toSafeHref(project.liveUrl) ? (
                    <a
                      href={toSafeHref(project.liveUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-royal px-4 py-2 text-xs sm:text-sm"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>{copy.liveDemo}</span>
                    </a>
                  ) : null}
                  {toSafeHref(project.githubUrl) ? (
                    <a
                      href={toSafeHref(project.githubUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ice px-4 py-2 text-xs sm:text-sm"
                    >
                      <Github className="h-4 w-4" aria-hidden="true" />
                      <span>{copy.github}</span>
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
