import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

export const CoachResponseSchema = z.object({
  explanation: z.string(),
  analogy: z.string(),
  keySteps: z.array(z.string()).transform((arr) => arr.slice(0, 6)),
  formulaSpoken: z.string(),
  checkQuestion: z.string(),
  confidenceNote: z.string(),
  prerequisiteSuggestion: z.string(),
});

export const DocumentAnalysisSchema = z.object({
  summary: z.string(),
  topics: z.array(z.string()).transform((arr) => arr.slice(0, 12)),
  formulas: z.array(z.string()).transform((arr) => arr.slice(0, 16)),
  practiceQuestions: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
        pageRef: z.string(),
      })
    )
    .transform((arr) => arr.slice(0, 5)),
  suggestedPrerequisites: z
    .array(
      z.object({
        from: z.string(),
        to: z.string(),
        note: z.string(),
      })
    )
    .transform((arr) => arr.slice(0, 6)),
});

export type CoachResponse = z.infer<typeof CoachResponseSchema>;
export type DocumentAnalysis = z.infer<typeof DocumentAnalysisSchema>;

export interface AIProviderStatus {
  configured: boolean;
  provider: 'gemini' | 'none';
  model: string;
}

export interface CoachRequestInput {
  prompt: string;
  conceptId?: number;
  conceptTitle?: string;
  language: 'en' | 'ta';
  difficulty: 'simple' | 'standard' | 'detailed';
  misconception?: string;
  recentAttemptSummary?: string;
  documentContext?: string;
  mode: 'doubt' | 'simplify' | 'example' | 'translate' | 'summary' | 'diagram';
}

export interface AIProvider {
  getStatus(): AIProviderStatus;
  askCoach(input: CoachRequestInput): Promise<CoachResponse>;
  analyzeDocumentImage(
    base64Data: string,
    mimeType: string,
    prompt: string,
    language: 'en' | 'ta'
  ): Promise<DocumentAnalysis>;
  answerDocumentQuestion(
    question: string,
    pagesText: { pageNumber: number; heading: string; content: string }[],
    language: 'en' | 'ta'
  ): Promise<{ answer: string; citedPages: number[]; uncertaintyNote: string }>;
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-helium';

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function retryWithBackoff<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimitOrTransient = /429|RESOURCE_EXHAUSTED|503|timeout|network/i.test(msg);
      if (!isRateLimitOrTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

export class GeminiProvider implements AIProvider {
  private client: GoogleGenAI | null = null;
  private model: string;

  constructor() {
    this.model = DEFAULT_MODEL;
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      this.client = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
    }
  }

  getStatus(): AIProviderStatus {
    const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    return {
      configured: hasKey && this.client !== null,
      provider: hasKey ? 'gemini' : 'none',
      model: this.model,
    };
  }

  private ensureClient(): GoogleGenAI {
    if (!this.client) {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured on the server.');
      }
      this.client = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
    }
    return this.client;
  }

