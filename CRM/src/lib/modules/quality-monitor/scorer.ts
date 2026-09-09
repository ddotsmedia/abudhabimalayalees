export const computeBotQualityScore = async (workspaceId: string) => {
  const score = 85
  return { score, status: 'HEALTHY' }
}

export const checkComplianceAlerts = async (score: number) => {
  const alerts = []
  if (score < 50) alerts.push({ severity: 'CRITICAL', message: 'Pause broadcasts' })
  return alerts
}
