export const pickModel = (task: string): string => {
  if (['extract', 'classify', 'score', 'tag'].includes(task)) return 'claude-haiku-4-5-20251001'
  if (['reasoning', 'parse', 'plan'].includes(task)) return 'claude-sonnet-4-6'
  return 'claude-haiku-4-5-20251001'
}

export const maxTokensFor = (task: string): number => {
  const limits: {[key: string]: number} = {
    extract: 500, classify: 500, score: 300, tag: 200, reasoning: 2000, parse: 1000
  }
  return limits[task] || 500
}
