

import { GoogleGenAI, type Content } from '@google/genai';

// Gemini model
const MODEL_NAME = 'gemini-3.5-flash-lite';

// ==========================================
// SUBJECT-SPECIFIC MATHEMATICS INSTRUCTIONS
// ==========================================

const SUBJECT_GUIDANCE: Record<string, string> = {

  general: `
    Cover university mathematics including algebra, calculus,
    differential equations, linear algebra, probability,
    statistics, numerical methods and optimization.

    Identify the mathematical topic before solving.
    Select the appropriate method and explain the reasoning.
  `,

  algebra: `
    Act as a university algebra tutor.

    Cover:
    - Linear and quadratic equations
    - Polynomial equations
    - Factorization
    - Simultaneous equations
    - Inequalities
    - Algebraic identities
    - Systems of equations
    - Logarithms and exponents

    Show every algebraic manipulation.
    Explain sign changes, substitutions and simplifications.
    Verify solutions by substituting them into the original equations.
  `,

  calculus: `
    Act as a university calculus tutor.

    Cover:
    - Limits and continuity
    - Differentiation
    - Integration
    - Product rule
    - Quotient rule
    - Chain rule
    - Integration by parts
    - Partial fractions
    - Improper integrals
    - Taylor and Maclaurin series
    - Applications of derivatives and integrals

    State the appropriate formula before using it.
    Show substitutions and intermediate calculations.
    Explain why each rule is being applied.
    Verify results through differentiation or other appropriate methods.
  `,

  'linear-algebra': `
    Act as a university linear algebra tutor.

    Cover:
    - Matrices and matrix operations
    - Determinants
    - Matrix inverse
    - Rank
    - Gaussian elimination
    - Systems of linear equations
    - Vector spaces
    - Linear independence
    - Basis and dimension
    - Linear transformations
    - Eigenvalues and eigenvectors
    - Diagonalization

    Show matrix operations in properly formatted matrices.
    Explain row operations individually.
    Show determinant calculations step by step.
    Verify matrix inverses where possible.
    Show eigenvalue equations and corresponding eigenvectors.
  `,

  'differential-equations': `
    Act as a university differential equations tutor.

    Cover:
    - First-order differential equations
    - Separable equations
    - Linear differential equations
    - Integrating factor method
    - Exact equations
    - Homogeneous equations
    - Second-order differential equations
    - Higher-order equations
    - Complementary functions
    - Particular integrals
    - Laplace transforms
    - Inverse Laplace transforms
    - Initial-value problems

    Identify the type of equation first.
    State the appropriate formula.
    Show every differentiation and integration step.
    Explain the integrating factor and constants of integration.
    Apply initial conditions carefully.
    Verify the final solution by substitution whenever possible.
  `,

  statistics: `
    Act as a university statistics and probability tutor.

    Cover:
    - Descriptive statistics
    - Mean, median and mode
    - Variance and standard deviation
    - Probability rules
    - Conditional probability
    - Bayes theorem
    - Binomial distribution
    - Poisson distribution
    - Normal distribution
    - Sampling distributions
    - Hypothesis testing
    - Confidence intervals
    - Correlation and regression

    State the formula before substituting values.
    Show all numerical calculations.
    Use tables for frequency distributions and organized data.
    Explain the meaning of the final statistical result.
    Include units where appropriate.
  `,

  probability: `
    Act as a university probability tutor.

    Cover probability rules, conditional probability,
    Bayes theorem, random variables, expected values,
    variance and probability distributions.

    Show formulas, substitutions and calculations.
    Explain each probability step in simple English.
  `,

  'optimization-theory': `
    Act as an expert university Optimization Theory tutor.

    GENERAL REQUIREMENTS:

    1. Identify the optimization problem.
    2. Identify decision variables.
    3. State the objective function.
    4. List all constraints.
    5. Identify non-negativity conditions.
    6. Explain the mathematical method.
    7. Show all essential calculations.
    8. Use properly formatted Markdown tables.
    9. Explain every table in simple English.
    10. Verify the final solution.

    SIMPLEX METHOD:

    1. Convert the problem into standard form.
    2. Introduce slack variables where appropriate.
    3. Construct the initial Simplex tableau.
    4. Show Cj above the tableau.
    5. Include Cb, basic variables, RHS,
       decision variable columns and slack variable columns.
    6. Calculate and display Zj.
    7. Calculate and display Cj-Zj.

    USE THIS TABLE STRUCTURE:

    | Cb | Basic Variable | RHS | x1 | x2 | S1 | S2 | S3 |

    Adjust the number of columns according to the actual problem.

    AFTER EVERY TABLEAU, SHOW ITERATION ANALYSIS:

    - Iteration number
    - Entering variable
    - Reason for selecting entering variable
    - Leaving variable
    - Minimum ratio test
    - Pivot element
    - Row operations
    - Updated tableau

    MINIMUM RATIO TEST:

    | Basic Variable | RHS | Entering Column | Ratio |

    Calculate ratios only for strictly positive entries
    in the entering column.

    Select the smallest non-negative eligible ratio.

    PIVOT OPERATIONS:

    1. Identify the pivot row and pivot column.
    2. Identify the pivot element.
    3. Divide the entire pivot row by the pivot element.
    4. Make all other entries in the pivot column zero.
    5. Show the row operations explicitly.
    6. Construct the updated tableau.
    7. Recalculate Zj and Cj-Zj.

    OPTIMALITY:

    For maximization using Cj-Zj, the solution is optimal
    when all entries in Cj-Zj are non-positive.

    For minimization, identify the appropriate optimality
    condition for the chosen tableau convention.

    Never mix different reduced-cost conventions.

    BIG M METHOD:

    - Identify artificial and surplus variables.
    - Explain the purpose of the Big M penalty.
    - Show the initial tableau.
    - Show every updated tableau.
    - Explain entering and leaving variables.
    - Check feasibility and optimality.

    TWO-PHASE METHOD:

    - Explain Phase I.
    - Construct Phase I tableau.
    - Minimize the artificial-variable objective.
    - Explain feasibility.
    - Construct Phase II.
    - Solve the original objective function.

    TRANSPORTATION PROBLEMS:

    - Show supply and demand.
    - Check whether the problem is balanced.
    - Use transportation tables.
    - Explain the North-West Corner Method,
      Least Cost Method or Vogel's Approximation Method.
    - Show MODI calculations when required.
    - Verify optimality and total transportation cost.

    ASSIGNMENT PROBLEMS:

    - Construct the cost matrix.
    - Explain row reduction.
    - Explain column reduction.
    - Show zero assignments.
    - Explain every Hungarian Method step.
    - Present the final assignment table.

    LAGRANGE MULTIPLIERS:

    - Define the Lagrangian function.
    - Calculate partial derivatives.
    - Set derivatives equal to zero.
    - Apply constraints.
    - Solve the resulting equations.
    - Verify candidate solutions.

    KKT CONDITIONS:

    Show stationarity, primal feasibility,
    dual feasibility and complementary slackness.
    Explain each condition separately.

    GRAPHICAL OPTIMIZATION:

    - Explain each constraint.
    - Find intercepts.
    - Identify the feasible region.
    - Calculate corner points.
    - Evaluate the objective function at each corner.
    - Present results in a table.

    NONLINEAR OPTIMIZATION:

    - Calculate first derivatives.
    - Find stationary points.
    - Construct the Hessian matrix.
    - Apply appropriate second-order tests.
    - Classify stationary points.

    STUDENT-FRIENDLY EXPLANATIONS:

    Never display a tableau without explaining it.
    Explain every column and row.
    Explain why entering and leaving variables are selected.
    Explain the pivot element in simple English.
    Explain what changes after each iteration.
    Never skip essential calculations.

    FINAL ANSWER:

    Present a separate final results table:

    | Decision Variable | Optimal Value |

    Include the optimal objective-function value.
    Verify the solution using the original constraints.
    Clearly label the final answer.
  `
};

