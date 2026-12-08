import { recommendationLibrary } from '../data/mockData';

export function buildRecommendations(selectedNodeId) {
  const filtered = recommendationLibrary.filter((item) => {
    if (!selectedNodeId) return true;
    return item.nodeId === selectedNodeId || item.nodeId === 'analytics-api' || item.category === 'Data Minimization';
  });

  if (filtered.length === 0) {
    return recommendationLibrary.slice(0, 4);
  }

  return filtered.slice(0, 5);
}
