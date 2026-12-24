import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { createAIProvider } from './server/aiService';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const aiProvider = createAIProvider();

app.use(express.json({ limit: '15mb' }));

// Simple per-IP in-memory rate limit for AI endpoints
const rateWindowMs = 60_000;
const maxRequestsPerWindow = 25;
const requestLog = new Map<string, number[]>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (requestLog.get(ip) ?? []).filter((t) => now - t < rateWindowMs);
  if (timestamps.length >= maxRequestsPerWindow) {
    requestLog.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return true;
}

const CoachBodySchema = z.object({
  prompt: z.string().min(1).max(2000),
  conceptId: z.number().int().min(1).max(30).optional(),
  conceptTitle: z.string().max(120).optional(),
  language: z.enum(['en', 'ta']).default('en'),
  difficulty: z.enum(['simple', 'standard', 'detailed']).default('standard'),
  misconception: z.string().max(400).optional(),
  recentAttemptSummary: z.string().max(500).optional(),
  documentContext: z.string().max(2400).optional(),
  mode: z.enum(['doubt', 'simplify', 'example', 'translate', 'summary', 'diagram']).default('doubt'),
});

const DocumentImageBodySchema = z.object({
  base64Data: z.string().min(16).max(14_000_000),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  prompt: z.string().min(1).max(1000).default('Extract topics, formulas, summary, and practice questions from this educational material.'),
  language: z.enum(['en', 'ta']).default('en'),
  consentGranted: z.literal(true),
});

const DocumentQuestionBodySchema = z.object({
  question: z.string().min(1).max(1000),
  language: z.enum(['en', 'ta']).default('en'),
  consentGranted: z.literal(true),
  pages: z
    .array(
      z.object({
        pageNumber: z.number().int().min(1),
        heading: z.string().max(200),
        content: z.string().max(4000),
      })
    )
    .min(1)
    .max(12),
});

app.get('/api/ai/status', (_req, res) => {
  res.json(aiProvider.getStatus());
});

app.post('/api/ai/coach', async (req, res) => {
  const ip = req.ip || 'local';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
    return;
  }

  const parsed = CoachBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coach request payload.', details: parsed.error.flatten() });
    return;
  }

  if (!aiProvider.getStatus().configured) {
    res.status(503).json({
      error: 'External AI service is not configured. Using curated dataset mode.',
      configured: false,
    });
    return;
  }

  try {
    const result = await aiProvider.askCoach(parsed.data);
    res.json({
      source: 'gemini',
      model: aiProvider.getStatus().model,
      data: result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected AI service error';
    res.status(502).json({ error: message, configured: true });
  }
});

app.post('/api/ai/document-image', async (req, res) => {
  const ip = req.ip || 'local';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment.' });
    return;
  }

  const parsed = DocumentImageBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid image analysis payload or missing explicit user consent.' });
    return;
  }

  if (!aiProvider.getStatus().configured) {
    res.status(503).json({ error: 'External AI service is not configured for image analysis.' });
    return;
  }

  try {
    const data = await aiProvider.analyzeDocumentImage(
      parsed.data.base64Data,
      parsed.data.mimeType,
      parsed.data.prompt,
      parsed.data.language
    );
    res.json({ source: 'gemini', model: aiProvider.getStatus().model, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Image analysis failed';
    res.status(502).json({ error: message });
  }
});

app.post('/api/ai/document-qa', async (req, res) => {
  const ip = req.ip || 'local';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment.' });
    return;
  }

  const parsed = DocumentQuestionBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid document Q&A request or missing user consent.' });
    return;
  }

  if (!aiProvider.getStatus().configured) {
    res.status(503).json({ error: 'External AI service is not configured. Use local keyword search.' });
    return;
  }

  try {
    const data = await aiProvider.answerDocumentQuestion(
      parsed.data.question,
      parsed.data.pages,
      parsed.data.language
    );
    res.json({ source: 'gemini', model: aiProvider.getStatus().model, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Document question failed';
    res.status(502).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve('dist/index.html'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve('dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LearnBridge server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LearnBridge server:', err);
  process.exit(1);
});
