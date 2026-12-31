# C1-IQN-001 Threat Model

## Assets
Identity and authorization credentials; messages; quantum job inputs/outputs; device credentials; calibration records; audit history; trust roots; timing evidence.

## Adversaries
Unauthenticated clients, compromised nodes, malicious/misconfigured backends, compromised agents, excessive-privilege insiders, replay/injection attackers and actors delaying, dropping or reordering traffic.

| Threat | Impact | Required control |
|---|---|---|
| Spoofed node | Impersonation | Mutual authentication; bind principal to envelope source |
| Replay | Duplicate jobs/approvals | Nonces, expiry, idempotency keys and replay cache |
| Unauthorized job | Abuse or disclosure | Capability checks, quotas and human approval |
| Malicious backend result | False evidence | Provenance, independent validation and signed records |
| State leakage | Disclosure | Minimize export, encrypt and scope handles |
| Timing manipulation | Invalid QUANTIME claims | Independent clock provenance, uncertainty, preregistration |
| Ledger rewrite/fork | Audit compromise | Signed checkpoints, witnesses and replicated storage |
| Agent escalation | Unauthorized action | Capability-limited identities and default deny |
| Supply-chain compromise | Runtime compromise | Lockfiles, dependency review and reproducible builds |
| Denial of service | Availability loss | Rate limits, quotas, circuit breakers and isolation |

## Trust assumptions
Classical control is not inherently trusted. Simulator output is not physical-device evidence. Vendor claims do not replace calibration evidence. A digest chain does not ensure availability or prevent forks. Human approval is valid only when authenticated and bound to the exact action.

## Security invariants
1. No privileged action without allowlist and valid human approval.
2. No route through an edge lacking required transport.
3. No backend job above advertised capacity.
4. No simulator result represented as hardware evidence.
5. No physical duration inferred solely from logical counters.
6. No production crypto claim without selected provider and reviewed key lifecycle.

## Known gaps
Authenticated transport, replay protection, signature verification, full PSD validation, durable ledger replication, physical hardware adapters and a QUANTIME estimator are not implemented in this reference baseline.
