import { describe, expect, it, vi } from "vitest";
import { HumanAuthorityPolicy } from "../src/authorization.js";
import { registerNode, validateNodeProfile, type NodeProfile, type NodeRegistry } from "../src/node-registration.js";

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

describe("IQN node bootstrap", () => {
  it("accepts the secure development profile", () => expect(validateNodeProfile(profile)).toEqual([]));

  it("does not register without human approval", async () => {
    const register = vi.fn().mockResolvedValue({ registrationId: "reg-1" });
    const registry: NodeRegistry = { register };
    const policy = new HumanAuthorityPolicy("policy-v1", new Set(["register-node"]));
    const result = await registerNode(profile, undefined, policy, registry);
    expect(result).toEqual({ registered: false, reason: "human-approval-required" });
    expect(register).not.toHaveBeenCalled();
  });

  it("registers after allowlisted human approval", async () => {
    const register = vi.fn().mockResolvedValue({ registrationId: "reg-001" });
    const registry: NodeRegistry = { register };
    const policy = new HumanAuthorityPolicy("policy-v1", new Set(["register-node"]));
    const result = await registerNode(profile, "approval-ref-001", policy, registry);
    expect(result).toEqual({ registered: true, registrationId: "reg-001" });
    expect(register).toHaveBeenCalledOnce();
  });

  it("rejects quantum transport without a backend", () => {
    const invalid = {
      ...profile,
      node: { ...profile.node, transports: { ...profile.node.transports, quantum: { enabled: true } } }
    } as NodeProfile;
    expect(validateNodeProfile(invalid)).toContain("quantum-transport-requires-enrolled-backend");
  });
});
