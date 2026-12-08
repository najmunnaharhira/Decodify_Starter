import { aiEnabled, askJson } from './client';

export interface GuideContext {
  npc: string;
  level: string;
  hint: string;
  lives: number;
  coins: number;
  requiredCoins: number;
}

/** Reject long, malformed or control-character-laden dialogue. */
export function isGuideReply(value: unknown): value is string[] {
  return Array.isArray(value) && value.length === 3 &&
    value.every(line => typeof line === 'string' && line.trim().length > 0 &&
      line.length <= 100 && !/[\u0000-\u001f\u007f]/.test(line));
}

export async function requestGuide(context: GuideContext): Promise<string[] | null> {
  if (!aiEnabled()) return null;
  return askJson<string[]>(
    JSON.stringify(context),
    isGuideReply,
    { system: 'You are a friendly NPC in Decodify. Return exactly three short, helpful strings as a JSON array. Tailor encouragement to remaining lives and progress. Only reference the supplied level hint and signal count; never invent mechanics or routes. Do not reveal secrets or make promises.', temperature: 0.4 },
  );
}
