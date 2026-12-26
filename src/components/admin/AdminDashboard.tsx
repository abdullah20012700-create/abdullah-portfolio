"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Inbox,
  Link2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wrench,
} from "lucide-react";
import {
  ContactMessageRecord,
  PortfolioData,
  ProjectCategory,
  ProjectItem,
  SkillCategory,
  SkillItem,
} from "@/lib/types";
import { buildWhatsAppUrl, toSafeMailtoHref } from "@/lib/validation";

interface AdminDashboardProps {
  initialData: PortfolioData;
}

type TabKey = "profile" | "skills" | "projects" | "social" | "messages";

interface ProjectDraft {
  id: string | null;
  slug: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  category: ProjectCategory;
  techStackText: string;
  liveUrl: string;
  githubUrl: string;
  featured: boolean;
  order: number;
}

function emptyProjectDraft(nextOrder: number): ProjectDraft {
  return {
    id: null,
    slug: "",
    titleEn: "",
    titleAr: "",
    descriptionEn: "",
    descriptionAr: "",
    category: "fullstack",
    techStackText: "TypeScript, Node.js, PostgreSQL",
    liveUrl: "",
    githubUrl: "",
    featured: false,
    order: nextOrder,
  };
}

export function AdminDashboard({ initialData }: AdminDashboardProps) {
  const router = useRouter();
  const [data, setData] = useState<PortfolioData>(initialData);
  const [tab, setTab] = useState<TabKey>("profile");
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [qrPreview, setQrPreview] = useState("");
  const [draft, setDraft] = useState<ProjectDraft>(() =>
    emptyProjectDraft(initialData.projects.length + 1)
  );
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);

  // Sync live WhatsApp QR preview in Admin CMS
  useEffect(() => {
    let active = true;
    const url = buildWhatsAppUrl(
      data.social.whatsappNumber,
      data.social.whatsappMessage.en
    );
    if (!url) {
      return;
    }
    QRCode.toDataURL(url, {
      width: 180,
      margin: 2,
      color: { dark: "#242625", light: "#FFFFFF" },
    })
      .then((src) => {
        if (active) setQrPreview(src);
      })
      .catch(() => {
        if (active) setQrPreview("");
      });
    return () => {
      active = false;
    };
  }, [data.social.whatsappNumber, data.social.whatsappMessage.en]);

  function notify(type: "success" | "error", text: string) {
    setBanner({ type, text });
  }

  async function loadMessages() {
    setMessagesLoading(true);
    setBanner(null);
    try {
      const response = await fetch("/api/admin/messages");
      const json = (await response.json()) as {
        messages?: ContactMessageRecord[];
        error?: string;
      };
      if (!response.ok) {
        notify("error", json.error || "Failed to load inbox messages.");
        return;
      }
      setMessages(Array.isArray(json.messages) ? json.messages : []);
      setMessagesLoaded(true);
    } catch {
      notify("error", "Network error while loading messages.");
    } finally {
      setMessagesLoading(false);
    }
  }

  function handleSelectTab(nextTab: TabKey) {
    setTab(nextTab);
    if (nextTab === "messages" && !messagesLoaded && !messagesLoading) {
      void loadMessages();
    }
  }

  async function handleDeleteMessage(id: string) {
    setSaving(true);
    setBanner(null);
    try {
      const response = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        notify("error", "Failed to delete message.");
        return;
      }
      setMessages((prev) => prev.filter((msg) => msg.id !== id));
      notify("success", "Message deleted.");
    } catch {
      notify("error", "Network error while deleting message.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSettings() {
    setSaving(true);
    setBanner(null);
    try {
      const response = await fetch("/api/admin/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: data.profile,
          education: data.education,
          skills: data.skills,
          social: data.social,
        }),
      });
      const json = (await response.json()) as PortfolioData & {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!response.ok) {
        const firstDetail = json.details
          ? Object.entries(json.details)
              .map(([k, msgs]) => `${k}: ${msgs.join(", ")}`)
              .join(" | ")
          : "";
        notify("error", firstDetail || json.error || "Failed to save settings.");
        return;
      }
      setData(json);
      notify("success", "Changes saved and persisted securely.");
    } catch {
      notify("error", "Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  function handleAddSkill() {
    const newSkill: SkillItem = {
      id: `sk-${Date.now()}`,
      name: "New Skill",
      category: "backend",
      level: 80,
    };
    setData((prev) => ({ ...prev, skills: [...prev.skills, newSkill] }));
  }

  function handleSkillChange<K extends keyof SkillItem>(
    id: string,
    key: K,
    value: SkillItem[K]
  ) {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === id ? { ...s, [key]: value } : s)),
    }));
  }

  function handleDeleteSkill(id: string) {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id),
    }));
  }

  function startEditProject(project: ProjectItem) {
    setDraft({
      id: project.id,
      slug: project.slug,
      titleEn: project.title.en,
      titleAr: project.title.ar,
      descriptionEn: project.description.en,
      descriptionAr: project.description.ar,
      category: project.category,
      techStackText: project.techStack.join(", "),
      liveUrl: project.liveUrl,
      githubUrl: project.githubUrl,
      featured: project.featured,
      order: project.order,
    });
  }

  async function handleSaveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setBanner(null);

    const payload = {
      slug: draft.slug.trim().toLowerCase(),
      title: { en: draft.titleEn.trim(), ar: draft.titleAr.trim() },
      description: { en: draft.descriptionEn.trim(), ar: draft.descriptionAr.trim() },
      category: draft.category,
      techStack: draft.techStackText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      liveUrl: draft.liveUrl.trim(),
      githubUrl: draft.githubUrl.trim(),
      featured: draft.featured,
      order: Number(draft.order) || 0,
    };

    try {
      const isEdit = Boolean(draft.id);
      const endpoint = isEdit
        ? `/api/admin/projects/${encodeURIComponent(draft.id!)}`
        : "/api/admin/projects";

      const response = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await response.json()) as ProjectItem & {
        error?: string;
        details?: Record<string, string[]>;
      };

      if (!response.ok) {
        const firstDetail = json.details
          ? Object.entries(json.details)
              .map(([k, msgs]) => `${k}: ${msgs.join(", ")}`)
              .join(" | ")
          : "";
        notify("error", firstDetail || json.error || "Failed to save project.");
        return;
      }

      const nextCount = isEdit ? data.projects.length : data.projects.length + 1;
      setData((prev) => {
        const nextProjects = isEdit
          ? prev.projects.map((p) => (p.id === json.id ? json : p))
          : [...prev.projects, json];
        nextProjects.sort((a, b) => a.order - b.order);
        return { ...prev, projects: nextProjects };
      });
      setDraft(emptyProjectDraft(nextCount + 1));
      notify("success", isEdit ? "Project updated." : "Project added.");
    } catch {
      notify("error", "Network error while saving project.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProject(id: string) {
    setSaving(true);
    setBanner(null);
    try {
      const response = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        notify("error", "Failed to delete project.");
        return;
      }
      const nextCount = Math.max(0, data.projects.length - 1);
      setData((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      if (draft.id === id) {
        setDraft(emptyProjectDraft(nextCount + 1));
      }
      notify("success", "Project deleted.");
    } catch {
      notify("error", "Network error while deleting project.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const effectiveQrPreview = buildWhatsAppUrl(
    data.social.whatsappNumber,
    data.social.whatsappMessage.en
  )
    ? qrPreview
    : "";

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Bar */}
        <header className="glass-panel flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-tealglass-500 to-charcoal-900 text-mist-50 shadow-glass-btn">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-extrabold text-charcoal-900 sm:text-xl">
                Owner Content CMS
              </h1>
              <p className="text-xs text-taupe-600">
                Last updated: {new Date(data.updatedAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a href="/" target="_blank" rel="noopener noreferrer" className="btn-ice px-4 py-2">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>View Portfolio</span>
            </a>
            <button type="button" onClick={handleLogout} className="btn-ice px-4 py-2 text-rose-700">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Feedback Banner */}
        {banner ? (
          <div
            role="alert"
            className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium ${
              banner.type === "success"
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                : "bg-rose-50 text-rose-800 ring-1 ring-rose-200"
            }`}
          >
            {banner.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
        ) : null}

        {/* Tabs */}
        <nav className="glass-panel flex flex-wrap gap-2 rounded-2xl p-2" aria-label="CMS sections">
          {(
            [
              { key: "profile", label: "Profile & Education", icon: UserCheck },
              { key: "skills", label: "Skills", icon: Wrench },
              { key: "projects", label: "Projects", icon: FolderGit2 },
              { key: "social", label: "Links & WhatsApp QR", icon: Link2 },
              { key: "messages", label: "Inbox", icon: Inbox },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectTab(key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === key
                  ? "bg-gradient-to-r from-tealglass-500 to-charcoal-900 text-mist-50 shadow-glass-btn"
                  : "text-charcoal-600 hover:bg-white/50 hover:text-tealglass-600"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Tab 1: Profile & Education */}
        {tab === "profile" ? (
          <section className="glass-panel space-y-6 rounded-3xl p-6 sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-charcoal-900">
              <UserCheck className="h-5 w-5 text-tealglass-500" />
              <span>Profile Details</span>
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name (EN)" value={data.profile.name.en} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, name: { ...p.profile.name, en: v } } }))} />
              <Field label="Name (AR)" dir="rtl" value={data.profile.name.ar} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, name: { ...p.profile.name, ar: v } } }))} />
              <Field label="Title (EN)" value={data.profile.roleTitle.en} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, roleTitle: { ...p.profile.roleTitle, en: v } } }))} />
              <Field label="Title (AR)" dir="rtl" value={data.profile.roleTitle.ar} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, roleTitle: { ...p.profile.roleTitle, ar: v } } }))} />
              <Field label="Tagline (EN)" value={data.profile.tagline.en} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, tagline: { ...p.profile.tagline, en: v } } }))} />
              <Field label="Tagline (AR)" dir="rtl" value={data.profile.tagline.ar} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, tagline: { ...p.profile.tagline, ar: v } } }))} />
              <Field label="Location (EN)" value={data.profile.location.en} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, location: { ...p.profile.location, en: v } } }))} />
              <Field label="Location (AR)" dir="rtl" value={data.profile.location.ar} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, location: { ...p.profile.location, ar: v } } }))} />
              <Field label="CV Download URL" value={data.profile.cvUrl} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, cvUrl: v } }))} />
              <Field label="Years Experience" value={data.profile.yearsExperience} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, yearsExperience: v } }))} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <TextArea label="Bio (EN)" value={data.profile.bio.en} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, bio: { ...p.profile.bio, en: v } } }))} />
              <TextArea label="Bio (AR)" dir="rtl" value={data.profile.bio.ar} onChange={(v) => setData((p) => ({ ...p, profile: { ...p.profile, bio: { ...p.profile.bio, ar: v } } }))} />
            </div>

            <div className="border-t border-taupe-500/20 pt-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-charcoal-900">
                <GraduationCap className="h-5 w-5 text-tealglass-500" />
                <span>Education Details</span>
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Degree (EN)" value={data.education.degree.en} onChange={(v) => setData((p) => ({ ...p, education: { ...p.education, degree: { ...p.education.degree, en: v } } }))} />
                <Field label="Degree (AR)" dir="rtl" value={data.education.degree.ar} onChange={(v) => setData((p) => ({ ...p, education: { ...p.education, degree: { ...p.education.degree, ar: v } } }))} />
                <Field label="Institution (EN)" value={data.education.institution.en} onChange={(v) => setData((p) => ({ ...p, education: { ...p.education, institution: { ...p.education.institution, en: v } } }))} />
                <Field label="Institution (AR)" dir="rtl" value={data.education.institution.ar} onChange={(v) => setData((p) => ({ ...p, education: { ...p.education, institution: { ...p.education.institution, ar: v } } }))} />
                <Field label="Graduation Year" value={data.education.graduationYear} onChange={(v) => setData((p) => ({ ...p, education: { ...p.education, graduationYear: v } }))} />
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <TextArea
                  label="Highlights (EN, one per line)"
                  value={data.education.highlights.en.join("\n")}
                  onChange={(v) =>
                    setData((p) => ({
                      ...p,
                      education: {
                        ...p.education,
                        highlights: {
                          ...p.education.highlights,
                          en: v.split("\n").map((s) => s.trim()).filter(Boolean),
                        },
                      },
                    }))
                  }
                />
                <TextArea
                  label="Highlights (AR, one per line)"
                  dir="rtl"
                  value={data.education.highlights.ar.join("\n")}
                  onChange={(v) =>
                    setData((p) => ({
                      ...p,
                      education: {
                        ...p.education,
                        highlights: {
                          ...p.education.highlights,
                          ar: v.split("\n").map((s) => s.trim()).filter(Boolean),
                        },
                      },
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={handleSaveSettings} disabled={saving} className="btn-royal">
                <Save className="h-4 w-4" />
                <span>{saving ? "Saving..." : "Save Profile & Education"}</span>
              </button>
            </div>
          </section>
        ) : null}

        {/* Tab 2: Skills */}
        {tab === "skills" ? (
          <section className="glass-panel space-y-5 rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-charcoal-900">Skills & Proficiency</h2>
              <button type="button" onClick={handleAddSkill} className="btn-ice px-4 py-2">
                <Plus className="h-4 w-4" />
                <span>Add Skill</span>
              </button>
            </div>

            <div className="space-y-3">
              {data.skills.map((skill) => (
                <div
                  key={skill.id}
                  className="glass-tile grid items-center gap-3 rounded-2xl p-4 md:grid-cols-12"
                >
                  <div className="md:col-span-5">
                    <input
                      type="text"
                      value={skill.name}
                      onChange={(e) => handleSkillChange(skill.id, "name", e.target.value)}
                      className="glass-input"
                      aria-label="Skill name"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <select
                      value={skill.category}
                      onChange={(e) =>
                        handleSkillChange(
                          skill.id,
                          "category",
                          e.target.value as SkillCategory
                        )
                      }
                      className="glass-input"
                      aria-label="Skill category"
                    >
                      <option value="backend">Backend</option>
                      <option value="frontend">Frontend</option>
                      <option value="database">Database</option>
                      <option value="devops">Security & DevOps</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 md:col-span-3">
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={skill.level}
                      onChange={(e) =>
                        handleSkillChange(skill.id, "level", Number(e.target.value))
                      }
                      className="w-full accent-tealglass-500"
                      aria-label="Skill level"
                    />
                    <span className="w-11 text-end font-mono text-xs font-bold text-espresso-900">
                      {skill.level}%
                    </span>
                  </div>
                  <div className="flex justify-end md:col-span-1">
                    <button
                      type="button"
                      onClick={() => handleDeleteSkill(skill.id)}
                      aria-label={`Remove ${skill.name}`}
                      className="rounded-xl p-2 text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={handleSaveSettings} disabled={saving} className="btn-royal">
                <Save className="h-4 w-4" />
                <span>{saving ? "Saving..." : "Save Skills"}</span>
              </button>
            </div>
          </section>
        ) : null}

        {/* Tab 3: Projects CRUD */}
        {tab === "projects" ? (
          <section className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveProject}
              className="glass-panel space-y-4 rounded-3xl p-6 lg:col-span-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-charcoal-900">
                  {draft.id ? "Edit Project" : "Add New Project"}
                </h2>
                {draft.id ? (
                  <button
                    type="button"
                    onClick={() => setDraft(emptyProjectDraft(data.projects.length + 1))}
                    className="text-xs font-semibold text-tealglass-600 hover:underline"
                  >
                    Cancel edit
                  </button>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Slug (lowercase-hyphens)" value={draft.slug} onChange={(v) => setDraft((d) => ({ ...d, slug: v }))} />
                <div>
                  <label className="mb-1 block text-xs font-semibold text-charcoal-700">
                    Category
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, category: e.target.value as ProjectCategory }))
                    }
                    className="glass-input"
                  >
                    <option value="backend">Backend</option>
                    <option value="fullstack">Full-Stack</option>
                    <option value="api">APIs</option>
                    <option value="devops">DevOps</option>
                  </select>
                </div>
                <Field label="Title (EN)" value={draft.titleEn} onChange={(v) => setDraft((d) => ({ ...d, titleEn: v }))} />
                <Field label="Title (AR)" dir="rtl" value={draft.titleAr} onChange={(v) => setDraft((d) => ({ ...d, titleAr: v }))} />
              </div>
              <TextArea label="Description (EN)" value={draft.descriptionEn} onChange={(v) => setDraft((d) => ({ ...d, descriptionEn: v }))} />
              <TextArea label="Description (AR)" dir="rtl" value={draft.descriptionAr} onChange={(v) => setDraft((d) => ({ ...d, descriptionAr: v }))} />
              <Field label="Tech Stack (comma separated)" value={draft.techStackText} onChange={(v) => setDraft((d) => ({ ...d, techStackText: v }))} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Live Demo URL" value={draft.liveUrl} onChange={(v) => setDraft((d) => ({ ...d, liveUrl: v }))} />
                <Field label="GitHub URL" value={draft.githubUrl} onChange={(v) => setDraft((d) => ({ ...d, githubUrl: v }))} />
              </div>
              <div className="flex items-center justify-between gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-charcoal-700">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) => setDraft((d) => ({ ...d, featured: e.target.checked }))}
                    className="h-4 w-4 accent-tealglass-500"
                  />
                  Featured project
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-charcoal-700">Order</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={draft.order}
                    onChange={(e) => setDraft((d) => ({ ...d, order: Number(e.target.value) }))}
                    className="glass-input w-20 py-1.5"
                  />
                </div>
              </div>

              <button type="submit" disabled={saving} className="btn-royal w-full">
                <Save className="h-4 w-4" />
                <span>{draft.id ? "Update Project" : "Create Project"}</span>
              </button>
            </form>

            <div className="space-y-4 lg:col-span-6">
              {data.projects.map((project) => (
                <div key={project.id} className="glass-card rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase text-tealglass-500">
                        {project.category} • #{project.order}
                      </p>
                      <h3 className="text-base font-bold text-charcoal-900">
                        {project.title.en}
                      </h3>
                      <p className="text-xs text-taupe-600">{project.slug}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditProject(project)}
                        className="btn-ice px-3 py-1.5 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(project.id)}
                        aria-label={`Delete ${project.title.en}`}
                        className="rounded-xl p-2 text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Tab 4: Social Links & WhatsApp QR */}
        {tab === "social" ? (
          <section className="glass-panel grid gap-8 rounded-3xl p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <h2 className="text-lg font-bold text-charcoal-900">Social Links & WhatsApp</h2>
              <Field label="GitHub URL" value={data.social.github} onChange={(v) => setData((p) => ({ ...p, social: { ...p.social, github: v } }))} />
              <Field label="LinkedIn URL" value={data.social.linkedin} onChange={(v) => setData((p) => ({ ...p, social: { ...p.social, linkedin: v } }))} />
              <Field label="Email Address" value={data.social.email} onChange={(v) => setData((p) => ({ ...p, social: { ...p.social, email: v } }))} />
              <Field
                label="WhatsApp Number (with country code, e.g. 201001234567)"
                value={data.social.whatsappNumber}
                onChange={(v) => setData((p) => ({ ...p, social: { ...p.social, whatsappNumber: v } }))}
              />
              <Field
                label="WhatsApp Pre-filled Message (EN)"
                value={data.social.whatsappMessage.en}
                onChange={(v) =>
                  setData((p) => ({
                    ...p,
                    social: {
                      ...p.social,
                      whatsappMessage: { ...p.social.whatsappMessage, en: v },
                    },
                  }))
                }
              />
              <Field
                label="WhatsApp Pre-filled Message (AR)"
                dir="rtl"
                value={data.social.whatsappMessage.ar}
                onChange={(v) =>
                  setData((p) => ({
                    ...p,
                    social: {
                      ...p.social,
                      whatsappMessage: { ...p.social.whatsappMessage, ar: v },
                    },
                  }))
                }
              />

              <button type="button" onClick={handleSaveSettings} disabled={saving} className="btn-royal">
                <Save className="h-4 w-4" />
                <span>{saving ? "Saving..." : "Save Links & WhatsApp"}</span>
              </button>
            </div>

            <div className="glass-tile flex flex-col items-center justify-center rounded-2xl p-6 text-center lg:col-span-4">
              <p className="text-sm font-bold text-charcoal-900">Live QR Code Preview</p>
              <p className="mt-1 text-xs text-taupe-600">
                Updates automatically as you type your WhatsApp number.
              </p>
              <div className="mt-4 flex h-44 w-44 items-center justify-center rounded-2xl border border-sand-300/80 bg-white/95 p-2 shadow-glass">
                {effectiveQrPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={effectiveQrPreview} alt="WhatsApp QR Preview" className="h-full w-full" />
                ) : (
                  <span className="text-xs text-taupe-500">Invalid number</span>
                )}
              </div>
            </div>
          </section>
        ) : null}

        {/* Tab 5: Contact Messages Inbox */}
        {tab === "messages" ? (
          <section className="glass-panel space-y-5 rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-charcoal-900">
                  <Inbox className="h-5 w-5 text-tealglass-500" aria-hidden="true" />
                  <span>Contact Inbox</span>
                </h2>
                <p className="text-xs text-taupe-600">
                  Messages submitted through the portfolio contact form.
                </p>
              </div>
              <button
                type="button"
                onClick={loadMessages}
                disabled={messagesLoading}
                className="btn-ice px-4 py-2 text-xs"
              >
                <RefreshCw
                  className={`h-4 w-4 ${messagesLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{messagesLoading ? "Refreshing..." : "Refresh"}</span>
              </button>
            </div>

            {messagesLoading && !messagesLoaded ? (
              <div className="glass-tile rounded-2xl p-8 text-center text-sm text-charcoal-600">
                Loading messages...
              </div>
            ) : messages.length === 0 ? (
              <div className="glass-tile rounded-2xl p-8 text-center text-sm text-charcoal-600">
                No contact messages yet.
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <article key={msg.id} className="glass-card rounded-2xl p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-charcoal-900">{msg.subject}</h3>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-taupe-600">
                          <span className="font-semibold text-charcoal-800">{msg.name}</span>
                          <span>•</span>
                          <a
                            href={toSafeMailtoHref(msg.email) || "#"}
                            className="inline-flex items-center gap-1 text-tealglass-600 hover:underline"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{msg.email}</span>
                          </a>
                          <span>•</span>
                          <span>{new Date(msg.createdAt).toLocaleString()}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(msg.id)}
                        disabled={saving}
                        aria-label={`Delete message from ${msg.name}`}
                        className="rounded-xl p-2 text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap rounded-xl bg-white/60 p-3.5 text-sm leading-relaxed text-charcoal-800">
                      {msg.message}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-charcoal-700">{label}</label>
      <input
        type="text"
        dir={dir}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="glass-input"
      />
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-charcoal-700">{label}</label>
      <textarea
        rows={3}
        dir={dir}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="glass-input resize-none"
      />
    </div>
  );
}
