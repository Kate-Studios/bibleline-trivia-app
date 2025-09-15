import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { migrateQuestionsToSupabase } from '../scripts/migrateQuestions';
import { Database, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export function QuestionMigration() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message?: string; error?: string } | null>(null);

  const handleMigration = async () => {
    setIsLoading(true);
    setResult(null);

    try {
      const migrationResult = await migrateQuestionsToSupabase();
      setResult(migrationResult);
    } catch (error) {
      setResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="bg-slate-800 border-slate-700 max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2 text-slate-100">
          <Database className="h-5 w-5 text-sky-400" />
          <span>Question Migration</span>
        </CardTitle>
        <CardDescription className="text-slate-400">
          Migrate Bible trivia questions to Supabase database
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {result && (
          <Alert className={result.success ? 'border-green-600 bg-green-900/20' : 'border-red-600 bg-red-900/20'}>
            <div className="flex items-center space-x-2">
              {result.success ? (
                <CheckCircle className="h-4 w-4 text-green-400" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-400" />
              )}
              <AlertDescription className={result.success ? 'text-green-300' : 'text-red-300'}>
                {result.success ? result.message : result.error}
              </AlertDescription>
            </div>
          </Alert>
        )}

        <Button
          onClick={handleMigration}
          disabled={isLoading}
          className="w-full bg-sky-600 hover:bg-sky-500 text-white"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Migrating...
            </>
          ) : (
            <>
              <Database className="mr-2 h-4 w-4" />
              Migrate Questions
            </>
          )}
        </Button>

        <div className="text-xs text-slate-400 space-y-1">
          <p>• This will move all local questions to Supabase</p>
          <p>• Migration will only run once (no duplicates)</p>
          <p>• Safe to run multiple times</p>
        </div>
      </CardContent>
    </Card>
  );
}
