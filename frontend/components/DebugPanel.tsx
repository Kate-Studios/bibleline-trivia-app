import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { AlertTriangle } from 'lucide-react';

export function DebugPanel() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <Card className="bg-red-900/20 border-red-700">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2 text-red-300">
          <AlertTriangle className="h-5 w-5" />
          <span>Debug Panel</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-red-300 text-sm">
          Debug panel simplified for Supabase version. User ID: {user.id}
        </p>
      </CardContent>
    </Card>
  );
}