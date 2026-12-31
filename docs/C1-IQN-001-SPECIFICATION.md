# C1-IQN-001 — Hybrid Quantum Information Network

**Version:** 1.0.0 baseline. **Status:** proposed reference implementation; not production-certified.  
**Topology:** mesh. **Execution:** classical and quantum, with simulator and physical-hardware adapters in parallel. **Authority:** human approval.

## 1. Architecture

Six separated boundaries:
1. Classical control plane: identity, routing, policy, telemetry and audit.
2. Quantum resource plane: backend discovery, job submission, measurement and entanglement-resource lifecycle.
3. QUSL: transport adaptation and message framing.
4. VIREÁX: policy-limited orchestration.
5. C1-CRYPTO: injected cryptographic services.
6. QUANTIME: causal event ordering and duration evidence.

Classical control is the coordination substrate. Quantum operations are bounded jobs, not an assumed replacement for classical networking.

## 2. Graph and routing

Model the network as a directed labelled graph G=(V,E). Nodes have IDs, roles, trust domains, capabilities and health states. Links declare classical and quantum availability and optional measured metrics.

For mode m in {classical, quantum, hybrid}, edge cost is infinity when the requested transport is unavailable; otherwise cost is latency L plus alpha times loss probability P. The reference baseline uses alpha=1000 and requires deployment calibration/versioning. Hybrid means either transport can carry an edge; it does not imply teleportation or automatic protocol conversion.

The selected route minimizes the sum of valid edge costs. No path is returned if no valid path exists.

## 3. Quantum state mathematics

A state is a density operator rho on finite-dimensional Hilbert space H. Validity requires Hermiticity rho=rho†, positive semidefiniteness and unit trace Tr(rho)=1. Quantum channels are completely positive trace-preserving maps. Measurements yield probabilistic outcomes.

The current validator checks matrix shape, finite entries, Hermiticity and trace only. It does NOT prove positive semidefiniteness for arbitrary dimension. A backend adapter must provide a sound positivity check or documented trusted native representation. This is an explicit limitation.

## 4. Backend contract

Backend capabilities identify simulator or hardware, qubit limit, reset, measurement, entanglement support and availability. Hardware enrollment requires operator identity, device identifier, calibration provenance, supported operations and access policy.

Every job result must identify backend kind and ID, software/firmware, calibration reference, job ID, timestamps, result digest and validation status. Simulator and hardware evidence remain distinct.

## 5. QUSL message contract

An envelope includes protocol/message IDs, source/destination, requested route mode, payload digest, causal stamp and authorization reference, plus optional signature. Transport must authenticate peers and bind authenticated identity to declared source. A source field is not identity proof. Enforce size/rate limits, schema validation and replay protection.

## 6. C1-CRYPTO

Target profile: SHA3-256 content digests and ML-DSA-65 signatures where selected provider/deployment supports them. Cryptographic operations are injected; application code must not implement primitives. Algorithm IDs, key IDs, rotation state and verification results are explicit.

No production security claim until key generation, custody, backup, rotation, revocation, compromise recovery, constant-time behavior and interoperability are reviewed. Quantum networking does not automatically make classical cryptography quantum-safe.

## 7. VIREÁX and human authority

VIREÁX may propose routes, jobs and remediation through capability-limited interfaces. It may not approve its own privileged request, alter trust roots, enroll production hardware, publish evidence or override a human denial.

The reference policy is default-deny. Privileged actions require human approval bound in production to authenticated approver, exact scope, expiry, policy version and immutable audit event. Current reference code checks only that an approval reference exists; a production adapter must cryptographically verify it.

## 8. QUANTIME

Causal order and physical duration are different observables. Event parent links define a happens-before relation; logical counters can preserve ordering but cannot determine elapsed physical time.

Duration estimates must contain value, unit, uncertainty, measurement method and clock/calibration provenance. QUANTIME internal-observer reconstructions remain ESTIMATED until validated against preregistered independent measurements. A logical tick must never be labelled a second.

## 9. Audit

Events are appended to a hash-linked ledger using deterministic, versioned canonicalization. A digest chain makes modifications detectable relative to a trusted checkpoint; it does not prevent deletion, forks or key compromise. Production needs signed checkpoints, independent witnesses, replication and retention controls.

## 10. Deployment and acceptance

Proposed service ports: QUSL router 8700 and VIREÁX orchestrator 8710. These are configuration suggestions, not deployed listeners. Backend workers must be isolated from untrusted clients; secrets must not enter source control.

Operational labels: LIVE, STALE, UNAVAILABLE, SIMULATED, ESTIMATED, PARTIAL, INVALID.

Release acceptance requires typecheck/tests, schema validation, replay and malformed-envelope tests, provider-backed crypto/key lifecycle tests, simulator conformance, hardware evidence, threat review, runbooks and incident response. Unit tests alone are insufficient for production certification.
