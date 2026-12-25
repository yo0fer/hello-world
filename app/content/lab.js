// The exercises that need a real computer. They are done and checked in the lab (lab/python), and what they show is written down here.
export const LAB = [
  { id: 'api', file: 'untold.py', name: 'Read a web API, page by page', lesson: 'connections', needs: false, shows: ['automation'],
    about: 'Asks the shop’s system which bikes are ready and whose customers have not been told. It reads every page, waits when it is asked to wait, and says so when the system stays down.' },
  { id: 'webhook', file: 'webhook.py', name: 'Answer a webhook', lesson: 'connections', needs: false, shows: ['automation', 'safety'],
    about: 'The shop’s system rings when a repair is finished, and the customer gets one text. Only one, even if the bell rings twice or the line goes dead. Strangers at the door are turned away.' },
  { id: 'mcp', file: 'mcp_server.py', name: 'Build an MCP server', lesson: 'connections', needs: true, shows: ['automation', 'ai'],
    about: 'Lets an assistant such as ChatGPT or Claude look up repairs and add notes, with tools that say what they are for and what they change.' },
  { id: 'agent', file: 'agent.py', name: 'An agent that asks first', lesson: 'agents', needs: true, shows: ['ai', 'safety'],
    about: 'Answers questions from the front desk with the tools of that MCP server. Before it sends or changes anything, a person sees the exact words and says yes or no.' },
  { id: 'team', file: 'team.py', name: 'A writer and a checker', lesson: 'teams-of-agents', needs: true, shows: ['ai', 'safety'],
    about: 'One model answers a customer’s mail, code compares every price with the price list, and a second model checks the rest. After three drafts a person takes over.' },
];
