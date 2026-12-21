import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Zap } from 'lucide-react';

interface GameSetupProps {
  onStartGame: (options: {
    gameType: string | 'all';
    difficulty: 'easy' | 'medium' | 'hard' | 'all';
    questionCount: number;
    category?: string;
  }) => void;
  isLoading: boolean;
}

export function GameSetup({ onStartGame, isLoading }: GameSetupProps) {
  const [gameType, setGameType] = useState<string | 'all'>('all');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'all'>('all');
  const [questionCount, setQuestionCount] = useState(10);
  const [category, setCategory] = useState<string>('all');

  const handleStartGame = () => {
    onStartGame({ gameType, difficulty, questionCount, category });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Start New Game</h1>
        <p className="text-slate-400">Choose your game settings and test your Scripture knowledge</p>
      </div>

      <Card className="bibleline-feature-card bibleline-game-settings bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100">Game Settings</CardTitle>
          <CardDescription className="text-slate-400">Customize your trivia experience</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">Game Type</label>
              <Select value={gameType} onValueChange={(value: string) => setGameType(value as string | 'all')}>
                <SelectTrigger className="bibleline-game-select min-h-11 w-full bg-slate-900 text-base font-medium text-slate-50 focus-visible:ring-sky-400/40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-600 text-slate-100 [&_[role=option]]:min-h-10 [&_[role=option]]:text-base [&_[role=option][data-state=checked]]:bg-sky-950 [&_[role=option][data-state=checked]]:text-sky-200 [&_[role=option][data-highlighted]]:bg-slate-700 [&_[role=option][data-highlighted]]:text-white">
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                  <SelectItem value="true_false">True/False</SelectItem>
                  <SelectItem value="fill_blank">Fill in the Blank</SelectItem>
                  <SelectItem value="timed_challenge">Timed Challenge</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">Category</label>
              <Select value={category} onValueChange={(value: string) => setCategory(value)}>
                <SelectTrigger className="bibleline-game-select min-h-11 w-full bg-slate-900 text-base font-medium text-slate-50 focus-visible:ring-sky-400/40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-600 text-slate-100 [&_[role=option]]:min-h-10 [&_[role=option]]:text-base [&_[role=option][data-state=checked]]:bg-sky-950 [&_[role=option][data-state=checked]]:text-sky-200 [&_[role=option][data-highlighted]]:bg-slate-700 [&_[role=option][data-highlighted]]:text-white">
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="People">People</SelectItem>
                  <SelectItem value="Miracles">Miracles</SelectItem>
                  <SelectItem value="Salvation">Salvation</SelectItem>
                  <SelectItem value="History">History</SelectItem>
                  <SelectItem value="Prophecy">Prophecy</SelectItem>
                  <SelectItem value="Wisdom">Wisdom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">Difficulty</label>
              <Select value={difficulty} onValueChange={(value: string) => setDifficulty(value as 'easy' | 'medium' | 'hard' | 'all')}>
                <SelectTrigger className="bibleline-game-select min-h-11 w-full bg-slate-900 text-base font-medium text-slate-50 focus-visible:ring-sky-400/40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-600 text-slate-100 [&_[role=option]]:min-h-10 [&_[role=option]]:text-base [&_[role=option][data-state=checked]]:bg-sky-950 [&_[role=option][data-state=checked]]:text-sky-200 [&_[role=option][data-highlighted]]:bg-slate-700 [&_[role=option][data-highlighted]]:text-white">
                  <SelectItem value="all">All Difficulties</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-200">Number of Questions</label>
              <Select value={questionCount.toString()} onValueChange={(value) => setQuestionCount(parseInt(value))}>
                <SelectTrigger className="bibleline-game-select min-h-11 w-full bg-slate-900 text-base font-medium text-slate-50 focus-visible:ring-sky-400/40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-600 text-slate-100 [&_[role=option]]:min-h-10 [&_[role=option]]:text-base [&_[role=option][data-state=checked]]:bg-sky-950 [&_[role=option][data-state=checked]]:text-sky-200 [&_[role=option][data-highlighted]]:bg-slate-700 [&_[role=option][data-highlighted]]:text-white">
                  <SelectItem value="5">5 Questions</SelectItem>
                  <SelectItem value="10">10 Questions</SelectItem>
                  <SelectItem value="15">15 Questions</SelectItem>
                  <SelectItem value="20">20 Questions</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button 
            onClick={handleStartGame} 
            disabled={isLoading} 
            className="w-full bg-sky-600 hover:bg-sky-500 text-base font-medium text-white"
            size="lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Starting Game...
              </>
            ) : (
              <>
                <Zap className="mr-2 size-4" />
                Start Game
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
