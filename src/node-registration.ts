import type { NetworkNode } from "./types.js";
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

export interface NodeRegistry {
  register(node: NetworkNode & { displayName: string; environment: string }): Promise<{ registrationId: string }>;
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

/**
 * Registers a node only after profile validation and a policy decision.
 * This is a control-plane contract; it does not bind sockets or start a daemon.
 */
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
    capabilities: profile.node.capabilities,
    status: "active",
    environment: profile.node.environment
  });
  return { registered: true, registrationId: result.registrationId };
}
