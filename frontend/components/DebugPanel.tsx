import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '../contexts/AuthContext';
import { AlertTriangle, Database, CheckCircle, Play } from 'lucide-react';

export function DebugPanel() {
  const { getAuthenticatedBackend, isSignedIn } = useAuth();
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<string | null>(null);
  const [testGameResult, setTestGameResult] = useState<string | null>(null);
  const [isTestingGame, setIsTestingGame] = useState(false);

  const seedDatabase = async () => {
    if (!isSignedIn) return;
    
    setIsSeeding(true);
    setSeedResult(null);
    
    try {
      const backend = getAuthenticatedBackend();
      const result = await backend.trivia.seedQuestions();
      setSeedResult(`✅ ${result.message}`);
    } catch (error: any) {
      setSeedResult(`❌ Error: ${error.message}`);
    } finally {
      setIsSeeding(false);
    }
  };

  const testGameFlow = async () => {
    if (!isSignedIn) return;
    
    setIsTestingGame(true);
    setTestGameResult(null);
    
    try {
      const backend = getAuthenticatedBackend();
      
      // Test 1: Get questions
      const questionsResult = await backend.trivia.getQuestions({
        limit: 5
      });
      
      if (questionsResult.questions.length === 0) {
        setTestGameResult('❌ No questions available - database needs seeding');
        return;
      }
      
      // Test 2: Start game
      const gameResult = await backend.game.startGame({
        questionCount: 2
      });
      
      if (!gameResult.sessionId) {
        setTestGameResult('❌ Failed to start game session');
        return;
      }
      
      // Test 3: Submit answer
      const firstQuestion = gameResult.questions[0];
      const answerResult = await backend.game.submitAnswer({
        sessionId: gameResult.sessionId,
        questionId: firstQuestion.id,
        answer: firstQuestion.correctAnswer
      });
      
      setTestGameResult(
        `✅ Game flow test passed!\n` +
        `- Found ${questionsResult.questions.length} questions\n` +
        `- Started game session: ${gameResult.sessionId}\n` +
        `- Submitted answer: ${answerResult.isCorrect ? 'Correct' : 'Incorrect'}\n` +
        `- XP earned: ${answerResult.xpEarned}`
      );
      
    } catch (error: any) {
      setTestGameResult(`❌ Game flow error: ${error.message}`);
    } finally {
      setIsTestingGame(false);
    }
  };

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <Card className="bg-purple-900/20 border-purple-500/30 mb-6">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-purple-400" />
          <CardTitle className="text-purple-400">Debug Panel (Development)</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Button
              onClick={seedDatabase}
              disabled={!isSignedIn || isSeeding}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              {isSeeding ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Seeding...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Seed Database
                </>
              )}
            </Button>
            {seedResult && (
              <p className="text-xs text-slate-300 whitespace-pre-wrap">{seedResult}</p>
            )}
          </div>

          <div className="space-y-2">
            <Button
              onClick={testGameFlow}
              disabled={!isSignedIn || isTestingGame}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
              size="sm"
            >
              {isTestingGame ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Testing...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Test Game Flow
                </>
              )}
            </Button>
            {testGameResult && (
              <p className="text-xs text-slate-300 whitespace-pre-wrap">{testGameResult}</p>
            )}
          </div>
        </div>

        {!isSignedIn && (
          <p className="text-amber-400 text-sm flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Sign in to use debug tools
          </p>
        )}
      </CardContent>
    </Card>
  );
}