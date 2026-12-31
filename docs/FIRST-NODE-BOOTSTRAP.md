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

## Registration sequence
1. Validate the node profile against the schema and local policy.
2. Provision a unique node identity and key material using the approved C1-CRYPTO provider.
3. Obtain a human approval bound to node ID, profile digest, environment and expiry.
4. Authenticate the bootstrap operator and verify the approval cryptographically.
5. Register the node in the authoritative node registry.
6. Establish mutually authenticated classical transport.
7. Run health, replay, authorization and audit-integrity checks.
8. Enroll a simulator or physical quantum backend separately; require device/calibration evidence for hardware.
9. Mark the node active only after all required checks pass.

## Current implementation boundary
The repository contains a profile and a registration contract with tests. The contract does not create a process, bind a socket, issue certificates, provision keys, or contact a live registry. The current reference policy checks approval-reference presence only; production must verify signature, approver identity, scope, expiry and profile digest.

## Activation checklist
- [ ] Deployment host selected and hardened
- [ ] Node ID reserved in authoritative registry
- [ ] C1-CRYPTO provider configured; keys held outside repository
- [ ] Human approval token verified
- [ ] TLS certificates provisioned
- [ ] Firewall and service identity configured
- [ ] Registry registration completed
- [ ] Health and security tests passed
- [ ] Backend enrollment separately approved
