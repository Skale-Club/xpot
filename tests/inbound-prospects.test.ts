import "express-async-errors";
import type { Server } from "node:http";
import express from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createInboundRouter } from "../server/routes/xpot/inbound.js";

const { storage, organizationIdForRep } = vi.hoisted(() => ({
  storage: {
    getXphereIntegrationByInboundKey: vi.fn(),
    getSalesRepByUserId: vi.fn(),
    getSalesLeadByXphereRef: vi.fn(),
    createSalesLead: vi.fn(),
    createSalesLeadLocation: vi.fn(),
  },
  organizationIdForRep: vi.fn(),
}));

vi.mock("../server/storage.js", () => ({ storage }));
vi.mock("../server/organizations/service.js", () => ({ organizationIdForRep }));
vi.mock("../server/db.js", () => ({ db: {} }));
vi.mock("../server/tasks/service.js", () => ({ createTask: vi.fn(), updateTask: vi.fn(), TaskServiceError: Error }));

const tenants = {
  "synthetic-bearer-a": { userId: "alpha", repId: 11, organizationId: 42 },
  "synthetic-bearer-b": { userId: "beta", repId: 22, organizationId: 84 },
};
const [alpha, beta] = Object.keys(tenants) as Array<keyof typeof tenants>;

const prospect = { name: "Example Coffee", xphereId: "coffee", xphereKind: "account" };
let server: Server;
let endpoint: string;

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/xpot", createInboundRouter());
  server = await new Promise<Server>((resolve, reject) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    listener.once("error", reject);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP address");
  endpoint = `http://127.0.0.1:${address.port}/api/xpot/inbound/prospects`;
});

afterAll(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  vi.resetAllMocks();
  storage.getXphereIntegrationByInboundKey.mockImplementation(async (key: string) => {
    const tenant = tenants[key as keyof typeof tenants];
    return tenant && { userId: tenant.userId, isEnabled: true };
  });
  storage.getSalesRepByUserId.mockImplementation(async (userId: string) => {
    const tenant = Object.values(tenants).find((item) => item.userId === userId);
    return tenant && { id: tenant.repId, isActive: true };
  });
  organizationIdForRep.mockImplementation(async (repId: number) => {
    const tenant = Object.values(tenants).find((item) => item.repId === repId);
    if (!tenant) throw new Error(`Unexpected rep ${repId}`);
    return tenant.organizationId;
  });
  storage.createSalesLead.mockResolvedValue({ id: 7 });
});

async function push(leads: unknown[], bearer?: string) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: JSON.stringify({ leads }),
  });
  return { status: response.status, body: await response.json() };
}

describe("Xphere inbound prospects", () => {
  it.each([undefined, "unrecognized-test-key"])("rejects missing or invalid credentials before resolving an organization or writing", async (bearer) => {
    expect(await push([prospect], bearer)).toEqual({ status: 401, body: { error: "Unauthorized" } });
    expect(storage.getSalesRepByUserId).not.toHaveBeenCalled();
    expect(organizationIdForRep).not.toHaveBeenCalled();
    expect(storage.createSalesLead).not.toHaveBeenCalled();
    expect(storage.createSalesLeadLocation).not.toHaveBeenCalled();
  });

  it("uses the authenticated rep and active organization for every new prospect in a batch", async () => {
    const leads = [
      { ...prospect, address: " 1 Example St ", ownerRepId: 22, organizationId: 84 },
      { ...prospect, xphereId: "tea" },
    ];
    expect(await push(leads, alpha)).toEqual({ status: 200, body: { sent: 2, skipped: 0 } });
    expect(organizationIdForRep).toHaveBeenCalledExactlyOnceWith(11);
    expect(storage.createSalesLead).toHaveBeenNthCalledWith(1, expect.objectContaining({ organizationId: 42, ownerRepId: 11, xphereRef: "account:coffee", name: prospect.name }));
    expect(storage.createSalesLead).toHaveBeenNthCalledWith(2, expect.objectContaining({ organizationId: 42, ownerRepId: 11, xphereRef: "account:tea" }));
    expect(storage.createSalesLeadLocation).toHaveBeenCalledExactlyOnceWith({ leadId: 7, label: "Main", addressLine1: "1 Example St", isPrimary: true });
  });

  it("resolves a separate owner and organization for another tenant", async () => {
    expect(await push([prospect], alpha)).toEqual({ status: 200, body: { sent: 1, skipped: 0 } });
    expect(await push([{ ...prospect, xphereId: "bakery" }], beta)).toEqual({ status: 200, body: { sent: 1, skipped: 0 } });
    expect(organizationIdForRep.mock.calls).toEqual([[11], [22]]);
    expect(storage.createSalesLead).toHaveBeenNthCalledWith(2, expect.objectContaining({ organizationId: 84, ownerRepId: 22, xphereRef: "account:bakery" }));
  });

  it("skips duplicate deliveries without resolving an organization or creating another lead", async () => {
    storage.getSalesLeadByXphereRef.mockResolvedValue({ id: 7, ownerRepId: 11, organizationId: 42 });
    expect(await push([prospect], alpha)).toEqual({ status: 200, body: { sent: 0, skipped: 1 } });
    expect(storage.getSalesLeadByXphereRef).toHaveBeenCalledExactlyOnceWith("account:coffee");
    expect(organizationIdForRep).not.toHaveBeenCalled();
    expect(storage.createSalesLead).not.toHaveBeenCalled();
  });
});
