import { appNodes } from '../data/mockData';

export function buildAdjacencyMap(nodes, edges) {
  const map = new Map();
  nodes.forEach(node => map.set(node.id, new Set()));
  edges.forEach(edge => {
    map.get(edge.source)?.add(edge.target);
    map.get(edge.target)?.add(edge.source);
  });
  return map;
}

export function simulateBlastRadius(selectedNodeId, edges = []) {
  const adjacency = buildAdjacencyMap(appNodes, edges.length ? edges : []);
  const queue = [{ id: selectedNodeId, depth: 0 }];
  const visited = new Set([selectedNodeId]);
  const direct = [];
  const downstream = [];
  const thirdParty = [];
  const unaffected = [];

  while (queue.length) {
    const current = queue.shift();
    if (!current) continue;

    const neighbors = adjacency.get(current.id) || [];
    for (const neighborId of neighbors) {
      if (visited.has(neighborId)) continue;
      visited.add(neighborId);
      const neighborNode = appNodes.find(node => node.id === neighborId);
      if (!neighborNode) continue;
      const isThirdParty = neighborNode.systemType === 'Third Party';
      const isDirect = neighborId === selectedNodeId;

      if (isDirect) {
        direct.push(neighborId);
      } else if (isThirdParty) {
        thirdParty.push(neighborId);
      } else if (current.depth === 0 || current.depth === 1) {
        downstream.push(neighborId);
      } else {
        unaffected.push(neighborId);
      }

      queue.push({ id: neighborId, depth: current.depth + 1 });
    }
  }

  const affectedIds = Array.from(new Set([...direct, ...downstream, ...thirdParty]));
  const unaffectedIds = appNodes.filter(node => !affectedIds.includes(node.id)).map(node => node.id);
  const totalAffected = affectedIds.length;

  return {
    affectedIds,
    unaffectedIds,
    direct,
    downstream,
    thirdParty,
    totalAffected,
    directCount: direct.length,
    downstreamCount: downstream.length,
    thirdPartyCount: thirdParty.length,
    unaffectedCount: unaffectedIds.length,
  };
}

export function getNodeClassification(nodeId, blastState) {
  if (!blastState) return 'unaffected';
  if (blastState.direct.includes(nodeId)) return 'direct';
  if (blastState.downstream.includes(nodeId)) return 'downstream';
  if (blastState.thirdParty.includes(nodeId)) return 'third-party';
  return 'unaffected';
}
