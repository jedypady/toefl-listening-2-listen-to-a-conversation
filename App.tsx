
import React, { useState, useCallback, useEffect } from 'react';
import { type ConversationLine, type Question, type GameState, type SpeakerProfile } from './types';
import { generateConversationScript, generateConversationAudio, generateQuestions } from './services/geminiService';
import Header from './components/Header';
import LoadingIndicator from './components/LoadingIndicator';
import AudioPlayer from './components/AudioPlayer';
import QuestionCard from './components/QuestionCard';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const [conversationScript, setConversationScript] = useState<ConversationLine[]>([]);
  const [speakers, setSpeakers] = useState<SpeakerProfile[]>([]);
  const [conversationAudio, setConversationAudio] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);

  const resetState = useCallback(() => {
    setGameState('idle');
    setLoadingMessage('');
    setError(null);
    setConversationScript([]);
    setConversationAudio(null);
    setQuestions([]);
    setUserAnswers([]);
    setSpeakers([]);
  }, []);

  const startNewConversation = useCallback(async () => {
    setGameState('loading');
    setError(null);

    try {
      setLoadingMessage('Crafting a conversation script...');
      const { script, speakers: newSpeakers } = await generateConversationScript();
      setConversationScript(script);
      setSpeakers(newSpeakers);

      setLoadingMessage('Recording audio with AI voices...');
      const audioB64 = await generateConversationAudio(script, newSpeakers);
      setConversationAudio(audioB64);

      setLoadingMessage('Writing comprehension questions...');
      const generatedQuestions = await generateQuestions(script);
      setQuestions(generatedQuestions);
      setUserAnswers(new Array(generatedQuestions.length).fill(null));

      setGameState('listening');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred. Please try again.');
      setGameState('idle');
    } finally {
      setLoadingMessage('');
    }
  }, []);

  const handleAnswerSelect = (questionIndex: number, optionIndex: number) => {
    setUserAnswers(prev => {
      const newAnswers = [...prev];
      newAnswers[questionIndex] = optionIndex;
      return newAnswers;
    });
  };

  const calculateScore = () => {
    return questions.reduce((score, question, index) => {
      return score + (userAnswers[index] === question.correctAnswerIndex ? 1 : 0);
    }, 0);
  };

  const allQuestionsAnswered = userAnswers.every(answer => answer !== null);

  const renderContent = () => {
    switch (gameState) {
      case 'loading':
        return <LoadingIndicator message={loadingMessage} />;
      case 'listening':
        return (
          <div className="w-full max-w-2xl mx-auto text-center">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">Listen to the Conversation</h2>
            <p className="text-slate-600 dark:text-slate-400 mb-8">Pay close attention to the details. You will answer questions after listening.</p>
            {conversationAudio && <AudioPlayer audioBase64={conversationAudio} />}
            <button
              onClick={() => setGameState('answering')}
              className="mt-8 w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform transform hover:scale-105"
            >
              I'm Ready to Answer
            </button>
          </div>
        );
      case 'answering':
      case 'results':
        return (
          <div className="w-full max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-center text-slate-800 dark:text-slate-200 mb-8">
              {gameState === 'results' ? `Results: You scored ${calculateScore()} out of ${questions.length}` : 'Answer the Questions'}
            </h2>
            <div className="space-y-6">
              {questions.map((q, i) => (
                <QuestionCard
                  key={i}
                  question={q}
                  questionIndex={i}
                  selectedAnswer={userAnswers[i]}
                  onAnswerSelect={handleAnswerSelect}
                  showResult={gameState === 'results'}
                />
              ))}
            </div>
            <div className="mt-8 text-center">
              {gameState === 'answering' ? (
                <button
                  onClick={() => setGameState('results')}
                  disabled={!allQuestionsAnswered}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all"
                >
                  Check My Answers
                </button>
              ) : (
                <button
                  onClick={resetState}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform transform hover:scale-105"
                >
                  Try Another Conversation
                </button>
              )}
            </div>
          </div>
        );
      case 'idle':
      default:
        return (
          <div className="text-center">
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <button
              onClick={startNewConversation}
              className="inline-flex items-center justify-center px-8 py-4 border border-transparent text-lg font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform transform hover:scale-105"
            >
              Start Learning
            </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans">
      <Header />
      <main className="container mx-auto px-4 py-8 sm:py-12 flex flex-col items-center justify-center flex-grow" style={{ minHeight: 'calc(100vh - 150px)' }}>
        {renderContent()}
      </main>
      <footer className="text-center py-4 text-slate-500 dark:text-slate-400 text-sm">
        <p>Powered by Google Gemini</p>
      </footer>
    </div>
  );
};

export default App;
