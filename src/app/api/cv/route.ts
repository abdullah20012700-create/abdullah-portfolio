import { NextResponse } from "next/server";
import { enforceRateLimit, getRequestId, jsonError } from "@/lib/api-utils";
import { mergeGitHubProjects } from "@/lib/github";
import { UI_COPY } from "@/lib/i18n";
import { captureServerException } from "@/lib/monitoring/sentry";
import { getPortfolioData } from "@/lib/storage";
import { Locale, SkillCategory } from "@/lib/types";
import { buildWhatsAppUrl, escapeHtml } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const limited = enforceRateLimit(request, "public", requestId, "/api/cv", "GET");
  if (limited) return limited;

  const url = new URL(request.url);
  const langParam = url.searchParams.get("lang");
  const isPreview = url.searchParams.get("mode") === "preview";
  const lang: Locale = langParam === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";

  try {
    const rawData = await getPortfolioData();
    const mergedProjects = await mergeGitHubProjects(
      rawData.projects,
      rawData.social.github
    );
    const data = { ...rawData, projects: mergedProjects };
    const waUrl = buildWhatsAppUrl(
      data.social.whatsappNumber,
      data.social.whatsappMessage[lang]
    );
    const filename = isRtl ? "CV-Arabic.html" : "CV-English.html";

    const categoryOrder: SkillCategory[] = ["backend", "frontend", "database", "devops"];
    const categoryLabels = UI_COPY[lang].skills.categories;
    const levelLabels = UI_COPY[lang].skills.levels;
    const getLevelLabel = (level: number) =>
      level >= 88
        ? levelLabels.advanced
        : level >= 78
          ? levelLabels.proficient
          : levelLabels.intermediate;

    const skillsHtml = categoryOrder
      .map((cat) => {
        const items = data.skills.filter((s) => s.category === cat);
        if (items.length === 0) return "";
        const pills = items
          .map(
            (s) =>
              `<span class="pill">${escapeHtml(s.name)} — ${escapeHtml(getLevelLabel(s.level))}</span>`
          )
          .join(" ");
        return `<div class="skill-group"><h3>${escapeHtml(categoryLabels[cat])}</h3><div>${pills}</div></div>`;
      })
      .filter(Boolean)
      .join("");

    const highlightsHtml = data.education.highlights[lang]
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    const projectsHtml = data.projects
      .map(
        (p) => `
        <div class="card">
          <h3>${escapeHtml(p.title[lang])}</h3>
          <p>${escapeHtml(p.description[lang])}</p>
          <p class="meta"><strong>${isRtl ? "التقنيات:" : "Stack:"}</strong> ${escapeHtml(p.techStack.join(", "))}</p>
          ${p.githubUrl ? `<p class="meta">GitHub: ${escapeHtml(p.githubUrl)}</p>` : ""}
          ${p.liveUrl ? `<p class="meta">Live: ${escapeHtml(p.liveUrl)}</p>` : ""}
        </div>`
      )
      .join("");

    const projectsSectionHtml =
      data.projects.length > 0
        ? `<section>
      <h2>${isRtl ? "أبرز المشاريع" : "Featured Projects"}</h2>
      ${projectsHtml}
    </section>`
        : "";

    const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${isRtl ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(data.profile.name[lang])} - ${escapeHtml(data.profile.roleTitle[lang])}</title>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif; color: #242625; background: #d9dddc; margin: 0; padding: 32px; line-height: 1.6; }
    .sheet { max-width: 820px; margin: 0 auto; background: #f4f5f4; border: 1px solid #cbc5ab; border-radius: 16px; padding: 36px; box-shadow: 0 12px 32px rgba(36,38,37,0.1); }
    h1 { color: #242625; margin: 0 0 6px; font-size: 28px; }
    h2 { color: #46676c; border-bottom: 2px solid #cbc5ab; padding-bottom: 6px; margin-top: 24px; font-size: 18px; }
    h3 { margin: 0 0 4px; color: #242625; font-size: 15px; }
    .subtitle { color: #46676c; font-weight: 600; margin: 0 0 12px; }
    .meta { color: #756250; font-size: 13px; margin: 4px 0; word-break: break-word; }
    .pill { display: inline-block; background: #e8eae9; color: #2f2315; border: 1px solid #cbc5ab; border-radius: 999px; padding: 4px 12px; margin: 3px; font-size: 12px; font-weight: 600; }
    .skill-group { margin-bottom: 12px; }
    .skill-group h3 { margin: 0 0 6px; color: #46676c; font-size: 14px; }
    .card { border: 1px solid #cbc5ab; background: #ffffff; border-radius: 10px; padding: 12px 16px; margin-bottom: 10px; }
    .print-bar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 8px; }
    .print-btn { background: #46676c; color: #f4f5f4; border: none; border-radius: 10px; padding: 8px 16px; font-weight: 600; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; box-shadow: none; } .print-bar { display: none; } }
  </style>
</head>
<body>
  ${isPreview ? `<div class="print-bar"><button class="print-btn" onclick="window.print()">${isRtl ? "طباعة / حفظ PDF" : "Print / Save as PDF"}</button></div>` : ""}
  <main class="sheet">
    <header>
      <h1>${escapeHtml(data.profile.name[lang])}</h1>
      <p class="subtitle">${escapeHtml(data.profile.roleTitle[lang])} — ${escapeHtml(data.profile.tagline[lang])}</p>
      <p class="meta">${escapeHtml(data.profile.location[lang])} • ${escapeHtml(data.social.email)} • ${escapeHtml(data.social.github)} • ${escapeHtml(data.social.linkedin)}</p>
      ${waUrl ? `<p class="meta">WhatsApp: +${escapeHtml(data.social.whatsappNumber.replace(/\D/g, ""))}</p>` : ""}
    </header>
    <section>
      <h2>${isRtl ? "نبذة مهنية" : "Summary"}</h2>
      <p>${escapeHtml(data.profile.bio[lang])}</p>
    </section>
    <section>
      <h2>${isRtl ? "التعليم" : "Education"}</h2>
      <h3>${escapeHtml(data.education.degree[lang])}</h3>
      <p class="meta">${escapeHtml(data.education.institution[lang])} • ${escapeHtml(data.education.location[lang])} • ${escapeHtml(data.education.graduationYear)}</p>
      <ul>${highlightsHtml}</ul>
    </section>
    <section>
      <h2>${isRtl ? "المهارات التقنية" : "Technical Skills"}</h2>
      <div>${skillsHtml}</div>
    </section>
    ${projectsSectionHtml}
  </main>
</body>
</html>`;

    const disposition = isPreview
      ? `inline; filename="${filename}"`
      : `attachment; filename="${filename}"`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": disposition,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
        "x-request-id": requestId,
      },
    });
  } catch (err) {
    captureServerException(err, { requestId, route: "/api/cv", method: "GET" });
    return jsonError(500, "Failed to generate CV", "CV_GENERATION_ERROR", requestId);
  }
}
