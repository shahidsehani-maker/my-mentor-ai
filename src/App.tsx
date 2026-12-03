import { useCallback, useState } from 'react';
import { ChatInterface } from './components/ChatInterface';
import { WelcomePage } from './components/WelcomePage';
import { MathSubjectId } from './data/mathTopics';

export default function App() {
  const [view, setView] = useState<'welcome' | 'chat'>('welcome');
  const [selectedSubject, setSelectedSubject] = useState<MathSubjectId>('general');
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const handleStartChat = useCallback(
    (subject: MathSubjectId = 'general', initialPrompt?: string) => {
      setSelectedSubject(subject);
      setPendingPrompt(initialPrompt ?? null);
      setView('chat');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  const handlePendingPromptConsumed = useCallback(() => {
    setPendingPrompt(null);
  }, []);

  if (view === 'chat') {
    return (
      <ChatInterface
        initialSubject={selectedSubject}
        pendingPrompt={pendingPrompt}
        onPendingPromptConsumed={handlePendingPromptConsumed}
        onBackToWelcome={() => setView('welcome')}
      />
    );
  }

  return <WelcomePage onStartChat={handleStartChat} />;
}
