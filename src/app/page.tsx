import { PortfolioClient } from "@/components/PortfolioClient";
import { mergeGitHubProjects } from "@/lib/github";
import { getPortfolioData } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rawData = await getPortfolioData();
  const projects = await mergeGitHubProjects(rawData.projects, rawData.social.github);
  const data = { ...rawData, projects };
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://abdullah-portfolio-clean.vercel.app";

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "عبدالله المبرمج",
    alternateName: [data.profile.name.en, data.profile.name.ar, "Abdullah Kamel"],
    url: siteUrl,
    image: `${siteUrl}/icon.png`,
    jobTitle: data.profile.roleTitle.en,
    description: data.profile.bio.ar,
    email: data.social.email ? `mailto:${data.social.email}` : undefined,
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: data.education.institution.en,
    },
    knowsAbout: data.skills.map((s) => s.name),
    sameAs: [data.social.github, data.social.linkedin].filter(Boolean),
  };

  // Escape "<" so embedded JSON-LD can never break out of the script tag
  const safeJsonLd = JSON.stringify(personJsonLd).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd }}
      />
      <PortfolioClient data={data} />
    </>
  );
}
