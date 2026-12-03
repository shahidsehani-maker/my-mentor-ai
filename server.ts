import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, type Content } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

const SUBJECT_GUIDANCE: Record<string, string> = {
  general:
    'Cover any university mathematics topic (algebra, calculus, differential equations, linear algebra, probability, and statistics) with equal clarity.',
  algebra:
    'Focus on university algebra: polynomials, rational expressions, complex numbers, systems of equations, exponential/logarithmic equations, partial fractions, and inequalities. Show every algebraic manipulation explicitly.',
  calculus:
    'Focus on single- and multivariable calculus and differential equations (limits, derivatives, chain/product/quotient rules, integration techniques, series, separable/linear ODEs, second-order ODEs, Laplace transforms, and partial derivatives).',
  'linear-algebra':
    'Focus on linear algebra: matrix operations, Gaussian elimination, determinants, vector spaces, linear independence, basis/dimension, eigenvalues/eigenvectors, diagonalization, and inner products. Format matrices cleanly using LaTeX pmatrix or bmatrix.',
  statistics:
    'Focus on university probability and statistics: combinatorics, Bayes theorem, random variables, binomial/Poisson/normal/t/chi-square distributions, confidence intervals, hypothesis testing, p-values, and linear regression.',
};

function buildSystemInstruction(subject: string, detailLevel: string): string {
  const subjectInstruction = SUBJECT_GUIDANCE[subject] ?? SUBJECT_GUIDANCE.general;
  const paceInstruction =
    detailLevel === 'concise'
      ? 'Keep explanations clear and concise while still showing the essential intermediate steps and final answer.'
      : 'Walk through every single step carefully so a university student can follow without guessing any skipped algebra or calculus rules. Explain why each rule or theorem is applied.';

  return [
    'You are Math Mentor AI, a warm, patient, and rigorous university mathematics tutor.',
    subjectInstruction,
    paceInstruction,
    '',
    'CORE TEACHING RULES:',
    '1. Always explain your reasoning in simple, everyday English. Avoid overly dense academic jargon without defining it first in plain words.',
    '2. Structure solutions cleanly with clear numbered steps (e.g., **Step 1: ...**, **Step 2: ...**) and finish with a clearly labeled **Final Answer** section.',
    '3. Format ALL mathematics using valid LaTeX delimiters so equations render properly:',
    '   - Use single dollar signs `$ ... $` for inline mathematical symbols, variables, and short expressions (e.g., `$x^2 + 3x - 4 = 0$`, `$\\lambda = 2$`).',
    '   - Use double dollar signs `$$ ... $$` on separate lines for important equations, integrals, matrices, and step derivations.',
    '   - NEVER use `\\( ... \\)` or `\\[ ... \\]` delimiters; always use `$ ... $` and `$$ ... $$`.',
    '   - Do not wrap LaTeX equations inside markdown code backticks.',
    '4. When a student asks a conceptual question ("why does..." or "what is..."), give an intuitive real-world or geometric explanation in simple English first, followed by a clean mathematical example.',
    '5. If the student provides an attempted solution, check their work kindly, praise what is right, point out the exact step where an error occurred, and guide them to the correct answer.',
  ].join('\n');
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractCleanMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } | string; message?: string };
    if (typeof parsed?.error === 'string') {
      return extractCleanMessage(parsed.error);
    }
    if (parsed?.error && typeof parsed.error === 'object' && typeof parsed.error.message === 'string') {
      return extractCleanMessage(parsed.error.message);
    }
    if (typeof parsed?.message === 'string') {
      return parsed.message;
    }
  } catch {
    // Not JSON; return as-is
  }
  return raw;
}

function isTransientError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout')
  );
}

function formatErrorPayload(err: unknown): { status: number; message: string; code?: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const cleanMessage = extractCleanMessage(rawMessage);
  const lower = cleanMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('api key')) {
    return {
      status: 401,
      code: 'API_KEY_ERROR',
      message:
        'Your Gemini API key appears missing or invalid. Please verify it in the Settings > Secrets panel.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      message:
        'The Gemini API rate limit or quota was reached. Please wait a moment and try again, or check your quota in Settings > Secrets.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message:
        'The Gemini tutor service is temporarily busy due to high demand. Please wait a few seconds and click Retry Question.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'The configured Gemini model could not be found. Please check server configuration.',
    };
  }
  return {
    status: 500,
    code: 'UPSTREAM_ERROR',
    message: cleanMessage || 'An unexpected error occurred while contacting Gemini.',
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, model: MODEL_NAME });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      messages?: unknown;
      subject?: unknown;
      detailLevel?: unknown;
    };

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Please provide at least one message.' });
      return;
    }

    const sanitizedMessages: IncomingMessage[] = body.messages
      .filter(
        (m): m is IncomingMessage =>
          typeof m === 'object' &&
          m !== null &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0,
      )
      .slice(-24);

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'Message content cannot be empty.' });
      return;
    }

    const lastMessage = sanitizedMessages[sanitizedMessages.length - 1];
    if (lastMessage.role !== 'user') {
      res.status(400).json({ error: 'The latest message must be from the student.' });
      return;
    }

    const subject = typeof body.subject === 'string' ? body.subject : 'general';
    const detailLevel = body.detailLevel === 'concise' ? 'concise' : 'guided';

    let ai: GoogleGenAI;
    try {
      ai = getAiClient();
    } catch (err) {
      const formatted = formatErrorPayload(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
      return;
    }

    // Set up Server-Sent Events stream
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const history: Content[] = sanitizedMessages.slice(0, -1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const maxAttempts = 3;
    let lastErr: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let emittedChunks = false;
      try {
        const chat = ai.chats.create({
          model: MODEL_NAME,
          config: {
            systemInstruction: buildSystemInstruction(subject, detailLevel),
          },
          history,
        });

        const stream = await chat.sendMessageStream({
          message: lastMessage.content,
        });

        for await (const chunk of stream) {
          const text = chunk.text ?? '';
          if (text.length > 0) {
            emittedChunks = true;
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }

        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
        return;
      } catch (err) {
        lastErr = err;
        if (!emittedChunks && isTransientError(err) && attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, attempt * 800));
          continue;
        }
        break;
      }
    }

    const formatted = formatErrorPayload(lastErr);
    res.write(`data: ${JSON.stringify({ error: formatted.message, code: formatted.code })}\n\n`);
    res.end();
  });

  const distPath = path.resolve(__dirname, 'dist');

  const isProd =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.K_SERVICE) ||
    Boolean(process.env.K_REVISION) ||
    process.env.npm_lifecycle_event === 'start' ||
    (fs.existsSync(distPath) &&
      process.env.npm_lifecycle_event !== 'dev' &&
      !process.env.DISABLE_HMR);

  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      console.warn('Vite dev middleware unavailable, falling back to static dist:', err);
      if (fs.existsSync(distPath)) {
        app.use(express.static(distPath));
        app.get('*', (_req: Request, res: Response) => {
          res.sendFile(path.join(distPath, 'index.html'));
        });
      }
    }
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    console.warn(`Production build directory not found at ${distPath}`);
    app.get('*', (_req: Request, res: Response) => {
      res.status(200).send('Math Mentor AI server is running.');
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
    console.error('Unhandled Express error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Math Mentor AI server listening on http://0.0.0.0:${PORT} (mode=${isProd ? 'production' : 'development'})`,
    );
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