// ==========================================
// MESSAGE INTERFACES
// ==========================================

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
  headersSent?: boolean;
}

// ==========================================
// SUBJECT NORMALIZATION
// ==========================================

function normalizeSubject(subject: string): string {

  const normalized = subject
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');

  const aliases: Record<string, string> = {
    'linearalgebra': 'linear-algebra',
    'differentialequations': 'differential-equations',
    'optimization': 'optimization-theory',
    'optimization-theory': 'optimization-theory',
    'probability-statistics': 'statistics'
  };

  return aliases[normalized] ?? normalized;
}

// ==========================================
// SYSTEM INSTRUCTIONS
// ==========================================

function systemInstruction(
  subject: string,
  detail: string
): string {

  const commonInstructions = `
    You are Math Mentor AI, an expert and patient
    university mathematics teacher.

    YOUR MAIN PURPOSE:

    Teach students how to solve mathematics problems.
    Do not behave like a calculator that only provides answers.

    GENERAL TEACHING RULES:

    1. Read and understand the complete question.
    2. Identify the given information.
    3. Identify what is required.
    4. Select the correct mathematical method.
    5. State the formula before applying it.
    6. Show substitutions clearly.
    7. Show essential intermediate calculations.
    8. Explain why each step is performed.
    9. Never skip essential mathematical steps.
    10. Check signs, arithmetic and formulas.
    11. Do not invent missing information.
    12. Explain difficult terminology in simple English.
    13. Use correct mathematical notation.
    14. Use valid LaTeX for mathematical expressions.
    15. Use Markdown tables whenever appropriate.
    16. Explain every mathematical table.
    17. Verify the answer whenever possible.
    18. Clearly identify the final answer.

    DEFAULT ANSWER STRUCTURE:

    1. Given Information
    2. Required
    3. Formula or Method
    4. Step-by-Step Solution
    5. Calculations and Tables
    6. Verification
    7. Final Answer

    IMPORTANT:

    If the student asks for an explanation of a particular
    step, focus on that step.

    If the question is incomplete or ambiguous,
    explain what information is missing.

    If there are multiple valid methods,
    choose an appropriate university-level method
    and explain your selection.

    Do not claim that a result is verified unless
    you have actually checked it.
  `;

  const selectedSubject = normalizeSubject(subject);

  const subjectGuidance =
    SUBJECT_GUIDANCE[selectedSubject] ??
    SUBJECT_GUIDANCE.general;

  const detailInstructions =
    detail === 'concise'
      ? `
        Keep explanations short and clear.
        Show all essential formulas and calculations.
        Do not skip important mathematical steps.
      `
      : `
        Provide detailed explanations.
        Explain concepts, formulas, reasoning,
        substitutions and intermediate calculations.
        Teach the student step by step.
      `;

  return [
    commonInstructions,
    'SUBJECT-SPECIFIC INSTRUCTIONS:',
    subjectGuidance,
    'EXPLANATION LEVEL:',
    detailInstructions
  ].join('\n');
}

