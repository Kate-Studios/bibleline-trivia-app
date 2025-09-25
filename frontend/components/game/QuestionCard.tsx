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
}

interface QuestionCardProps {
  question: Question;
  onSubmitAnswer: (answer: string) => void;
  isSubmitting: boolean;
}

export function QuestionCard({ question, onSubmitAnswer, isSubmitting }: QuestionCardProps) {
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;

    let answer = userAnswer;

    // For multiple choice, use the selected option
    if (selectedOptionIndex !== null && question.options) {
      answer = question.options[selectedOptionIndex] || '';
    }

    if (!answer.trim()) {
      return;
    }

    console.log('Submitting answer:', answer.trim());
    onSubmitAnswer(answer.trim());
  }, [isSubmitting, userAnswer, question.options, selectedOptionIndex, onSubmitAnswer]);

  // Reset form when question changes
  useEffect(() => {
    setUserAnswer('');
    setSelectedOptionIndex(null);
  }, [question]);

  const handleOptionClick = (index: number) => {
    if (!question.options || index >= question.options.length) return;
    setSelectedOptionIndex(index);
  };

  return (
    <div className="space-y-6">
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
          <CardTitle className="text-xl text-slate-100">{question.question}</CardTitle>
          {question.verse_reference && (
            <CardDescription className="text-slate-400">
              Reference: {question.verse_reference}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Multiple Choice */}
          {question.options && question.options.length > 0 && (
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

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || (question.options && selectedOptionIndex === null)}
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
        </CardContent>
      </Card>
    </div>
  );
}
