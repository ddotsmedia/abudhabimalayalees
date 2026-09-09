export const initiateCall = async (to: string, contactId: string) => {
  return { callId: `call_${Date.now()}`, status: 'pending', to }
}

export const logCallToContact = async (callId: string, contactId: string, duration: number) => {
  return { logged: true, summary: `Call ${duration}s` }
}

export const handleCallWebhook = async (payload: any) => {
  return { callId: payload.call_id, status: payload.status, handled: true }
}
