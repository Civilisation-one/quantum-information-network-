import type { NetworkNode, NodeId } from "./types.js";
import type { PolicyEngine } from "./authorization.js";

export interface NodeProfile {
  schemaVersion: string;
  node: NetworkNode & {
    displayName: string;
    environment: "development" | "staging" | "production";
    transports: {
      classical: { enabled: boolean; listenHost: string; listenPort: number; tlsRequired: boolean };
      quantum: { enabled: boolean; reason?: string };
    };
    backends: readonly string[];
    authority: { mode: "human"; registrationRequiresApproval: boolean; policyVersion: string };
    security: {
      identityProvider: string; signatureProfile: string; digestProfile: string;
      privateKeysInConfig: false; requireAuthenticatedPeers: boolean; replayProtectionRequired: boolean;
    };
    quantime: { causalEventsEnabled: boolean; physicalDurationClaimsEnabled: boolean; durationEvidenceRequired: boolean };
  };
}

export interface RegisteredNode extends NetworkNode {
  displayName: string;
  environment: string;
}

export interface NodeRegistry {
  register(node: RegisteredNode): Promise<{ registrationId: string }>;
}

export type NodeRegistrationResult =
  | { registered: true; registrationId: string }
  | { registered: false; reason: string };

export function validateNodeProfile(profile: NodeProfile): string[] {
  const errors: string[] = [];
  const n = profile.node;
  if (profile.schemaVersion !== "1.0.0") errors.push("unsupported-schema-version");
  if (!n.id.trim()) errors.push("node-id-required");
  if (!n.displayName.trim()) errors.push("display-name-required");
  if (!n.trustDomain.trim()) errors.push("trust-domain-required");
  if (!n.capabilities.length) errors.push("at-least-one-capability-required");
  if (!Number.isInteger(n.transports.classical.listenPort) || n.transports.classical.listenPort < 1 || n.transports.classical.listenPort > 65535)
    errors.push("invalid-classical-listen-port");
  if (n.transports.classical.enabled && n.transports.classical.tlsRequired !== true)
    errors.push("classical-transport-must-require-tls");
  if (n.security.privateKeysInConfig !== false) errors.push("private-keys-must-not-be-in-config");
  if (!n.security.requireAuthenticatedPeers) errors.push("authenticated-peers-required");
  if (!n.security.replayProtectionRequired) errors.push("replay-protection-required");
  if (n.authority.mode !== "human" || !n.authority.registrationRequiresApproval)
    errors.push("human-approval-required-for-registration");
  if (n.quantime.physicalDurationClaimsEnabled && !n.quantime.durationEvidenceRequired)
    errors.push("duration-evidence-required");
  if (n.transports.quantum.enabled && n.backends.length === 0)
    errors.push("quantum-transport-requires-enrolled-backend");
  return errors;
}

/** Registers a node as pending. Registration does not grant network participation. */
export async function registerNode(
  profile: NodeProfile,
  approvalRef: string | undefined,
  policy: PolicyEngine,
  registry: NodeRegistry
): Promise<NodeRegistrationResult> {
  const errors = validateNodeProfile(profile);
  if (errors.length) return { registered: false, reason: errors.join(",") };

  const decision = await policy.evaluate({
    actor: "node-bootstrap",
    action: "register-node",
    resource: profile.node.id,
    requiresHumanApproval: true,
    ...(approvalRef ? { humanApprovalRef: approvalRef } : {})
  });
  if (!decision.allowed) return { registered: false, reason: decision.reason };

  const result = await registry.register({
    id: profile.node.id,
    displayName: profile.node.displayName,
    role: profile.node.role,
    trustDomain: profile.node.trustDomain,
    capabilities: [...profile.node.capabilities],
    status: "pending-activation",
    environment: profile.node.environment
  });
  return { registered: true, registrationId: result.registrationId };
}

export interface NodeActivationRegistry {
  get(id: NodeId): Promise<RegisteredNode | undefined>;
  /** Must atomically update only when current status still equals expected. */
  compareAndSetStatus(id: NodeId, expected: "pending-activation", next: "active"): Promise<boolean>;
}

export interface NodeActivationChecker {
  /** Checks must use trusted observations, never assertions supplied by the node. */
  check(node: RegisteredNode): Promise<{
    mutualTls: boolean;
    health: boolean;
    replayProtection: boolean;
    authorization: boolean;
    auditIntegrity: boolean;
  }>;
}

export type NodeActivationResult =
  | { activated: true }
  | { activated: false; reason: string };

const requiredChecks = ["mutualTls", "health", "replayProtection", "authorization", "auditIntegrity"] as const;

/**
 * Reference activation contract. The approval reference is only presence-checked
 * by the reference policy; production must cryptographically verify its scope,
 * signer, expiry, revocation state and binding to the exact profile digest.
 */
export async function activateNode(
  id: NodeId,
  approvalRef: string | undefined,
  policy: PolicyEngine,
  registry: NodeActivationRegistry,
  checker: NodeActivationChecker
): Promise<NodeActivationResult> {
  if (!approvalRef?.trim()) return { activated: false, reason: "human-approval-required" };
  const node = await registry.get(id);
  if (!node) return { activated: false, reason: "node-not-found" };
  if (node.status !== "pending-activation") return { activated: false, reason: "node-not-pending-activation" };

  const decision = await policy.evaluate({
    actor: "node-bootstrap",
    action: "activate-node",
    resource: id,
    requiresHumanApproval: true,
    humanApprovalRef: approvalRef
  });
  if (!decision.allowed) return { activated: false, reason: decision.reason };

  const checks = await checker.check({ ...node, capabilities: [...node.capabilities] });
  const failed = requiredChecks.filter(name => checks?.[name] !== true);
  if (failed.length) return { activated: false, reason: "activation-checks-failed:" + failed.join(",") };

  const changed = await registry.compareAndSetStatus(id, "pending-activation", "active");
  return changed ? { activated: true } : { activated: false, reason: "node-status-changed" };
}
