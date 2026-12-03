export type MathSubjectId =
  | 'general'
  | 'algebra'
  | 'calculus'
  | 'linear-algebra'
  | 'statistics';

export type DetailLevel = 'guided' | 'concise';

export interface SubjectDefinition {
  id: MathSubjectId;
  indexLabel: string;
  title: string;
  shortTitle: string;
  metaLabel: string;
  summary: string;
  topics: string[];
  previewFormula: string;
  samplePrompts: {
    label: string;
    prompt: string;
  }[];
}

export interface SampleProblem {
  id: string;
  subject: MathSubjectId;
  subjectLabel: string;
  levelLabel: string;
  title: string;
  equationLatex: string;
  prompt: string;
}

export interface MathSymbolSnippet {
  label: string;
  insert: string;
  title: string;
}

export const MATH_SUBJECTS: SubjectDefinition[] = [
  {
    id: 'general',
    indexLabel: '00.',
    title: 'All University Mathematics',
    shortTitle: 'All Subjects',
    metaLabel: 'Algebra · Calculus · Matrices · Statistics',
    summary:
      'Ask any undergraduate math question across courses and get structured, plain-English reasoning.',
    topics: ['Proof structure', 'Exam preparation', 'Homework checks', 'Concept intuition'],
    previewFormula: '$$e^{i\\pi} + 1 = 0$$',
    samplePrompts: [
      {
        label: 'Partial fractions',
        prompt: 'Decompose into partial fractions step by step: $\\frac{5x - 1}{x^2 - x - 2}$',
      },
      {
        label: 'First-order linear ODE',
        prompt: 'Solve the differential equation $\\frac{dy}{dx} + 2y = 6e^x$ with $y(0) = 3$.',
      },
      {
        label: 'Eigenvalues of a 2×2 matrix',
        prompt: 'Find the eigenvalues and eigenvectors of $A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$ in simple English.',
      },
      {
        label: 'Normal distribution z-score',
        prompt: 'Exam scores are normally distributed with $\\mu = 72$ and $\\sigma = 8$. What is $P(X > 84)$?',
      },
    ],
  },
  {
    id: 'algebra',
    indexLabel: '01.',
    title: 'Step-by-Step Algebra',
    shortTitle: 'Algebra',
    metaLabel: 'Equations · Polynomials · Logarithms',
    summary:
      'Clear algebraic manipulation without skipped steps—from factoring polynomials and logarithms to complex numbers and partial fractions.',
    topics: [
      'Systems of equations',
      'Exponential & log laws',
      'Rational expressions',
      'Complex numbers & roots',
    ],
    previewFormula: '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$',
    samplePrompts: [
      {
        label: 'Logarithmic equation',
        prompt: 'Solve for $x$ step by step: $\\log_2(x + 3) + \\log_2(x - 1) = 5$',
      },
      {
        label: 'Partial fraction decomposition',
        prompt: 'Break down $\\frac{3x + 7}{(x + 1)(x + 3)}$ into partial fractions and explain each step.',
      },
      {
        label: 'Rational inequality',
        prompt: 'Solve the inequality $\\frac{x - 2}{x + 4} \\ge 1$ and write the answer in interval notation.',
      },
    ],
  },
  {
    id: 'calculus',
    indexLabel: '02.',
    title: 'Calculus & Differential Equations',
    shortTitle: 'Calculus & ODEs',
    metaLabel: 'Derivatives · Integrals · ODEs',
    summary:
      'Understand limits, multivariable differentiation, integration methods, Taylor series, and ordinary differential equations intuitively.',
    topics: [
      'Integration by parts & u-sub',
      'Separable & linear ODEs',
      'Second-order ODEs',
      'Partial derivatives & gradients',
    ],
    previewFormula: '$$\\int_a^b f\'(x)\\,dx = f(b) - f(a)$$',
    samplePrompts: [
      {
        label: 'Integration by parts',
        prompt: 'Evaluate $\\int x^2 e^{3x}\\,dx$ step by step and explain why we choose each part.',
      },
      {
        label: 'Second-order homogeneous ODE',
        prompt: 'Solve $y\'\' - 5y\' + 6y = 0$ with $y(0) = 2$ and $y\'(0) = 5$ in simple English.',
      },
      {
        label: 'Multivariable gradient',
        prompt: 'Find the gradient $\\nabla f(1, 2)$ of $f(x, y) = x^2 y + e^{xy}$ and explain what it tells us.',
      },
    ],
  },
  {
    id: 'linear-algebra',
    indexLabel: '03.',
    title: 'Linear Algebra',
    shortTitle: 'Linear Algebra',
    metaLabel: 'Matrices · Vector Spaces · Eigenvalues',
    summary:
      'Build intuition for row reduction, determinants, rank, orthogonality, and eigenvalues with clean matrix notation.',
    topics: [
      'Gaussian elimination',
      'Determinants & inverses',
      'Null space & column space',
      'Eigenvalues & diagonalization',
    ],
    previewFormula: '$$A\\mathbf{v} = \\lambda\\mathbf{v}$$',
    samplePrompts: [
      {
        label: 'Gaussian elimination',
        prompt: 'Use row reduction to solve: $x + 2y - z = 3$, $2x + 5y + z = 11$, $-x + y + 2z = 2$.',
      },
      {
        label: 'Eigenvalues & eigenvectors',
        prompt: 'Find the eigenvalues and eigenvectors of $A = \\begin{pmatrix} 5 & -2 \\\\ -2 & 2 \\end{pmatrix}$ step by step.',
      },
      {
        label: 'Linear independence',
        prompt: 'Are the vectors $(1, 2, 0)$, $(2, 5, 1)$, and $(0, 1, 1)$ linearly independent? Explain plainly.',
      },
    ],
  },
  {
    id: 'statistics',
    indexLabel: '04.',
    title: 'Probability & Statistics',
    shortTitle: 'Statistics',
    metaLabel: 'Distributions · Hypothesis Tests · Bayes',
    summary:
      'Make sense of probability rules, Bayes’ theorem, expected value, confidence intervals, p-values, and regression.',
    topics: [
      'Bayes’ theorem & conditioning',
      'Normal & t-distributions',
      'Confidence intervals',
      'Hypothesis testing & p-values',
    ],
    previewFormula: '$$P(A \\mid B) = \\frac{P(B \\mid A)\\,P(A)}{P(B)}$$',
    samplePrompts: [
      {
        label: 'Bayes’ theorem problem',
        prompt:
          'A medical test is 95% accurate for sick patients and has a 4% false positive rate. If 2% of people have the condition, what is the probability someone who tests positive actually has it?',
      },
      {
        label: 'Confidence interval for mean',
        prompt:
          'A sample of $n = 36$ students has mean study time $\\bar{x} = 14.5$ hours and $s = 3.0$ hours. Find the 95% confidence interval.',
      },
      {
        label: 'Hypothesis test intuition',
        prompt: 'Explain what a p-value really means in simple English, using a coin-flipping example.',
      },
    ],
  },
];

