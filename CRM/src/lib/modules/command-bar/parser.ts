export const parseCommand = async (input: string) => {
  return { action: 'filter', entity: 'contacts', raw: input }
}

export const executeIntent = async (intent: any) => {
  return { success: true, results: [] }
}
