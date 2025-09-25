import React from 'react';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { AlertCircle, Lock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function ErrorLogsPage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="text-center text-slate-400 py-12">
        <Lock className="h-16 w-16 mx-auto mb-4 text-slate-500" />
        <h2 className="text-xl font-semibold mb-2">Please log in</h2>
        <p>You need to be signed in to view error logs.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Error Logs</h1>
        <p className="text-slate-400">
          Error logging is not available in the current version.
        </p>
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-slate-100">
            <AlertCircle className="h-5 w-5" />
            <span>Error Logging Disabled</span>
          </CardTitle>
          <CardDescription className="text-slate-400">
            Error logging has been simplified for the Supabase version of this application.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-slate-300">
            If you encounter any issues while using the application, please check the browser console 
            for error messages or contact support directly.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}