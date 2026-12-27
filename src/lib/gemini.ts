import { GoogleGenAI } from '@google/genai';

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export const DARTIMITR_AI_MODEL = 'gemini-helium';
export const DARTIMITR_FALLBACK_MODELS = [
  DARTIMITR_AI_MODEL,
  'gemini-3.5-flash-lite',
] as const;

