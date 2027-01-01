import { describe, expect, it } from "vitest";
import { HumanAuthorityPolicy } from "../src/authorization.js";
import {
  activateNode, registerNode,
  type RegisteredNode, type NodeProfile,
  type NodeActivationRegistry, type NodeActivationChecker
} from "../src/node-registration.js";
import { findRoute } from "../src/routing.js";
import type { NetworkLink, NetworkNode } from "../src/types.js";

const profile: NodeProfile = {
  schemaVersion: "1.0.0",
  node: {
    id: "iqn-node-001",
    displayName: "IQN Bootstrap Node 001",
    role: "gateway",
    trustDomain: "civilisation.one",
    capabilities: ["classical-control", "message-routing"],
    status: "active",
    environment: "development",
    transports: {
      classical: { enabled: true, listenHost: "127.0.0.1", listenPort: 8700, tlsRequired: true },
      quantum: { enabled: false, reason: "No backend enrolled" }
    },
    backends: [],
    authority: { mode: "human", registrationRequiresApproval: true, policyVersion: "policy-v1" },
    security: {
      identityProvider: "C1-CRYPTO", signatureProfile: "ML-DSA-65", digestProfile: "SHA3-256",
      privateKeysInConfig: false, requireAuthenticatedPeers: true, replayProtectionRequired: true
    },
    quantime: { causalEventsEnabled: true, physicalDurationClaimsEnabled: false, durationEvidenceRequired: true }
  }
};
const passed = {
  mutualTls: true, health: true, replayProtection: true,
  authorization: true, auditIntegrity: true
};

async function setup(actions = ["register-node", "activate-node"]) {
  const store = new Map<string, RegisteredNode>();
  const registry: NodeActivationRegistry & {
    register(node: RegisteredNode): Promise<{ registrationId: string }>;
  } = {
    async register(node) { store.set(node.id, { ...node }); return { registrationId: "reg-1" }; },
    async get(id) { const n = store.get(id); return n ? { ...n } : undefined; },
    async compareAndSetStatus(id, expected, next) {
      const n = store.get(id);
      if (!n || n.status !== expected) return false;
      store.set(id, { ...n, status: next });
      return true;
    }
  };
  const policy = new HumanAuthorityPolicy("v1", new Set(actions));
  expect(await registerNode(profile, "registration-approval", policy, registry))
    .toEqual({ registered: true, registrationId: "reg-1" });
  const checker: NodeActivationChecker = { async check() { return { ...passed }; } };
  return { store, registry, policy, checker, id: profile.node.id };
}

describe("node lifecycle", () => {
  it("registers as pending and activates only after approval and checks", async () => {
    const t = await setup();
    expect(t.store.get(t.id)?.status).toBe("pending-activation");
    expect(await activateNode(t.id, undefined, t.policy, t.registry, t.checker))
      .toEqual({ activated: false, reason: "human-approval-required" });
    expect(t.store.get(t.id)?.status).toBe("pending-activation");
    expect(await activateNode(t.id, "activation-approval", t.policy, t.registry, t.checker))
      .toEqual({ activated: true });
    expect(t.store.get(t.id)?.status).toBe("active");
  });

  it("requires activation to be allowlisted", async () => {
    const t = await setup(["register-node"]);
    expect(await activateNode(t.id, "approval", t.policy, t.registry, t.checker))
      .toEqual({ activated: false, reason: "action-not-allowlisted" });
    expect(t.store.get(t.id)?.status).toBe("pending-activation");
  });

  it.each(Object.keys(passed) as (keyof typeof passed)[])(
    "stays pending when %s fails", async name => {
      const t = await setup();
      const checker = { async check() { return { ...passed, [name]: false }; } };
      expect(await activateNode(t.id, "approval", t.policy, t.registry, checker))
        .toEqual({ activated: false, reason: "activation-checks-failed:" + name });
      expect(t.store.get(t.id)?.status).toBe("pending-activation");
    }
  );

  it("does not override quarantine during or after checks", async () => {
    const t = await setup();
    const checker = { async check() {
      t.store.set(t.id, { ...t.store.get(t.id)!, status: "quarantined" });
      return { ...passed };
    } };
    expect(await activateNode(t.id, "approval", t.policy, t.registry, checker))
      .toEqual({ activated: false, reason: "node-status-changed" });
    expect(await activateNode(t.id, "approval", t.policy, t.registry, t.checker))
      .toEqual({ activated: false, reason: "node-not-pending-activation" });
    expect(t.store.get(t.id)?.status).toBe("quarantined");
  });

  it("stays pending if the checker throws", async () => {
    const t = await setup();
    await expect(activateNode(t.id, "approval", t.policy, t.registry, {
      async check() { throw new Error("checker unavailable"); }
    })).rejects.toThrow("checker unavailable");
    expect(t.store.get(t.id)?.status).toBe("pending-activation");
  });

  it("does not activate a missing node", async () => {
    const t = await setup();
    expect(await activateNode("missing-node", "approval", t.policy, t.registry, t.checker))
      .toEqual({ activated: false, reason: "node-not-found" });
  });
});

describe("routing by node status", () => {
  const node = (id: string, status: NetworkNode["status"] = "active"): NetworkNode =>
    ({ id, role: "router", trustDomain: "test", capabilities: [], status });
  const link = (from: string, to: string, latencyMs: number): NetworkLink =>
    ({ from, to, classicalAvailable: true, quantumAvailable: false, latencyMs });
  const direct = [link("a", "b", 1), link("b", "c", 1)];
  const alternate = [...direct, link("a", "d", 3), link("d", "c", 3)];

  it.each(["pending-activation", "offline", "quarantined"] as const)(
    "excludes %s nodes", status => {
      const nodes = [node("a"), node("b", status), node("c"), node("d")];
      expect(findRoute(nodes, direct, "a", "c", "classical")).toBeNull();
      expect(findRoute(nodes, alternate, "a", "c", "classical")?.nodes).toEqual(["a", "d", "c"]);
      expect(findRoute(nodes, direct, "b", "c", "classical")).toBeNull();
      expect(findRoute(nodes, direct, "a", "b", "classical")).toBeNull();
      expect(findRoute(nodes, direct, "b", "b", "classical")).toBeNull();
    }
  );

  it("keeps degraded nodes eligible", () => {
    expect(findRoute([node("a"), node("b", "degraded"), node("c")], direct, "a", "c", "classical")?.nodes)
      .toEqual(["a", "b", "c"]);
  });

  it("excludes a duplicated node ID if one copy is quarantined", () => {
    const nodes = [node("a"), node("b"), node("c"), node("b", "quarantined")];
    expect(findRoute(nodes, direct, "a", "c", "classical")).toBeNull();
  });

  it("does not traverse a link to a node absent from the eligible registry set", () => {
    expect(findRoute([node("a"), node("c")], [link("a", "ghost", 1), link("ghost", "c", 1)],
      "a", "c", "classical")).toBeNull();
  });
});
