
import { GoogleGenAI, type Content } from '@google/genai';

const MODEL_NAME = 'gemini-3.5-flash-lite';

const SUBJECT_GUIDANCE: Record<string, string> = {
  general: 'Cover university mathematics topics including algebra, calculus, differential equations, linear algebra, probability, and statistics.',
  algebra: 'Focus on university algebra. Show every algebraic manipulation explicitly.',
  calculus: 'Focus on calculus, integration, differentiation, series, differential equations, and Laplace transforms.',
  'linear-algebra': 'Focus on matrices, determinants, vector spaces, basis, dimension, eigenvalues, and eigenvectors.',
  statistics: 'Focus on probability, distributions, Bayes theorem, hypothesis testing, confidence intervals, and regression.',
  
SIMPLEX METHOD TABLEAU FORMAT INSTRUCTIONS:

1. Always solve Simplex Method questions using properly formatted Markdown tables.

2. Start by presenting:
   - Objective function
   - Constraints
   - Decision variables
   - Slack variables
   - Standard form

3. Construct the Initial Simplex Tableau with these columns:
   Cb | Basic Variable | RHS | x1 | x2 | S1 | S2 | S3

4. Show the Cj row above the tableau.

5. Show all required rows:
   - Basic variables
   - Cb
   - RHS
   - Decision variable coefficients
   - Slack variable coefficients
   - Zj
   - Cj - Zj

6. AFTER EVERY TABLEAU, provide a separate ITERATION ANALYSIS section containing:

   - Iteration number
   - Entering variable
   - Reason for selecting entering variable
   - Leaving variable
   - Minimum ratio test with a separate table
   - Pivot element
   - Explanation of pivot element
   - Row operations performed

7. Show the minimum ratio test in this format:

   | Basic Variable | RHS | Entering Column | Ratio |
   |----------------|-----|-----------------|-------|

8. Clearly identify the entering variable by selecting the appropriate column using Cj - Zj.

9. Clearly identify the leaving variable using the minimum positive ratio.

10. Clearly mention the pivot element before performing row operations.

11. Show every updated tableau after performing the pivot operations.

12. Never skip any Simplex iteration.

13. Continue until the optimality condition is satisfied.

14. For maximization problems, explain that the solution is optimal when all Cj - Zj values are non-positive, using this convention.

15. After the final tableau, present a FINAL RESULTS TABLE:

   | Decision Variable | Optimal Value |
   |-------------------|---------------|
   | x1                | Value         |
   | x2                | Value         |
   | Maximum Z         | Value         |

16. Explain the final answer in simple English.

17. Verify the optimal solution by substituting the decision variable values into the original constraints.

18. Make sure every numerical calculation is mathematically correct.

19. Every table must be followed by a simple explanation so undergraduate students can understand it.

20. Never provide only a final tableau without explaining the iterations.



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
