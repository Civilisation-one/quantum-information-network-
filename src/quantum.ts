import type { BackendCapabilities } from "./types.js";
export interface Complex { re: number; im: number }
export interface DensityMatrix { dimension: number; entries: readonly (readonly Complex[])[] }
const EPSILON = 1e-10;

export function validateDensityMatrix(matrix: DensityMatrix, tolerance = EPSILON): boolean {
  const n = matrix.dimension;
  if (!Number.isInteger(n) || n < 1 || matrix.entries.length !== n) return false;
  if (matrix.entries.some(row => row.length !== n || row.some(v => !Number.isFinite(v.re) || !Number.isFinite(v.im)))) return false;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const a = matrix.entries[i]?.[j], b = matrix.entries[j]?.[i];
    if (!a || !b || Math.abs(a.re - b.re) > tolerance || Math.abs(a.im + b.im) > tolerance) return false;
  }
  let trace = 0;
  for (let i = 0; i < n; i++) {
    const d = matrix.entries[i]?.[i];
    if (!d || Math.abs(d.im) > tolerance) return false;
    trace += d.re;
  }
  // Positivity is deliberately not claimed here; see specification.
  return Math.abs(trace - 1) <= tolerance;
}
export function validateBackendRequest(backend: BackendCapabilities, requestedQubits: number):
  { ok: true } | { ok: false; reason: string } {
  if (backend.status !== "available") return { ok: false, reason: "backend-not-available" };
  if (!Number.isInteger(requestedQubits) || requestedQubits < 1) return { ok: false, reason: "invalid-qubit-count" };
  if (requestedQubits > backend.qubitLimit) return { ok: false, reason: "qubit-limit-exceeded" };
  return { ok: true };
}
