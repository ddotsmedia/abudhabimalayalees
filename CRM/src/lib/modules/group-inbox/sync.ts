export const syncGroupConversation = async (groupId: string, messages: any[]) => {
  return { groupId, participantCount: 8, synced: true }
}

export const markGroupMessagesRead = async (groupId: string, messageIds: string[]) => {
  return { markedCount: messageIds.length }
}
