import { Inngest } from 'inngest';

let client: Inngest | null = null;

export function getInngest(): Inngest {
  if (client) return client;

  client = new Inngest({
    id: 'rulepack',
    name: 'Rulepack',
    eventKey: process.env.INNGEST_EVENT_KEY,
  });

  return client;
}
