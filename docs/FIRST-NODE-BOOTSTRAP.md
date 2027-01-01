# First IQN Node — Bootstrap Record

## Node identity
- Node ID: `iqn-node-001`
- Display name: Civilisation.One IQN Bootstrap Node 001
- Role: gateway
- Trust domain: `civilisation.one`
- Environment: development
- Initial state: unregistered

## Initial capability boundary
Enabled in the profile: classical control, message routing, audit writes and quantum-backend discovery.

Not enabled: quantum transport. No simulator or physical device has been enrolled. Do not mark this node as quantum-capable until an adapter passes conformance and an operator approves enrollment.

## Network binding
The profile proposes loopback-only classical binding at `127.0.0.1:8700`. TLS is mandatory when the listener is activated. This is intentionally not exposed to the public internet. The VIREÁX orchestrator port `8710` is not enabled by this node profile.

## Identity and secrets
Node identity must be issued by the C1-CRYPTO integration. The JSON profile contains no private keys, tokens or passwords. Provision secrets through the deployment secret manager or hardware-backed key custody. Do not commit credentials to Git.

## Registration and activation lifecycle
1. Validate the node profile against the schema and local policy.
2. Provision a unique node identity and key material using the approved C1-CRYPTO provider.
3. Obtain a human approval bound to node ID, profile digest, environment and expiry.
4. Authenticate the bootstrap operator and verify the approval cryptographically.
5. Register the node in the authoritative node registry as `pending-activation`.
6. Establish mutually authenticated classical transport.
7. Run health, replay, authorization and audit-integrity checks using trusted observations.
8. Activate only after a separately allowlisted `activate-node` decision and all required checks pass.
9. Enroll a simulator or physical quantum backend separately; require device/calibration evidence for hardware.

## Reference lifecycle contract
`registerNode` stores an approved node as `pending-activation`. `activateNode` requires approval for `activate-node`, then runs mutual-TLS, health, replay, authorization and audit-integrity checks through an injected checker. Only then does the registry move the node to `active` using compare-and-set semantics.

Routing excludes `pending-activation`, offline and quarantined nodes. Degraded nodes remain eligible. Quarantined and offline nodes cannot be reactivated by the activation function; recovery requires a separate authorized transition.

The caller must supply production implementations of the checker and atomic registry update. The reference policy checks only for the presence of an approval reference. Production must verify the approval signature, approver identity, action/resource scope, expiry, revocation state and profile digest. Registry writes must be audited and bind to a profile/version digest.

## Current implementation boundary
The repository contains control-plane contracts and tests. The contracts do not create a process, bind a socket, issue certificates, provision keys, or contact a live registry. No production cryptographic approval verifier or production security checker is supplied by this reference implementation.

## Activation checklist
- [ ] Deployment host selected and hardened
- [ ] Node ID reserved in authoritative registry
- [ ] C1-CRYPTO provider configured; keys held outside repository
- [ ] Human approval token cryptographically verified
- [ ] Approval bound to node ID, profile digest, environment, action and expiry
- [ ] TLS certificates provisioned
- [ ] Firewall and service identity configured
- [ ] Registry registration completed as pending
- [ ] Health and security tests passed
- [ ] Activation transition audited atomically
- [ ] Backend enrollment separately approved