  async askCoach(input: CoachRequestInput): Promise<CoachResponse> {
    const ai = this.ensureClient();
    const langName =
      input.language === 'ta'
        ? 'Tamil (preserving key English engineering terms in parentheses where helpful)'
        : 'English';

    const systemInstruction = [
      'You are LearnBridge, a calm, inclusive, prerequisite-aware DC circuits tutor.',
      'Always verify arithmetic accurately and clearly state units (A, mA, V, Ω, kΩ, W, J, C).',
      'Never invent facts or citations missing from provided context. Communicate uncertainty honestly.',
      `Respond in ${langName}.`,
      `Target explanation level: ${input.difficulty}. Mode: ${input.mode}.`,
      'Keep keySteps concise (at most 5 short steps). Provide a spoken-friendly formulaSpoken string without raw symbols.',
    ].join(' ');

    const contextLines = [
      input.conceptTitle ? `Current concept: ${input.conceptTitle} (ID ${input.conceptId ?? 'n/a'})` : '',
      input.misconception ? `Suspected misconception: ${input.misconception}` : '',
      input.recentAttemptSummary ? `Recent attempt: ${input.recentAttemptSummary}` : '',
      input.documentContext ? `Reference excerpt (cite only what appears here): ${input.documentContext.slice(0, 1800)}` : '',
      `Learner prompt: ${input.prompt}`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await retryWithBackoff(() =>
      withTimeout(
        ai.interactions.create({
          model: this.model,
          input: contextLines,
          system_instruction: systemInstruction,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                explanation: { type: 'string' },
                analogy: { type: 'string' },
                keySteps: { type: 'array', items: { type: 'string' } },
                formulaSpoken: { type: 'string' },
                checkQuestion: { type: 'string' },
                confidenceNote: { type: 'string' },
                prerequisiteSuggestion: { type: 'string' },
              },
              required: [
                'explanation',
                'analogy',
                'keySteps',
                'formulaSpoken',
                'checkQuestion',
                'confidenceNote',
                'prerequisiteSuggestion',
              ],
            },
          },
        }),
        22000,
        'Gemini coach interaction'
      )
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini returned an empty response.');
    }
    const parsed = JSON.parse(raw);
    return CoachResponseSchema.parse(parsed);
  }

  async analyzeDocumentImage(
    base64Data: string,
    mimeType: string,
    prompt: string,
    language: 'en' | 'ta'
  ): Promise<DocumentAnalysis> {
    const ai = this.ensureClient();
    const langInstruction =
      language === 'ta'
        ? 'Tamil with English technical terms'
        : 'English';

    const interaction = await retryWithBackoff(() =>
      withTimeout(
        ai.interactions.create({
          model: this.model,
          input: [
            {
              type: 'image',
              mime_type: mimeType,
              data: base64Data,
            },
            {
              type: 'text',
              text: `${prompt}\nExtract ONLY what is visible in the image. Respond in ${langInstruction}.`,
            },
          ],
          system_instruction:
            'You analyze educational notes and circuit diagrams. Never invent content not visible in the document image.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                summary: { type: 'string' },
                topics: { type: 'array', items: { type: 'string' } },
                formulas: { type: 'array', items: { type: 'string' } },
                practiceQuestions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      question: { type: 'string' },
                      answer: { type: 'string' },
                      pageRef: { type: 'string' },
                    },
                    required: ['question', 'answer', 'pageRef'],
                  },
                },
                suggestedPrerequisites: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      from: { type: 'string' },
                      to: { type: 'string' },
                      note: { type: 'string' },
                    },
                    required: ['from', 'to', 'note'],
                  },
                },
              },
              required: ['summary', 'topics', 'formulas', 'practiceQuestions', 'suggestedPrerequisites'],
            },
          },
        }),
        28000,
        'Gemini document analysis'
      )
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini returned empty document analysis.');
    }
    return DocumentAnalysisSchema.parse(JSON.parse(raw));
  }

  async answerDocumentQuestion(
    question: string,
    pagesText: { pageNumber: number; heading: string; content: string }[],
    language: 'en' | 'ta'
  ): Promise<{ answer: string; citedPages: number[]; uncertaintyNote: string }> {
    const ai = this.ensureClient();
    const formatted = pagesText
      .slice(0, 8)
      .map((p) => `[Page ${p.pageNumber}: ${p.heading}]\n${p.content.slice(0, 1200)}`)
      .join('\n\n');
    const langLabel = language === 'ta' ? 'Tamil' : 'English';

    const DocAnswerSchema = z.object({
      answer: z.string(),
      citedPages: z.array(z.number().int()).transform((arr) => arr.slice(0, 8)),
      uncertaintyNote: z.string(),
    });

    const interaction = await retryWithBackoff(() =>
      withTimeout(
        ai.interactions.create({
          model: this.model,
          input: `Document excerpts:\n${formatted}\n\nQuestion: ${question}\nRespond in ${langLabel}.`,
          system_instruction:
            'Answer strictly using the provided document excerpts. Always cite the exact pageNumber integers in citedPages. If the answer is missing from the excerpts, say so honestly in answer and uncertaintyNote.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                answer: { type: 'string' },
                citedPages: { type: 'array', items: { type: 'integer' } },
                uncertaintyNote: { type: 'string' },
              },
              required: ['answer', 'citedPages', 'uncertaintyNote'],
            },
          },
        }),
        22000,
        'Gemini document QA'
      )
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini returned empty document answer.');
    }
    return DocAnswerSchema.parse(JSON.parse(raw));
  }
}

export function createAIProvider(): AIProvider {
  return new GeminiProvider();
}
