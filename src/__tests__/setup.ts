import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Provide deterministic test env defaults without leaking real secrets
process.env.SESSION_SECRET =
  process.env.SESSION_SECRET || "test-session-secret-with-at-least-32-chars-12345";
process.env.ADMIN_ROUTE_SLUG = process.env.ADMIN_ROUTE_SLUG || "admin-test-slug-xyz";

if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
}

afterEach(() => {
  cleanup();
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.clear();
  }
});
