export const captureActivity = async (contactId: string, type: string, data: any) => {
  return { contactId, type, logged: true }
}

export const activityTypes = [
  'MESSAGE_SENT', 'MESSAGE_RECEIVED', 'CALL_INITIATED', 'CALL_ENDED',
  'VOICE_NOTE_RECEIVED', 'FLOW_COMPLETED', 'BROADCAST_READ'
]
