import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { Question } from '~backend/trivia/questions';
import { Clock } from 'lucide-react';
import { usePCMS } from '../../contexts/PCMSContext';

interface QuestionCardProps {
  question: Question;
  onSubmitAnswer: (answer: string) => void;
  isSubmitting: boolean;
}

export function QuestionCard({ question, onSubmitAnswer, isSubmitting }: QuestionCardProps) {
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const { trackActivity } = usePCMS();

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;

    let answer = userAnswer;

    // For multiple choice and true/false, use the selected option
    if ((question.type === 'multiple_choice' || question.type === 'true_false') && selectedOptionIndex !== null && question.options) {
      answer = question.options[selectedOptionIndex] || '';
    }

    if (!answer.trim()) {
      return;
    }

    // Track activity before submitting
    try {
      await trackActivity('question_answered', `${question.id}`);
    } catch (error) {
      console.error('Failed to track activity:', error);
    }

    onSubmitAnswer(answer.trim());
  }, [isSubmitting, userAnswer, question.type, question.options, question.id, selectedOptionIndex, trackActivity, onSubmitAnswer]);

  // Initialize timer for timed challenges
  useEffect(() => {
    if (question.type === 'timed_challenge') {
      setTimeLeft(question.timeLimit || 30);
    } else {
      setTimeLeft(null);
    }
    setUserAnswer('');
    setSelectedOptionIndex(null);
  }, [question]);

  // Timer countdown for timed challenges
  useEffect(() => {
    if (question.type === 'timed_challenge' && timeLeft !== null && timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) {
      handleSubmit();
    }
  }, [timeLeft, question.type, handleSubmit]);

  const handleOptionClick = async (index: number) => {
    if (!question.options || index >= question.options.length) return;
    
    if (question.type === 'timed_challenge') {
      setSelectedOptionIndex(index);
      const answer = question.options[index] || '';
      
      // Track activity for timed challenges
      try {
        await trackActivity('question_answered', `${question.id}`);
      } catch (error) {
        console.error('Failed to track activity:', error);
      }
      
      onSubmitAnswer(answer);
    } else {
      setSelectedOptionIndex(index);
    }
  };

  return (
    <div className="space-y-6">
      {/* Timer for timed challenges */}
      {question.type === 'timed_challenge' && timeLeft !== null && (
        <Card className="bg-red-900/20 border-red-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-center space-x-2 text-red-300">
              <Clock className="h-5 w-5" />
              <span className="font-bold text-lg">{timeLeft}s</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Question */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-slate-300 border-slate-600">
              {question.difficulty}
            </Badge>
            <Badge variant="outline" className="text-slate-300 border-slate-600">
              {question.category}
            </Badge>
          </div>
          <CardTitle className="text-xl text-slate-100">{question.prompt}</CardTitle>
          <CardDescription className="text-slate-400">
            Reference: {question.verseRef} • {question.xp} XP
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Multiple Choice / True False */}
          {(question.type === 'multiple_choice' || question.type === 'true_false') && question.options && (
            <div className="space-y-2">
              {question.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleOptionClick(index)}
                  className={`w-full p-3 text-left rounded-lg border transition-colors ${
                    selectedOptionIndex === index
                      ? 'bg-sky-600 border-sky-500 text-white'
                      : 'bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          )}

          {/* Fill in the Blank */}
          {question.type === 'fill_blank' && (
            <Input
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Enter your answer..."
              className="bg-slate-700 border-slate-600 text-slate-200"
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
          )}

          {/* Timed Challenge */}
          {question.type === 'timed_challenge' && question.options && (
            <div className="space-y-2">
              {question.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleOptionClick(index)}
                  className="w-full p-3 text-left rounded-lg border bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600 transition-colors"
                >
                  {option}
                </button>
              ))}
            </div>
          )}

          {/* Submit Button (not for timed challenges) */}
          {question.type !== 'timed_challenge' && (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full bg-sky-600 hover:bg-sky-500 text-white"
              size="lg"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Submitting...
                </>
              ) : (
                'Submit Answer'
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
