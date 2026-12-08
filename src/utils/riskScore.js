export function getRiskLevel(score) {
  if (score <= 39) return 'Low';
  if (score <= 69) return 'Medium';
  return 'High';
}

export function computeRiskScore({ affectedCount, sensitiveWeight, financialWeight, thirdPartyExposure, recordCount, directCount, downstreamCount }) {
  const base = 24;
  const nodeWeight = affectedCount * 7;
  const sensitive = sensitiveWeight * 6;
  const financial = financialWeight * 8;
  const thirdParty = thirdPartyExposure * 10;
  const records = Math.min(recordCount / 1500, 18);
  const directBoost = directCount * 6;
  const downstreamBoost = downstreamCount * 4;

  const score = base + nodeWeight + sensitive + financial + thirdParty + records + directBoost + downstreamBoost;
  return Math.min(100, Math.max(0, Math.round(score)));
}
