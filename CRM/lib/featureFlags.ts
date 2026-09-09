export const featureFlags = {
  mcpServer: process.env.FF_MCP_SERVER === 'true',
  whatsappCalling: process.env.FF_WHATSAPP_CALLING === 'true',
  coexistenceOnboarding: process.env.FF_COEXISTENCE_ONBOARDING === 'true',
  voiceAgent: process.env.FF_VOICE_AGENT === 'true',
  autoLogging: process.env.FF_AUTO_LOGGING === 'true',
  costOptimizer: process.env.FF_COST_OPTIMIZER === 'true',
  qualityMonitor: process.env.FF_QUALITY_MONITOR === 'true',
  commandBar: process.env.FF_COMMAND_BAR === 'true',
  dealScoring: process.env.FF_DEAL_SCORING === 'true',
  platformStatus: process.env.FF_PLATFORM_STATUS === 'true',
  groupInbox: process.env.FF_GROUP_INBOX === 'true',
}
