import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { QuestionType, QuestionDifficulty } from '~backend/trivia/questions';
import { Zap } from 'lucide-react';

interface GameSetupProps {
  onStartGame: (options: {
    gameType: QuestionType | 'all';
    difficulty: QuestionDifficulty | 'all';
    questionCount: number;
  }) => void;
  isLoading: boolean;
}

export function GameSetup({ onStartGame, isLoading }: GameSetupProps) {
  const [gameType, setGameType] = useState<QuestionType | 'all'>('all');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty | 'all'>('all');
  const [questionCount, setQuestionCount] = useState(10);

  const handleStartGame = () => {
    onStartGame({ gameType, difficulty, questionCount });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Start New Game</h1>
        <p className="text-slate-400">Choose your game settings and test your Scripture knowledge</p>
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100">Game Settings</CardTitle>
          <CardDescription className="text-slate-400">Customize your trivia experience</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">Game Type</label>
              <Select value={gameType} onValueChange={(value: QuestionType | 'all') => setGameType(value)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                  <SelectItem value="true_false">True/False</SelectItem>
                  <SelectItem value="fill_blank">Fill in the Blank</SelectItem>
                  <SelectItem value="timed_challenge">Timed Challenge</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">Difficulty</label>
              <Select value={difficulty} onValueChange={(value: QuestionDifficulty | 'all') => setDifficulty(value)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">All Difficulties</SelectItem>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-200">Number of Questions</label>
            <Select value={questionCount.toString()} onValueChange={(value) => setQuestionCount(parseInt(value))}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                <SelectItem value="5">5 Questions</SelectItem>
                <SelectItem value="10">10 Questions</SelectItem>
                <SelectItem value="15">15 Questions</SelectItem>
                <SelectItem value="20">20 Questions</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button 
            onClick={handleStartGame} 
            disabled={isLoading} 
            className="w-full bg-sky-600 hover:bg-sky-500 text-white"
            size="lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Starting Game...
              </>
            ) : (
              <>
                <Zap className="mr-2 h-5 w-5" />
                Start Game
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
