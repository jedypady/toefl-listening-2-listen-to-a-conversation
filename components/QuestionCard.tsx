
import React from 'react';
import { type Question } from '../types';

interface QuestionCardProps {
  question: Question;
  questionIndex: number;
  selectedAnswer: number | null;
  onAnswerSelect: (questionIndex: number, optionIndex: number) => void;
  showResult: boolean;
}

const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  questionIndex,
  selectedAnswer,
  onAnswerSelect,
  showResult,
}) => {
  const getOptionClasses = (optionIndex: number) => {
    let baseClasses = "w-full text-left p-4 my-2 border rounded-lg transition-all duration-200 cursor-pointer";
    if (showResult) {
      const isCorrect = optionIndex === question.correctAnswerIndex;
      const isSelected = optionIndex === selectedAnswer;

      if (isCorrect) {
        return `${baseClasses} bg-green-100 dark:bg-green-900 border-green-500 dark:border-green-400 text-green-800 dark:text-green-200 font-bold`;
      }
      if (isSelected && !isCorrect) {
        return `${baseClasses} bg-red-100 dark:bg-red-900 border-red-500 dark:border-red-400 text-red-800 dark:text-red-200`;
      }
      return `${baseClasses} bg-slate-100 dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400`;
    }
    
    if (selectedAnswer === optionIndex) {
      return `${baseClasses} bg-indigo-100 dark:bg-indigo-900 border-indigo-500 ring-2 ring-indigo-500`;
    }
    
    return `${baseClasses} bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:bg-indigo-50 dark:hover:bg-slate-700`;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
        {questionIndex + 1}. {question.questionText}
      </h3>
      <div>
        {question.options.map((option, i) => (
          <button
            key={i}
            onClick={() => onAnswerSelect(questionIndex, i)}
            className={getOptionClasses(i)}
            disabled={showResult}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuestionCard;
