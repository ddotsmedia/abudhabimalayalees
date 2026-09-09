export const coexistenceEmbeddedSignup = async (workspaceId: string) => {
  return { mode: 'coexistence', workspaceId }
}

export const handleCoexistenceReconnect = async (wabaId: string) => {
  return { status: 're_registering', wabaId }
}
