import { NextResponse } from "next/server";
import { enforceRateLimit, getRequestId, jsonError } from "@/lib/api-utils";
import { mergeGitHubProjects } from "@/lib/github";
import { logger } from "@/lib/logger";
import { captureServerException } from "@/lib/monitoring/sentry";
import { getPortfolioData } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const start = Date.now();
  const limited = enforceRateLimit(request, "public", requestId, "/api/portfolio", "GET");
  if (limited) return limited;

  try {
    const rawData = await getPortfolioData();
    const projects = await mergeGitHubProjects(rawData.projects, rawData.social.github);
    const data = { ...rawData, projects };
    logger.info("portfolio.read", {
      requestId,
      route: "/api/portfolio",
      method: "GET",
      status: 200,
      durationMs: Date.now() - start,
    });

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "x-request-id": requestId,
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    captureServerException(err, { requestId, route: "/api/portfolio", method: "GET" });
    return jsonError(500, "Failed to load portfolio data", "PORTFOLIO_READ_ERROR", requestId);
  }
}
