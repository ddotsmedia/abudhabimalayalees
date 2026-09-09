export const classifyTemplate = async (template: string) => {
  return { category: 'UTILITY', confidence: 0.85, saving: 0.15 }
}

export const computeMonthlySaving = async (templates: any[], volume: number) => {
  return { totalSaving: templates.length * 0.15, count: templates.length }
}
