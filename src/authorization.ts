import type { AuthorizationDecision } from "./types.js";
export interface AuthorizationRequest {
  actor: string; action: string; resource: string; requiresHumanApproval: boolean; humanApprovalRef?: string;
}
export interface PolicyEngine { evaluate(request: AuthorizationRequest): Promise<AuthorizationDecision> }

/** Default-deny reference policy. Production adapters must cryptographically verify scoped approvals. */
export class HumanAuthorityPolicy implements PolicyEngine {
  constructor(private readonly policyVersion: string, private readonly allowedActions: ReadonlySet<string>) {}
  async evaluate(request: AuthorizationRequest): Promise<AuthorizationDecision> {
    if (!request.actor || !request.action || !request.resource)
      return { allowed: false, reason: "malformed-request", policyVersion: this.policyVersion };
    if (!this.allowedActions.has(request.action))
      return { allowed: false, reason: "action-not-allowlisted", policyVersion: this.policyVersion };
    if (request.requiresHumanApproval && !request.humanApprovalRef?.trim())
      return { allowed: false, reason: "human-approval-required", policyVersion: this.policyVersion };
    return { allowed: true, reason: "policy-allow", policyVersion: this.policyVersion,
      ...(request.humanApprovalRef ? { approvalRef: request.humanApprovalRef } : {}) };
  }
}
