// @vitest-environment node
import { describe, expect, it } from "vitest";
import { GET as listMessages } from "@/app/api/admin/messages/route";
import { DELETE as deleteMessage } from "@/app/api/admin/messages/[id]/route";
import { PUT as updatePortfolio } from "@/app/api/admin/portfolio/route";
import { POST as createProject } from "@/app/api/admin/projects/route";
import {
  DELETE as deleteProject,
  PUT as updateProject,
} from "@/app/api/admin/projects/[id]/route";
import { signOwnerSession, verifyOwnerSessionToken } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/api-utils";

describe("Authentication & admin authorization guards", () => {
  it("signs and verifies owner JWT sessions and rejects tampered tokens", async () => {
    const token = await signOwnerSession();
    const verified = await verifyOwnerSessionToken(token);
    expect(verified?.sub).toBe("owner");
    expect(verified?.role).toBe("admin");

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifyOwnerSessionToken(tampered)).toBeNull();
    expect(await verifyOwnerSessionToken(undefined)).toBeNull();
  });

  it("rejects unauthorized PUT /api/admin/portfolio with 401", async () => {
    const req = new Request("http://localhost:3000/api/admin/portfolio", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
      body: JSON.stringify({}),
    });

    const res = await updatePortfolio(req);
    expect(res.status).toBe(401);
  });

  it("rejects unauthorized POST /api/admin/projects with 401", async () => {
    const req = new Request("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
      body: JSON.stringify({}),
    });

    const res = await createProject(req);
    expect(res.status).toBe(401);
  });

  it("rejects unauthorized PUT and DELETE /api/admin/projects/[id] with 401", async () => {
    const putReq = new Request("http://localhost:3000/api/admin/projects/proj-1", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
      body: JSON.stringify({}),
    });
    expect(
      (await updateProject(putReq, { params: Promise.resolve({ id: "proj-1" }) })).status
    ).toBe(401);

    const delReq = new Request("http://localhost:3000/api/admin/projects/proj-1", {
      method: "DELETE",
      headers: {
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
    });
    expect(
      (await deleteProject(delReq, { params: Promise.resolve({ id: "proj-1" }) })).status
    ).toBe(401);
  });

  it("rejects unauthorized GET and DELETE /api/admin/messages endpoints with 401/403", async () => {
    const crossSiteListReq = new Request("http://localhost:3000/api/admin/messages", {
      method: "GET",
      headers: { Host: "localhost:3000", "Sec-Fetch-Site": "cross-site" },
    });
    expect((await listMessages(crossSiteListReq)).status).toBe(403);

    const listReq = new Request("http://localhost:3000/api/admin/messages", {
      method: "GET",
      headers: { Host: "localhost:3000" },
    });
    expect((await listMessages(listReq)).status).toBe(401);

    const delReq = new Request("http://localhost:3000/api/admin/messages/msg-1234", {
      method: "DELETE",
      headers: {
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
    });
    expect(
      (await deleteMessage(delReq, { params: Promise.resolve({ id: "msg-1234" }) })).status
    ).toBe(401);

    const evilDelReq = new Request("http://localhost:3000/api/admin/messages/msg-1234", {
      method: "DELETE",
      headers: {
        Origin: "https://attacker.example",
        Host: "localhost:3000",
      },
    });
    expect(
      (await deleteMessage(evilDelReq, { params: Promise.resolve({ id: "msg-1234" }) }))
        .status
    ).toBe(403);
  });

  it("blocks cross-origin CSRF and Host Header Injection attempts with 403", async () => {
    const evilReq = new Request("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "https://attacker.example",
        Host: "localhost:3000",
      },
      body: JSON.stringify({}),
    });

    expect(verifySameOrigin(evilReq)).toBe(false);
    const res = await createProject(evilReq);
    expect(res.status).toBe(403);

    const hostSpoofReq = new Request("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "https://evil.example",
        "X-Forwarded-Host": "evil.example@localhost:3000",
      },
      body: JSON.stringify({}),
    });
    expect(verifySameOrigin(hostSpoofReq)).toBe(false);
  });
});
