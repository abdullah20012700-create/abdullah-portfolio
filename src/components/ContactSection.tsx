"use client";

import React, { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  MessageCircle,
  Send,
} from "lucide-react";
import { UI_COPY } from "@/lib/i18n";
import { SocialLinks } from "@/lib/types";
import {
  buildWhatsAppUrl,
  contactMessageSchema,
  toSafeHref,
  toSafeMailtoHref,
} from "@/lib/validation";
import { useLanguage } from "./LanguageProvider";
import { TurnstileWidget } from "./TurnstileWidget";

interface ContactSectionProps {
  social: SocialLinks;
}

type ContactField = "name" | "email" | "subject" | "message";
type FeedbackState =
  | { type: "success"; key: "success" }
  | { type: "error"; key: "summary" | "serviceUnavailable" | "errorFallback" }
  | { type: "error"; key: "custom"; text: string };

export function ContactSection({ social }: ContactSectionProps) {
  const { locale } = useLanguage();
  const copy = UI_COPY[locale].contact;

  const whatsappUrl = buildWhatsAppUrl(
    social.whatsappNumber,
    social.whatsappMessage[locale]
  );
  const safeGithubUrl = toSafeHref(social.github);
  const safeLinkedinUrl = toSafeHref(social.linkedin);
  const safeMailtoHref = toSafeMailtoHref(social.email);

  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [feedbackState, setFeedbackState] = useState<FeedbackState | null>(null);
  const [fieldErrorFlags, setFieldErrorFlags] = useState<
    Partial<Record<ContactField, boolean>>
  >({});

  const localizedFieldMessages: Record<ContactField | "summary" | "serviceUnavailable", string> =
    locale === "ar"
      ? {
          name: "من فضلك اكتب اسمك (حرفين على الأقل).",
          email: "من فضلك أدخل بريداً إلكترونياً صحيحاً.",
          subject: "من فضلك اكتب موضوع الرسالة (3 أحرف على الأقل).",
          message: "من فضلك اكتب رسالتك (10 أحرف على الأقل).",
          summary: "راجع الحقول الموضّحة باللون الأحمر وحاول مرة أخرى.",
          serviceUnavailable:
            "نموذج الرسائل غير متاح حالياً — تواصل مباشرة عبر واتساب أو البريد الإلكتروني.",
        }
      : {
          name: "Please enter your name (at least 2 characters).",
          email: "Please enter a valid email address.",
          subject: "Please enter a subject (at least 3 characters).",
          message: "Please write a message (at least 10 characters).",
          summary: "Please check the highlighted fields and try again.",
          serviceUnavailable:
            "Contact form is temporarily unavailable. Please use WhatsApp or direct email.",
        };

  useEffect(() => {
    let active = true;
    if (!whatsappUrl) {
      return;
    }

    QRCode.toDataURL(whatsappUrl, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#242625",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });

    return () => {
      active = false;
    };
  }, [whatsappUrl]);

  const visibleQrDataUrl = whatsappUrl ? qrDataUrl : "";

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  async function handleCopyEmail() {
    if (!social.email || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(social.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard permission denials
    }
  }

  function clearFieldError(field: ContactField) {
    if (fieldErrorFlags[field]) {
      setFieldErrorFlags((prev) => ({ ...prev, [field]: false }));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedbackState(null);

    const parsed = contactMessageSchema.safeParse({
      name,
      email,
      subject,
      message,
      website,
      turnstileToken,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<ContactField, boolean>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          field === "name" ||
          field === "email" ||
          field === "subject" ||
          field === "message"
        ) {
          nextErrors[field] = true;
        }
      }
      setFieldErrorFlags(nextErrors);
      setFeedbackState({ type: "error", key: "summary" });
      return;
    }

    setFieldErrorFlags({});
    setSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const json = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok) {
        if (response.status === 503) {
          setFeedbackState({ type: "error", key: "serviceUnavailable" });
        } else if (json.error) {
          setFeedbackState({ type: "error", key: "custom", text: json.error });
        } else {
          setFeedbackState({ type: "error", key: "errorFallback" });
        }
        setResetSignal((s) => s + 1);
        return;
      }

      setFeedbackState({ type: "success", key: "success" });
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      setWebsite("");
      setResetSignal((s) => s + 1);
    } catch {
      setFeedbackState({ type: "error", key: "errorFallback" });
    } finally {
      setSubmitting(false);
    }
  }

  const resolvedFeedbackText = !feedbackState
    ? ""
    : feedbackState.key === "custom"
      ? feedbackState.text
      : feedbackState.key === "success"
        ? copy.success
        : feedbackState.key === "errorFallback"
          ? copy.errorFallback
          : localizedFieldMessages[feedbackState.key];

  return (
    <section id="contact" className="scroll-mt-24 px-4 pb-20 pt-14 sm:px-6">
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

        <div className="grid gap-6 lg:grid-cols-12">
          {/* WhatsApp QR Code + Social Links */}
          <div className="space-y-6 lg:col-span-5">
            <div
              data-cloud-tip-en="Scan this QR code with your phone to message Abdullah directly on WhatsApp!"
              data-cloud-tip-ar="امسح الكود بكاميرا موبايلك علشان تتواصل مع عبدالله مباشرة على واتساب!"
              className="glass-card rounded-3xl p-6 text-center sm:p-8"
            >
              <div className="glass-tile mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl text-tealglass-500">
                <MessageCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-charcoal-900">{copy.whatsappTitle}</h3>
              <p className="mt-1.5 text-sm text-charcoal-600">{copy.whatsappSubtitle}</p>

              <div className="mx-auto mt-5 flex h-52 w-52 items-center justify-center rounded-2xl border border-sand-300/80 bg-white/95 p-3 shadow-glass">
                {visibleQrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={visibleQrDataUrl}
                    alt="WhatsApp QR Code"
                    width={192}
                    height={192}
                    className="h-full w-full rounded-xl object-contain"
                  />
                ) : (
                  <span className="text-xs font-medium text-taupe-500">QR</span>
                )}
              </div>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-royal mt-5 w-full"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.openWhatsapp}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}
            </div>

            <div className="glass-card rounded-3xl p-6">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-taupe-600">
                {copy.socialTitle}
              </h3>
              <div className="space-y-3">
                {safeGithubUrl ? (
                  <a
                    href={safeGithubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-tile flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-charcoal-900 transition hover:border-tealglass-500/45 hover:bg-white/70 hover:text-tealglass-600"
                  >
                    <span className="flex items-center gap-3">
                      <Github className="h-5 w-5 text-tealglass-500" aria-hidden="true" />
                      {copy.githubLabel}
                    </span>
                    <ExternalLink className="h-4 w-4 text-taupe-500" aria-hidden="true" />
                  </a>
                ) : null}
                {safeLinkedinUrl ? (
                  <a
                    href={safeLinkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-tile flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-charcoal-900 transition hover:border-tealglass-500/45 hover:bg-white/70 hover:text-tealglass-600"
                  >
                    <span className="flex items-center gap-3">
                      <Linkedin className="h-5 w-5 text-tealglass-500" aria-hidden="true" />
                      {copy.linkedinLabel}
                    </span>
                    <ExternalLink className="h-4 w-4 text-taupe-500" aria-hidden="true" />
                  </a>
                ) : null}
                {safeMailtoHref ? (
                  <div className="glass-tile flex items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-charcoal-900 transition hover:border-tealglass-500/45 hover:bg-white/70">
                    <a
                      href={safeMailtoHref}
                      className="flex min-w-0 flex-1 items-center gap-3 hover:text-tealglass-600"
                    >
                      <Mail className="h-5 w-5 shrink-0 text-tealglass-500" aria-hidden="true" />
                      <span className="truncate">{social.email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label={
                        copiedEmail
                          ? locale === "ar"
                            ? "تم نسخ البريد الإلكتروني"
                            : "Email address copied"
                          : locale === "ar"
                            ? "نسخ البريد الإلكتروني"
                            : "Copy email address"
                      }
                      title={
                        copiedEmail
                          ? locale === "ar"
                            ? "تم النسخ"
                            : "Copied!"
                          : locale === "ar"
                            ? "نسخ البريد"
                            : "Copy email"
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-taupe-600 transition hover:bg-white/80 hover:text-tealglass-600"
                    >
                      {copiedEmail ? (
                        <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Protected Contact Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="glass-panel rounded-3xl p-6 sm:p-9"
            >
              <h3 className="mb-6 text-xl font-bold text-charcoal-900">{copy.formTitle}</h3>

              {/* Hidden Honeypot Anti-Bot Field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Leave blank</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1.5 block text-sm font-semibold text-charcoal-800"
                  >
                    {copy.nameLabel}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={100}
                    placeholder={copy.namePlaceholder}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearFieldError("name");
                    }}
                    aria-invalid={Boolean(fieldErrorFlags.name)}
                    className={`glass-input ${fieldErrorFlags.name ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200" : ""}`}
                  />
                  {fieldErrorFlags.name ? (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {localizedFieldMessages.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1.5 block text-sm font-semibold text-charcoal-800"
                  >
                    {copy.emailInputLabel}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={254}
                    placeholder={copy.emailPlaceholder}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError("email");
                    }}
                    aria-invalid={Boolean(fieldErrorFlags.email)}
                    className={`glass-input ${fieldErrorFlags.email ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200" : ""}`}
                  />
                  {fieldErrorFlags.email ? (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {localizedFieldMessages.email}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-subject"
                  className="mb-1.5 block text-sm font-semibold text-charcoal-800"
                >
                  {copy.subjectLabel}
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  maxLength={140}
                  placeholder={copy.subjectPlaceholder}
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    clearFieldError("subject");
                  }}
                  aria-invalid={Boolean(fieldErrorFlags.subject)}
                  className={`glass-input ${fieldErrorFlags.subject ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200" : ""}`}
                />
                {fieldErrorFlags.subject ? (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {localizedFieldMessages.subject}
                  </p>
                ) : null}
              </div>

              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-charcoal-800"
                  >
                    {copy.messageLabel}
                  </label>
                  <span className="font-mono text-[11px] text-taupe-600">
                    {message.length}/2000
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  maxLength={2000}
                  placeholder={copy.messagePlaceholder}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    clearFieldError("message");
                  }}
                  aria-invalid={Boolean(fieldErrorFlags.message)}
                  className={`glass-input resize-none ${fieldErrorFlags.message ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200" : ""}`}
                />
                {fieldErrorFlags.message ? (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {localizedFieldMessages.message}
                  </p>
                ) : null}
              </div>

              <div className="mt-4">
                <TurnstileWidget
                  onVerify={handleTurnstileVerify}
                  resetSignal={resetSignal}
                />
              </div>

              {feedbackState && resolvedFeedbackText ? (
                <div
                  role="alert"
                  className={`mt-4 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium ${
                    feedbackState.type === "success"
                      ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                      : "bg-rose-50 text-rose-800 ring-1 ring-rose-200"
                  }`}
                >
                  {feedbackState.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{resolvedFeedbackText}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="btn-royal mt-6 w-full sm:w-auto"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? copy.sending : copy.send}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