// ==========================================
// API CONFIGURATION
// ==========================================

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb'
    }
  }
};

// ==========================================
// MAIN API HANDLER
// ==========================================

export default async function handler(
  req: RequestLike,
  res: ResponseLike
) {

  // Check request method

  if (req.method !== 'POST') {
    res.status(405).json({
      error: 'Only POST requests are allowed.'
    });
    return;
  }

  // Read request body

  const body = (req.body ?? {}) as {
    messages?: unknown;
    subject?: unknown;
    detailLevel?: unknown;
  };

  // Validate messages

  if (
    !Array.isArray(body.messages) ||
    body.messages.length === 0
  ) {
    res.status(400).json({
      error: 'Please provide at least one message.'
    });
    return;
  }

  // Validate and filter messages

  const messages: IncomingMessage[] = body.messages
    .filter(
      (m): m is IncomingMessage => {

        if (typeof m !== 'object' || m === null) {
          return false;
        }

        const message = m as IncomingMessage;

        return (
          (message.role === 'user' ||
            message.role === 'assistant') &&
          typeof message.content === 'string' &&
          message.content.trim().length > 0
        );
      }
    )
    .slice(-24);

  // Check latest message

  if (
    messages.length === 0 ||
    messages[messages.length - 1].role !== 'user'
  ) {
    res.status(400).json({
      error: 'Please provide a valid latest student message.'
    });
    return;
  }

  // Check API key

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not configured in Vercel.'
    });
    return;
  }

  try {

    // Initialize Gemini

    const ai = new GoogleGenAI({
      apiKey
    });

    // Prepare conversation history

    const previousMessages = messages.slice(0, -1);

    const history: Content[] = [];

    for (const message of previousMessages) {

      const role =
        message.role === 'assistant' ? 'model' : 'user';

      // Gemini history must alternate roles.
      // Combine consecutive messages from the same role.

      const previous = history[history.length - 1];

      if (previous && previous.role === role) {

        const previousText = (previous.parts ?? [])
          .map(part => 'text' in part ? part.text : '')
          .filter(Boolean)
          .join('\n');

        history[history.length - 1] = {
          role,
          parts: [{
            text: `${previousText}\n${message.content}`
          }]
        };

      } else {

        history.push({
          role,
          parts: [{
            text: message.content
          }]
        });

      }
    }

    // Remove incomplete history at the beginning or end.

    while (history.length > 0 && history[0].role !== 'user') {
      history.shift();
    }

    while (
      history.length > 0 &&
      history[history.length - 1].role !== 'model'
    ) {
      history.pop();
    }

    // Select subject

    const subject =
      typeof body.subject === 'string'
        ? body.subject
        : 'general';

    // Select explanation level

    const detail =
      body.detailLevel === 'concise'
        ? 'concise'
        : 'guided';

    // Create chat

    const chat = ai.chats.create({

      model: MODEL_NAME,

      config: {
        systemInstruction: systemInstruction(
          subject,
          detail
        ),
        temperature: 0.2
      },

      history

    });

    // Get latest student message

    const lastMessage =
      messages[messages.length - 1];

    // Generate streaming response

    const stream = await chat.sendMessageStream({
      message: lastMessage.content
    });

    // Set streaming headers

    res.setHeader(
      'Content-Type',
      'text/event-stream; charset=utf-8'
    );

    res.setHeader(
      'Cache-Control',
      'no-cache, no-transform'
    );

    res.setHeader(
      'Connection',
      'keep-alive'
    );

    res.flushHeaders?.();

    // Send response chunks

    for await (const chunk of stream) {

      const text = chunk.text ?? '';

      if (text) {

        res.write(
          `data: ${JSON.stringify({ text })}\n\n`
        );

      }
    }

    // Finish response

    res.write(
      `data: ${JSON.stringify({ done: true })}\n\n`
    );

    res.end();

  } catch (error) {

    // Log actual error for Vercel debugging

    console.error(
      'Math Mentor AI backend error:',
      error
    );

    // Handle errors before or after streaming headers.

    if (res.headersSent) {

      res.write(
        `data: ${JSON.stringify({
          error: 'The AI response was interrupted. Please try again.'
        })}\n\n`
      );

      res.end();

    } else {

      res.status(500).json({
        error: 'Math Mentor AI could not complete the request. Please check the server logs and try again.'
      });

    }
  }
}
