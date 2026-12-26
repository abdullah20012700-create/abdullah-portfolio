"use client";

import { useEffect, useState } from "react";
import { PortfolioData, PortfolioSectionId } from "@/lib/types";
import { ContactSection } from "./ContactSection";
import { EducationSection } from "./EducationSection";
import { FloatingAICloud } from "./FloatingAICloud";
import { Footer } from "./Footer";
import { HeroSection } from "./HeroSection";
import { useLanguage } from "./LanguageProvider";
import { Navbar } from "./Navbar";
import { ProjectsSection } from "./ProjectsSection";
import { SkillsSection } from "./SkillsSection";

interface PortfolioClientProps {
  data: PortfolioData;
}

const SECTION_IDS: PortfolioSectionId[] = [
  "hero",
  "education",
  "skills",
  "projects",
  "contact",
];

export function PortfolioClient({ data }: PortfolioClientProps) {
  const { locale } = useLanguage();
  const [activeSection, setActiveSection] = useState<PortfolioSectionId>("hero");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (elements.length === 0) return;

    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.intersectionRatio);
        }

        let bestId: PortfolioSectionId | null = null;
        let bestRatio = 0;

        for (const id of SECTION_IDS) {
          const ratio = ratios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }

        if (bestId) {
          setActiveSection(bestId);
        }
      },
      {
        rootMargin: "-18% 0px -32% 0px",
        threshold: [0.1, 0.25, 0.5, 0.75],
      }
    );

    elements.forEach((el) => observer.observe(el));

    // Ensure scrolling to the very bottom immediately highlights Contact
    const onScrollBottom = () => {
      const distanceFromBottom =
        document.documentElement.scrollHeight -
        (window.scrollY + window.innerHeight);
      if (distanceFromBottom < 80) {
        setActiveSection("contact");
      }
    };
    window.addEventListener("scroll", onScrollBottom, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScrollBottom);
    };
  }, []);

  return (
    <div className="relative min-h-screen">
      <Navbar
        brandName={data.profile.name[locale]}
        activeSection={activeSection}
      />

      <FloatingAICloud activeSection={activeSection} />

      <main>
        <HeroSection profile={data.profile} social={data.social} />
        <EducationSection education={data.education} />
        <SkillsSection skills={data.skills} />
        <ProjectsSection projects={data.projects} />
        <ContactSection social={data.social} />
      </main>

      <Footer name={data.profile.name[locale]} />
    </div>
  );
}
