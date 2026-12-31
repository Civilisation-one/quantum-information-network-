# Integration Contracts

## QUSL
Consumes/emits MessageEnvelope<T>. Enforce protocol version, message-ID uniqueness, authenticated source binding, destination authorization, payload digest, causal metadata, size limits and replay policy.

## VIREÁX
Calls PolicyEngine.evaluate before action. Agent identity is not human authority. Production approval references must be cryptographically verified and scoped to exact operation and parameters.

## C1-CRYPTO
Inject digest/signature provider. The reference DigestProvider is intentionally minimal. Production provider must expose algorithm ID, key ID, signature creation/verification, key status, rotation and revocation. An unkeyed digest is not authentication.

## QUANTIME
Every event carries a causal stamp. Physical duration is optional and must include value, unit, uncertainty and method, with measurement source and calibration provenance.

## Quantum backend adapter
Reports capabilities/status, validates requests, returns immutable job IDs and emits result provenance. Backend outputs are untrusted until checked. Simulator/hardware kind is mandatory.

## Versioning
Breaking changes to envelope fields, routing semantics, crypto profile or authority rules require a major protocol version. Additive optional fields may use a minor version. Event schemas and policies are versioned.
