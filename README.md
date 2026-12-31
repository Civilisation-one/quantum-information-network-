# C1-IQN-001 — Hybrid Quantum Information Network

**Status:** implementation baseline / experimental. **Not production-certified.**

C1-IQN-001 defines a human-authorized hybrid classical/quantum network with mesh topology and parallel simulator/hardware adapters. Classical control and evidence records remain authoritative; quantum devices are bounded, fallible execution backends.

## Scope
- QUSL: transport boundary and network-facing contracts.
- VIREÁX: policy-limited orchestration interfaces; no autonomous authority.
- C1-CRYPTO: injected cryptographic provider boundary.
- QUANTIME: causal event ordering and duration-observation interface; causal order alone is not physical time.
- Quantum backends: simulator and physical hardware adapters behind one capability contract.

## Quick start
npm install
npm test
npm run typecheck

See docs/C1-IQN-001-SPECIFICATION.md, docs/THREAT-MODEL.md and docs/INTEGRATION-CONTRACTS.md.

Simulator results remain SIMULATED. Hardware validation requires an identified device, calibration record, run ID and independently reviewable evidence. No physical hardware validation is claimed here.
