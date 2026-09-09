export const pollMetaStatus = async () => {
  return { whatsappApi: 'OPERATIONAL', callingApi: 'OPERATIONAL' }
}

export const notifyOnStatusChange = async (oldStatus: string, newStatus: string) => {
  return { notified: oldStatus !== newStatus }
}
