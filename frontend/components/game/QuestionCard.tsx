import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Clock } from 'lucide-react';

interface Question {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  verse_reference?: string;
  explanation?: string;
  game_type: 'multiple_choice' | 'true_false' | 'fill_blank' | 'timed_challenge';
}

interface QuestionCardProps {
  question: Question;
  onSubmitAnswer: (answer: string) => void;
  isSubmitting: boolean;
}

export function QuestionCard({ question, onSubmitAnswer, isSubmitting }: QuestionCardProps) {
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;

    let answer = userAnswer;

    // For multiple choice and true/false, use the selected option
    if ((question.game_type === 'multiple_choice' || question.game_type === 'true_false') && selectedOptionIndex !== null && question.options) {
      answer = question.options[selectedOptionIndex] || '';
    }

    if (!answer.trim()) {
      return;
    }

    console.log('Submitting answer:', answer.trim());
    onSubmitAnswer(answer.trim());
  }, [isSubmitting, userAnswer, question.game_type, question.options, selectedOptionIndex, onSubmitAnswer]);

  // Initialize timer for timed challenges and reset form when question changes
  useEffect(() => {
    setUserAnswer('');
    setSelectedOptionIndex(null);
    
    if (question.game_type === 'timed_challenge') {
      setTimeLeft(30); // 30 seconds for timed challenges
    } else {
      setTimeLeft(null);
    }
  }, [question]);

  // Timer countdown for timed challenges
  useEffect(() => {
    if (question.game_type === 'timed_challenge' && timeLeft !== null && timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) {
      // Auto-submit when time runs out
      handleSubmit();
    }
  }, [timeLeft, question.game_type, handleSubmit]);

  const handleOptionClick = (index: number) => {
    if (!question.options || index >= question.options.length) return;
    
    if (question.game_type === 'timed_challenge') {
      // For timed challenges, auto-submit on click
      setSelectedOptionIndex(index);
      const answer = question.options[index] || '';
      onSubmitAnswer(answer);
    } else {
      setSelectedOptionIndex(index);
    }
  };

  return (
    <div className="space-y-6">
      {/* Timer for timed challenges */}
      {question.game_type === 'timed_challenge' && timeLeft !== null && (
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
            <div className="flex space-x-2">
              <Badge variant="outline" className="text-slate-300 border-slate-600">
                {question.category}
              </Badge>
              <Badge variant="outline" className="text-sky-300 border-sky-600">
                {question.game_type.replace('_', ' ')}
              </Badge>
            </div>
          </div>
          <CardTitle className="text-xl text-slate-100">{question.question}</CardTitle>
          {question.verse_reference && (
            <CardDescription className="text-slate-400">
              Reference: {question.verse_reference}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Multiple Choice and True/False */}
          {(question.game_type === 'multiple_choice' || question.game_type === 'true_false' || question.game_type === 'timed_challenge') && question.options && question.options.length > 0 && (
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
          {question.game_type === 'fill_blank' && (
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

          {/* Submit Button (not for timed challenges) */}
          {question.game_type !== 'timed_challenge' && (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || (question.options && question.options.length > 0 && selectedOptionIndex === null && question.game_type !== 'fill_blank')}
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
