import { useState } from 'react';
import { ArrowRight, BookOpen, Calculator, Check, ChevronRight } from 'lucide-react';
import {
  MATH_SUBJECTS,
  MathSubjectId,
  SAMPLE_PROBLEMS,
  SampleProblem,
} from '../data/mathTopics';
import { MathContent } from './MathContent';

interface WelcomePageProps {
  onStartChat: (subject?: MathSubjectId, initialPrompt?: string) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_math_mentor_1796291947675.jpg';

export function WelcomePage({ onStartChat }: WelcomePageProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const featuredSubjects = MATH_SUBJECTS.filter((s) => s.id !== 'general');

  const handleSampleClick = (problem: SampleProblem) => {
    onStartChat(problem.subject, problem.prompt);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-slate-50/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Math Mentor AI
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#subjects"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Subjects
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#samples"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sample Problems
            </a>
            <button
              type="button"
              onClick={() => onStartChat('general')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tutor Chat
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onStartChat('general')}
              className="min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Start Tutoring
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-blue-700 tracking-wide mb-3">
                University Mathematics Tutor · Plain-English Explanations
              </p>
              <h1
                className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.15] tracking-tight text-slate-900 mb-5"
                style={{ textWrap: 'balance' }}
              >
                Master university math, one clear step at a time.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                Get patient, step-by-step help across college algebra, calculus, differential
                equations, linear algebra, and statistics. Every proof and calculation is broken
                down in simple English with properly formatted equations.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-10">
                <button
                  type="button"
                  onClick={() => onStartChat('general')}
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 text-sm sm:text-base font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0"
                >
                  Open Math Mentor Chat
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="#samples"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-3 text-sm sm:text-base font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Try a Sample Problem
                </a>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
                <div>
                  <dt className="text-xs text-slate-500 mb-1">Core Areas</dt>
                  <dd className="text-sm font-semibold text-slate-900 tabular-nums">
                    4 University Tracks
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 mb-1">Notation</dt>
                  <dd className="text-sm font-semibold text-slate-900">KaTeX Typesetting</dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="text-xs text-slate-500 mb-1">Explanation Style</dt>
                  <dd className="text-sm font-semibold text-slate-900">Simple English Steps</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6 flex flex-col">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full">
                <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                  {!imageFailed ? (
                    <img
                      src={HERO_IMAGE_PATH}
                      alt="University mathematics study desk with compass, fountain pen, and coordinate curves"
                      referrerPolicy="no-referrer"
                      onError={() => setImageFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 flex flex-col items-center justify-center p-8 text-center">
                      <Calculator className="w-10 h-10 text-blue-700 mb-3" aria-hidden="true" />
                      <p className="font-[family-name:var(--font-display)] text-lg font-medium text-slate-900">
                        Step-by-Step Mathematical Clarity
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        Algebra · Calculus · Linear Algebra · Statistics
                      </p>
                    </div>
                  )}
                </div>

                {/* Live KaTeX Preview Footer inside Hero Card */}
                <div className="p-5 sm:p-6 bg-white border-t border-slate-200 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 text-xs text-slate-500 mb-2">
                      <span>Sample Step-by-Step Preview</span>
                      <span>Differential Equations</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 mb-2">
                      Characteristic equation for <span className="font-mono text-xs">y'' - 5y' + 6y = 0</span>
                    </p>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 overflow-x-auto">
                      <MathContent
                        content={
                          '$$r^2 - 5r + 6 = 0 \\implies (r - 2)(r - 3) = 0 \\implies y(x) = C_1 e^{2x} + C_2 e^{3x}$$'
                        }
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                    In simple English: replace each derivative with a power of $r$, factor the
                    quadratic to find $r = 2$ and $r = 3$, then combine both exponential solutions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Subjects Covered */}
        <section id="subjects" className="border-t border-slate-200 bg-white py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-blue-700 mb-2">Curriculum Coverage</p>
              <h2
                className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900 mb-3"
                style={{ textWrap: 'balance' }}
              >
                Focused support across core university courses
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Select a subject below to launch the tutor with specialized mathematical guidance and
                worked starter problems.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {featuredSubjects.map((subject) => (
                <article
                  key={subject.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-4 mb-2">
                      <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-slate-900">
                        {subject.indexLabel} {subject.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mb-4">{subject.metaLabel}</p>
                    <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed mb-5">
                      {subject.summary}
                    </p>

                    <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 mb-5 overflow-x-auto">
                      <MathContent content={subject.previewFormula} />
                    </div>

                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
                      {subject.topics.map((topic) => (
                        <li key={topic} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                          <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
                    <span className="text-xs text-slate-500">Plain-English walkthroughs</span>
                    <button
                      type="button"
                      onClick={() => onStartChat(subject.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-sm font-medium text-blue-700 bg-white border border-slate-200 hover:border-blue-700 hover:bg-blue-50/50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Practice in Chat
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-slate-200 bg-slate-50 py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-blue-700 mb-2">Study Workflow</p>
              <h2
                className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900 mb-3"
                style={{ textWrap: 'balance' }}
              >
                Designed to help you actually understand the math
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Instead of skipping straight to a final number, Math Mentor AI explains every
                transition clearly so you can follow along and reproduce it on exams.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium text-blue-700 mb-3 tabular-nums">
                  01
                </p>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  Type or insert math easily
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Write questions in everyday English, paste homework expressions, or use the
                  built-in symbol bar for integrals, limits, and matrices.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium text-blue-700 mb-3 tabular-nums">
                  02
                </p>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  Follow plain-English steps
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every solution is broken into numbered steps with crisp KaTeX equations and clear
                  explanations of why each formula or rule applies.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium text-blue-700 mb-3 tabular-nums">
                  03
                </p>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  Ask follow-up questions
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Stuck on step 2? Ask why a sign flipped, check your own attempt, or switch between
                  detailed walkthroughs and concise exam checks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Sample Problems */}
        <section id="samples" className="border-t border-slate-200 bg-white py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-blue-700 mb-2">Try It Live</p>
                <h2
                  className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900"
                  style={{ textWrap: 'balance' }}
                >
                  Launch a sample university problem
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onStartChat('general')}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Ask Your Own Question
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {SAMPLE_PROBLEMS.map((problem) => (
                <div
                  key={problem.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-medium text-slate-700">{problem.subjectLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{problem.levelLabel}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-4">
                      {problem.title}
                    </h3>
                    <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 mb-5 overflow-x-auto">
                      <MathContent content={problem.equationLatex} />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSampleClick(problem)}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Solve Step by Step
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-500">
          <p className="font-[family-name:var(--font-display)] font-medium text-slate-700">
            Math Mentor AI
          </p>
          <p>
            University Mathematics Tutoring · Algebra, Calculus, Differential Equations, Linear
            Algebra & Statistics
          </p>
        </div>
      </footer>
    </div>
  );
}
