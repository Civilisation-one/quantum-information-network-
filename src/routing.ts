import type { NetworkLink, NetworkNode, NodeId, RouteMode } from "./types.js";
export interface RoutePlan { nodes: readonly NodeId[]; mode: RouteMode; cost: number }
function linkCost(link: NetworkLink, mode: RouteMode): number {
  if (mode === "classical" && !link.classicalAvailable) return Infinity;
  if (mode === "quantum" && !link.quantumAvailable) return Infinity;
  if (mode === "hybrid" && !link.classicalAvailable && !link.quantumAvailable) return Infinity;
  const latency = link.latencyMs ?? 1, loss = link.lossProbability ?? 0;
  if (loss < 0 || loss >= 1 || latency < 0) return Infinity;
  return latency + 1000 * loss;
}
/** Dijkstra over a directed mesh. Returns null when no valid path exists. */
export function findRoute(nodes: readonly NetworkNode[], links: readonly NetworkLink[],
  source: NodeId, destination: NodeId, mode: RouteMode): RoutePlan | null {
  const known = new Set(nodes.map(n => n.id));
  if (!known.has(source) || !known.has(destination)) return null;
  if (source === destination) return { nodes: [source], mode, cost: 0 };
  const distance = new Map<NodeId, number>([[source, 0]]);
  const previous = new Map<NodeId, NodeId>(), pending = new Set(known);
  while (pending.size) {
    let current: NodeId | undefined, best = Infinity;
    for (const id of pending) { const d = distance.get(id) ?? Infinity; if (d < best) { best = d; current = id; } }
    if (current === undefined || !Number.isFinite(best)) break;
    pending.delete(current);
    if (current === destination) break;
    for (const link of links) {
      if (link.from !== current || !pending.has(link.to)) continue;
      const candidate = best + linkCost(link, mode);
      if (candidate < (distance.get(link.to) ?? Infinity)) { distance.set(link.to, candidate); previous.set(link.to, current); }
    }
  }
  const cost = distance.get(destination);
  if (cost === undefined || !Number.isFinite(cost)) return null;
  const path = [destination]; let cursor = destination;
  while (cursor !== source) { const parent = previous.get(cursor); if (!parent) return null; path.unshift(parent); cursor = parent; }
  return { nodes: path, mode, cost };
}
