export const createVapiAssistant = async (workspaceId: string, config: any) => {
  return { assistantId: `asst_${Date.now()}`, created: true }
}

export const initiateOutboundCall = async (assistantId: string, phone: string) => {
  return { callId: `vapi_${Date.now()}`, status: 'queued' }
}

export const handleCallOutcome = async (callId: string, outcome: string) => {
  return { logged: true, outcome }
}
