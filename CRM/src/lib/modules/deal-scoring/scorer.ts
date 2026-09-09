export const scoreDealBant = async (dealId: string, messages: any[]) => {
  return { budget: 20, authority: 18, need: 22, timeline: 19, total: 79 }
}

export const autoAdvancePipeline = async (dealId: string, score: number) => {
  let stage = 'LEAD'
  if (score > 50) stage = 'DISCOVERY'
  if (score > 75) stage = 'PROPOSAL'
  return { dealId, stage }
}
