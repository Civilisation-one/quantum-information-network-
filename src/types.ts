export type NodeId = string;
export type EventId = string;
export type BackendId = string;
export type RouteMode = "classical" | "quantum" | "hybrid";
export type BackendKind = "simulator" | "hardware";

export interface NetworkNode {
  id: NodeId;
  role: "router" | "quantum-endpoint" | "gateway" | "observer";
  trustDomain: string;
  capabilities: readonly string[];
  status: "pending-activation" | "active" | "degraded" | "offline" | "quarantined";
}
export interface NetworkLink {
  from: NodeId; to: NodeId;
  classicalAvailable: boolean; quantumAvailable: boolean;
  latencyMs?: number; lossProbability?: number; capacityBitsPerSecond?: number;
}
export interface CausalStamp {
  eventId: EventId; logicalCounter: number; parents: readonly EventId[];
  observedAt?: string;
  durationEstimate?: { value: number; unit: "ns" | "us" | "ms" | "s"; uncertainty: number; method: string };
}
export interface MessageEnvelope<T = unknown> {
  protocol: "C1-IQN-001"; messageId: string; source: NodeId; destination: NodeId;
  mode: RouteMode; createdAt: string; payload: T; payloadDigest: string;
  causal: CausalStamp; authorizationRef: string; signature?: string;
}
export interface QuantumStateDescriptor {
  backendId: BackendId; qubitCount: number;
  representation: "statevector" | "density-matrix" | "device-native";
  stateDigest: string; calibrationRef?: string;
}
export interface BackendCapabilities {
  backendId: BackendId; kind: BackendKind; qubitLimit: number;
  supportsReset: boolean; supportsMeasurement: boolean; supportsEntanglement: boolean;
  status: "available" | "busy" | "offline" | "unverified";
}
export interface AuthorizationDecision {
  allowed: boolean; reason: string; policyVersion: string;
  approverId?: string; approvalRef?: string;
}
export interface AuditEvent {
  id: EventId; type: string; actor: string; subject: string; timestamp: string;
  digest: string; previousDigest?: string; metadata: Readonly<Record<string, unknown>>;
}