export const SAMPLE_PROBLEMS: SampleProblem[] = [
  {
    id: 'sample-algebra',
    subject: 'algebra',
    subjectLabel: 'Algebra',
    levelLabel: 'Precalculus & College Algebra',
    title: 'Solve a logarithmic equation with domain checks',
    equationLatex: '$$\\log_2(x + 3) + \\log_2(x - 1) = 5$$',
    prompt: 'Solve for $x$ step by step and check for extraneous solutions: $\\log_2(x + 3) + \\log_2(x - 1) = 5$',
  },
  {
    id: 'sample-ode',
    subject: 'calculus',
    subjectLabel: 'Calculus & ODEs',
    levelLabel: 'Differential Equations',
    title: 'Solve a second-order initial value problem',
    equationLatex: '$$y\'\' - 4y\' + 3y = 0, \\quad y(0) = 2,\\; y\'(0) = 4$$',
    prompt:
      'Solve the second-order differential equation $y\'\' - 4y\' + 3y = 0$ with $y(0) = 2$ and $y\'(0) = 4$. Explain each step in simple English.',
  },
  {
    id: 'sample-linalg',
    subject: 'linear-algebra',
    subjectLabel: 'Linear Algebra',
    levelLabel: 'Matrix Theory',
    title: 'Find eigenvalues and eigenvectors of a 2×2 matrix',
    equationLatex: '$$A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$$',
    prompt:
      'Find the eigenvalues and corresponding eigenvectors of $A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$ and explain what they mean geometrically.',
  },
  {
    id: 'sample-stats',
    subject: 'statistics',
    subjectLabel: 'Statistics',
    levelLabel: 'Inferential Statistics',
    title: 'Compute a 95% confidence interval from sample data',
    equationLatex: '$$\\bar{x} \\pm t^* \\frac{s}{\\sqrt{n}}$$',
    prompt:
      'A random sample of $n = 25$ batteries has average life $\\bar{x} = 42.0$ hours and sample standard deviation $s = 5.0$ hours. Calculate a 95% confidence interval for the true mean.',
  },
];

export const MATH_SYMBOL_SNIPPETS: MathSymbolSnippet[] = [
  { label: '∫', insert: '\\int ', title: 'Integral' },
  { label: 'dy/dx', insert: '\\frac{dy}{dx}', title: 'Derivative' },
  { label: '∑', insert: '\\sum_{i=1}^{n} ', title: 'Summation' },
  { label: 'lim', insert: '\\lim_{x \\to 0} ', title: 'Limit' },
  { label: '∂', insert: '\\partial ', title: 'Partial derivative' },
  { label: '√', insert: '\\sqrt{}', title: 'Square root' },
  { label: 'a/b', insert: '\\frac{a}{b}', title: 'Fraction' },
  { label: 'x²', insert: '^2', title: 'Exponent' },
  { label: 'λ', insert: '\\lambda', title: 'Lambda' },
  { label: 'θ', insert: '\\theta', title: 'Theta' },
  { label: '∞', insert: '\\infty', title: 'Infinity' },
  { label: '2×2 Matrix', insert: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', title: '2x2 Matrix' },
];
