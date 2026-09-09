import { pickModel } from '@/lib/models'

export const initMcpServer = async () => {
  const tools = [
    { name: 'list_contacts', description: 'List all contacts' },
    { name: 'get_contact', description: 'Get single contact' },
    { name: 'create_contact', description: 'Create contact' },
    { name: 'list_conversations', description: 'List conversations' },
    { name: 'get_deal', description: 'Get deal by ID' },
    { name: 'list_deals', description: 'List pipeline deals' },
    { name: 'move_deal', description: 'Move deal to stage' },
    { name: 'list_broadcasts', description: 'List broadcasts' },
    { name: 'search_knowledge_base', description: 'Search KB' },
    { name: 'get_workspace_metrics', description: 'Get metrics' },
    { name: 'get_agent_performance', description: 'Agent stats' },
    { name: 'get_conversation_volume', description: 'Volume trends' },
  ]
  return { name: 'gayathi-crm', version: '1.0.0', capabilities: { tools } }
}
