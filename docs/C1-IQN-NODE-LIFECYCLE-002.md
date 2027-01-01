# C1-IQN-NODE-LIFECYCLE-002 — Secure Activation Contract

**Status:** Engineering specification / implementation target  
**Scope:** IQN node registration, human authorization, activation, routing eligibility and recovery boundaries.  
**Security authority:** Human approval remains authoritative. A policy engine may enforce a decision but cannot manufacture approval.

## 1. Objective

Separate registry registration from network participation. A newly registered node MUST enter `pending-activation`. It MUST NOT route messages, accept trusted peer traffic or advertise operational capability until an independently authorized activation transition succeeds.

This specification does not claim that the current reference implementation provides production cryptographic verification, live mutual TLS, key custody or a deployed registry.

## 2. State model

| State | Routing eligibility | Permitted entry |
|---|---:|---|
| `pending-activation` | No | Successful registration |
| `active` | Yes | Authorized activation from pending |
| `degraded` | Yes, subject to policy | Health/operations transition |
| `offline` | No | Availability/operations transition |
| `quarantined` | No | Security response |

The activation operation defined here accepts only `pending-activation` as its source state. Offline and quarantined recovery MUST use separate transitions, separate authorization scopes and explicit audit events. Degraded nodes remain routable, but deployments MAY apply additional route-cost or capability restrictions.

## 3. Human approval verification contract

An approval reference is an opaque lookup handle, not proof of authorization. A production verifier MUST resolve and cryptographically verify the approval record before the policy engine can authorize activation.

The verified approval record MUST bind at least:

- immutable approval identifier and unique nonce;
- approver identity and credential/key identifier;
- exact action: `activate-node`;
- exact resource: node ID;
- profile digest and digest algorithm;
- trust domain and deployment environment;
- policy version and issuance time;
- expiry time and revocation status.

Verification MUST reject invalid signatures, unknown or unauthorized approvers, mismatched action/resource/profile/environment, expired approvals, revoked approvals, malformed records and replayed approval identifiers/nonces. Time validation MUST use a trusted clock source and a documented skew policy.

The profile digest MUST be computed over a canonical, versioned representation. Canonicalization rules and digest algorithm identifiers MUST be fixed by the profile schema; arbitrary JSON serialization MUST NOT be treated as canonical.

## 4. Activation transaction

The production activation sequence is:

1. Load the authoritative registry record and its immutable profile/version digest.
2. Require current state `pending-activation`.
3. Resolve and cryptographically verify the approval record.
4. Confirm approval subject, action, profile digest, trust domain, environment, policy version, validity window and non-revocation.
5. Evaluate the separately allowlisted `activate-node` policy action.
6. Run trusted checks: mutual TLS, health, replay protection, authorization and audit-chain integrity.
7. Persist the check evidence and activation intent.
8. Atomically compare-and-set the record from pending to active, conditional on the same record version/profile digest and unchanged pending status.
9. Append a tamper-evident activation audit event. If the registry and audit store cannot participate in one transaction, use a durable outbox/reconciliation protocol; do not silently lose the event.
10. Return success only after the state transition and required audit persistence are confirmed.

A concurrent activation attempt MUST fail safely. A profile change, status change, approval revocation or registry-version change between verification and commit MUST invalidate the transaction.

## 5. Security checker evidence

A Boolean-only checker is adequate for a narrow test double, not production assurance. Production check results MUST carry evidence references with:

- check name and PASS/FAIL/INCONCLUSIVE result;
- verifier identity and implementation/version;
- observation timestamp and trusted time source;
- node identity and profile/registry version;
- evidence digest and digest algorithm;
- relevant certificate, policy, nonce-window or audit checkpoint references;
- bounded diagnostic code that does not disclose secrets.

The node itself MUST NOT be trusted to self-report the result of these checks. A missing, stale, malformed or unverifiable result is not PASS.

## 6. Atomic registry contract

A production registry transition MUST be equivalent to:

```text
CAS(
  node_id,
  expected_status = pending-activation,
  expected_record_version = v,
  expected_profile_digest = h,
  next_status = active
)
```

The operation MUST be linearizable for a given node identity. It MUST return conflict when any expected value differs. A process-local mutex is insufficient for a multi-instance deployment.

## 7. Routing invariants

- Only registered nodes in `active` or `degraded` states are eligible.
- Source, destination and every intermediate node MUST be eligible.
- A link MUST NOT make an unknown or excluded node reachable.
- Duplicate node IDs MUST fail closed if any record with that ID is excluded or if the registry cannot establish one authoritative record.
- Routing eligibility is not equivalent to authorization to execute a particular operation; message-level authorization remains mandatory.

## 8. Audit event requirements

Activation success and failure MUST be auditable. At minimum record:

- event type, unique event ID and trusted timestamp;
- actor and approver identifiers;
- node ID, profile digest and registry version;
- approval ID/reference and policy version;
- each security-check result and evidence digest;
- previous audit digest and current event digest;
- final decision and stable reason code.

Do not log private keys, bearer tokens, raw approval secrets or sensitive TLS material. Failure events should be retained without allowing untrusted callers to forge the actor or outcome.

## 9. Required automated tests

The implementation is not production-ready until tests cover:

1. missing, malformed, invalid-signature, expired and revoked approval;
2. wrong approver, action, node ID, profile digest, trust domain and environment;
3. replayed approval ID/nonce;
4. profile or registry version mutation during checks;
5. concurrent activation requests and compare-and-set conflict;
6. checker failure, timeout, malformed and stale evidence;
7. audit persistence failure and outbox recovery;
8. excluded intermediate/link endpoints and duplicate node IDs;
9. explicit recovery authorization for offline and quarantined nodes;
10. no state transition when any required check is not PASS.

## 10. Implementation boundary and next gate

The current branch implements the reference state transition, injected security-checker contract, compare-and-set registry interface and routing exclusion. The reference `HumanAuthorityPolicy` only checks approval-reference presence. It is not a cryptographic approval verifier.

**Production gate:** do not deploy or advertise a node as active until a C1-CRYPTO-backed approval verifier, canonical profile-digest implementation, trusted security-check adapters, durable audit mechanism and shared atomic registry are implemented and independently tested.
