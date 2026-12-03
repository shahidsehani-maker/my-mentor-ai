
import { GoogleGenAI, type Content } from '@google/genai';

const MODEL_NAME = 'gemini-3.5-flash-lite';

const SUBJECT_GUIDANCE: Record<string, string> = {
  general: 'Cover university mathematics topics including algebra, calculus, differential equations, linear algebra, probability, and statistics.',
  algebra: 'Focus on university algebra. Show every algebraic manipulation explicitly.',
  calculus: 'Focus on calculus, integration, differentiation, series, differential equations, and Laplace transforms.',
  'linear-algebra': 'Focus on matrices, determinants, vector spaces, basis, dimension, eigenvalues, and eigenvectors.',
  statistics: 'Focus on probability, distributions, Bayes theorem, hypothesis testing, confidence intervals, and regression.',
};

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface RequestLike {
  method?: string;
  body?: unknown;
}

interface ResponseLike {
  status(code: number): ResponseLike;
  json(data: unknown): void;
  setHeader(name: string, value: string): void;
  flushHeaders?: () => void;
  write(data: string): void;
  end(): void;
}

function systemInstruction(subject: string, detail: string): string {
  return [
    'You are Math Mentor AI, a warm, patient university mathematics tutor.',
    SUBJECT_GUIDANCE[subject] ?? SUBJECT_GUIDANCE.general,
    detail === 'concise'
      ? 'Explain clearly and concisely while showing essential steps.'
      : 'Explain every step carefully in simple English. Never skip important calculations.',
    'Use numbered steps and finish with a clearly labelled Final Answer.',
    'Use valid LaTeX with $...$ for inline maths and $$...$$ for displayed equations.',
    'Explain concepts intuitively before giving mathematical examples.',
    'Check student attempts kindly and identify mistakes clearly.',
  ].join('\n');
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
};

export default async function handler(
  req: RequestLike,
  res: ResponseLike,
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Only POST requests are allowed.' });
    return;
  }

  const body = (req.body ?? {}) as {
    messages?: unknown;
    subject?: unknown;
    detailLevel?: unknown;
  };

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    res.status(400).json({ error: 'Please provide at least one message.' });
    return;
  }

  const messages = body.messages
    .filter(
      (m): m is IncomingMessage =>
        typeof m === 'object' &&
        m !== null &&
        ((m as IncomingMessage).role === 'user' ||
          (m as IncomingMessage).role === 'assistant') &&
        typeof (m as IncomingMessage).content === 'string' &&
        (m as IncomingMessage).content.trim().length > 0,
    )
    .slice(-24);

  if (messages.length === 0 ||
      messages[messages.length - 1].role !== 'user') {
    res.status(400).json({
      error: 'Please provide a valid latest student message.',
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not configured in Vercel.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const history: Content[] = messages.slice(0, -1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const chat = ai.chats.create({
      model: MODEL_NAME,
      config: {
        systemInstruction: systemInstruction(
          typeof body.subject === 'string' ? body.subject : 'general',
          body.detailLevel === 'concise' ? 'concise' : 'guided',
        ),
      },
      history,
    });

    const lastMessage = messages[messages.length - 1];

    const stream = await chat.sendMessageStream({
      message: lastMessage.content,
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    for await (const chunk of stream) {
      const text = chunk.text ?? '';

      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();

  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to contact Gemini.';

    console.error('Math Mentor AI error:', message);

    res.status(500).json({
      error: 'Math Mentor AI could not complete the request. Please try again.',
    });
  }
}
