import { describe, expect, it } from "vitest";
import { HumanAuthorityPolicy } from "../src/authorization.js";
import { validateDensityMatrix, validateBackendRequest } from "../src/quantum.js";
import { findRoute } from "../src/routing.js";
import type { BackendCapabilities, NetworkLink, NetworkNode } from "../src/types.js";

describe("quantum validation", () => {
  it("accepts normalized |0> density matrix", () => {
    expect(validateDensityMatrix({ dimension: 2, entries: [
      [{ re: 1, im: 0 }, { re: 0, im: 0 }], [{ re: 0, im: 0 }, { re: 0, im: 0 }]
    ] })).toBe(true);
  });
  it("rejects non-unit trace and non-Hermitian matrices", () => {
    expect(validateDensityMatrix({ dimension: 2, entries: [
      [{ re: 0.8, im: 0 }, { re: 0, im: 0 }], [{ re: 0, im: 0 }, { re: 0.1, im: 0 }]
    ] })).toBe(false);
    expect(validateDensityMatrix({ dimension: 2, entries: [
      [{ re: 0.5, im: 0 }, { re: 0.2, im: 0 }], [{ re: 0.1, im: 0 }, { re: 0.5, im: 0 }]
    ] })).toBe(false);
  });
  it("rejects requests beyond backend capacity", () => {
    const backend: BackendCapabilities = { backendId: "sim-1", kind: "simulator", qubitLimit: 8,
      supportsReset: true, supportsMeasurement: true, supportsEntanglement: true, status: "available" };
    expect(validateBackendRequest(backend, 9)).toEqual({ ok: false, reason: "qubit-limit-exceeded" });
  });
});
describe("mesh routing", () => {
  const nodes: NetworkNode[] = ["a", "b", "c"].map(id => ({
    id, role: "router", trustDomain: "test", capabilities: [], status: "active"
  }));
  const links: NetworkLink[] = [
    { from: "a", to: "b", classicalAvailable: true, quantumAvailable: false, latencyMs: 2 },
    { from: "b", to: "c", classicalAvailable: true, quantumAvailable: true, latencyMs: 3 }
  ];
  it("finds a classical route", () => expect(findRoute(nodes, links, "a", "c", "classical")?.nodes).toEqual(["a", "b", "c"]));
  it("does not invent a quantum route", () => expect(findRoute(nodes, links, "a", "c", "quantum")).toBeNull());
});
describe("human authority", () => {
  it("fails closed without approval", async () => {
    const policy = new HumanAuthorityPolicy("v1", new Set(["publish"]));
    await expect(policy.evaluate({ actor: "agent", action: "publish", resource: "claim:1",
      requiresHumanApproval: true })).resolves.toMatchObject({ allowed: false, reason: "human-approval-required" });
  });
  it("allows allowlisted operation with approval reference", async () => {
    const policy = new HumanAuthorityPolicy("v1", new Set(["publish"]));
    await expect(policy.evaluate({ actor: "human", action: "publish", resource: "claim:1",
      requiresHumanApproval: true, humanApprovalRef: "approval-123" }))
      .resolves.toMatchObject({ allowed: true, approvalRef: "approval-123" });
  });
});
