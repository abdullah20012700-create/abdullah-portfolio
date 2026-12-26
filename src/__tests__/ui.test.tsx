import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import seedData from "../../data/portfolio.seed.json";
import { FloatingAICloud } from "@/components/FloatingAICloud";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PortfolioClient } from "@/components/PortfolioClient";
import { AI_CLOUD_GREETING, AI_CLOUD_SECTION_MESSAGES } from "@/lib/i18n";
import { portfolioDataSchema } from "@/lib/validation";

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,fakeqr"),
  },
}));

describe("Public UI, Bilingual RTL/LTR & AI Cloud Companion", () => {
  const sampleData = portfolioDataSchema.parse(seedData);

  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders portfolio without ANY public Edit/Admin/Dashboard controls", async () => {
    render(
      <LanguageProvider defaultLocale="en">
        <PortfolioClient data={sampleData} />
      </LanguageProvider>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: /Backend & Full-Stack Developer/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Alexandria University/i)).toBeInTheDocument();
    expect(await screen.findByAltText("WhatsApp QR Code")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin|dashboard|edit/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /admin|dashboard|edit/i })).toBeNull();
  });

  it("toggles seamlessly between English (LTR) and Arabic (RTL)", async () => {
    render(
      <LanguageProvider defaultLocale="en">
        <PortfolioClient data={sampleData} />
      </LanguageProvider>
    );

    expect(document.documentElement.dir).toBe("ltr");
    expect(document.documentElement.lang).toBe("en");

    const toggleBtn = screen.getByRole("button", { name: /switch to arabic/i });
    fireEvent.click(toggleBtn);

    expect(document.documentElement.dir).toBe("rtl");
    expect(document.documentElement.lang).toBe("ar");
    expect(screen.getByText(/جامعة الإسكندرية/)).toBeInTheDocument();
    expect(await screen.findByAltText("WhatsApp QR Code")).toBeInTheDocument();

    // Fixed AI cloud stays closed until clicked
    expect(screen.queryByTestId("ai-cloud-message")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /فتح المساعد/i }));
    expect(screen.getByText(AI_CLOUD_GREETING.ar)).toBeInTheDocument();
  });

  it("opens AI Cloud companion on click and updates message per section", () => {
    const { rerender } = render(
      <LanguageProvider defaultLocale="en">
        <FloatingAICloud activeSection="hero" />
      </LanguageProvider>
    );

    expect(screen.queryByTestId("ai-cloud-message")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /open companion/i }));
    expect(screen.getByTestId("ai-cloud-message")).toHaveTextContent(
      AI_CLOUD_GREETING.en
    );

    rerender(
      <LanguageProvider defaultLocale="en">
        <FloatingAICloud activeSection="projects" />
      </LanguageProvider>
    );

    expect(screen.getByTestId("ai-cloud-widget")).toHaveAttribute(
      "data-section",
      "projects"
    );
    expect(screen.getByTestId("ai-cloud-message")).toHaveTextContent(
      AI_CLOUD_SECTION_MESSAGES.en.projects
    );
  });

  it("explains hovered portfolio cards and closes on Escape key", async () => {
    render(
      <LanguageProvider defaultLocale="en">
        <PortfolioClient data={sampleData} />
      </LanguageProvider>
    );

    expect(await screen.findByAltText("WhatsApp QR Code")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /open companion/i }));

    const backendCardHeading = screen.getByRole("heading", { name: /Backend & APIs/i });
    const card = backendCardHeading.closest("[data-cloud-tip-en]");
    expect(card).not.toBeNull();

    fireEvent.mouseOver(card!);
    expect(screen.getByTestId("ai-cloud-message")).toHaveTextContent(
      /Node\.js, TypeScript & Express\/Fastify/i
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("ai-cloud-message")).toBeNull();
  });

  it("copies owner email when clicking Copy email button", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <LanguageProvider defaultLocale="en">
        <PortfolioClient data={sampleData} />
      </LanguageProvider>
    );

    expect(await screen.findByAltText("WhatsApp QR Code")).toBeInTheDocument();

    const copyBtn = screen.getByRole("button", { name: /copy email address/i });
    fireEvent.click(copyBtn);

    expect(writeText).toHaveBeenCalledWith(sampleData.social.email);
    expect(
      await screen.findByRole("button", { name: /email address copied/i })
    ).toBeInTheDocument();
  });
});
