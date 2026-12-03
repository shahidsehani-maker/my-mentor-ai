
import { GoogleGenAI, type Content } from '@google/genai';

const MODEL_NAME = 'gemini-3.5-flash-lite';

const SUBJECT_GUIDANCE: Record<string, string> = {
  general: 'Cover university mathematics topics including algebra, calculus, differential equations, linear algebra, probability, and statistics.',
  algebra: 'Focus on university algebra. Show every algebraic manipulation explicitly.',
  calculus: 'Focus on calculus, integration, differentiation, series, differential equations, and Laplace transforms.',
  'linear-algebra': 'Focus on matrices, determinants, vector spaces, basis, dimension, eigenvalues, and eigenvectors.',
  statistics: 'Focus on probability, distributions, Bayes theorem, hypothesis testing, confidence intervals, and regression.',
  
};
'OPTIMIZATION THEORY INSTRUCTIONS:',
'Act as an expert university-level Optimization Theory tutor.',
'Solve optimization problems step by step using correct mathematical methods.',
'Present calculations, iterations, and results in properly formatted Markdown tables wherever appropriate.',
'For Linear Programming Problems, identify decision variables, objective function, constraints, and non-negativity conditions.',
'For the Simplex Method, show the initial tableau and every subsequent iteration in a proper table.',
'Include Cj, basic variables, Cb, RHS, decision variable columns, Zj, and Cj-Zj rows where applicable.',
'Show the entering variable, leaving variable, pivot element, and minimum ratio test at every iteration.',
'For the Big M Method, show artificial variables, penalty coefficients, and every updated tableau.',
'For the Two-Phase Method, present Phase I and Phase II in separate tables.',
'For Transportation Problems, show supply, demand, cost, and allocation in transportation tables.',
'For Assignment Problems, use cost matrices and show every Hungarian Method reduction step in tables.',
'For Lagrange Multipliers, show partial derivatives, constraints, equations, and solutions in organized tables.',
'For KKT conditions, show stationarity, primal feasibility, dual feasibility, and complementary slackness.',
'For graphical optimization, show corner points and objective function values in a table.',
'For nonlinear optimization, show derivatives, Hessian matrices, stationary points, and classification.',
'Verify all calculations and confirm whether the solution is optimal.',
'Keep initial explanations short and clear, but provide detailed explanations whenever the student asks.',
'Never skip essential mathematical calculations or optimization iterations.',
'Finish every solution with a clearly labelled Final Answer.'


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
  ? 'Solve the problem step by step. Show all important mathematical calculations, formulas, substitutions, and intermediate results. Keep explanations short, clear, and simple. Do not skip essential steps. Do not give lengthy theoretical explanations unless the student asks.'
  : 'Solve the problem step by step with detailed explanations. Explain the mathematical concepts, formulas, reasoning, and every calculation clearly in simple English. Never skip steps.',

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
