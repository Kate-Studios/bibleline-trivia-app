import React from 'react';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { MessageSquare, Lock, Construction } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export function ChatPage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="text-center text-slate-400 py-12">
        <Lock className="h-16 w-16 mx-auto mb-4 text-slate-500" />
        <h2 className="text-xl font-semibold mb-2">Please log in</h2>
        <p>You need to be signed in to access chat.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Chat</h1>
        <p className="text-slate-400">
          Connect with fellow believers and discuss scripture together.
        </p>
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-slate-100">
            <Construction className="h-5 w-5" />
            <span>Chat Coming Soon</span>
          </CardTitle>
          <CardDescription className="text-slate-400">
            The chat feature is being rebuilt for the new Supabase backend.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-slate-300">
            We're working on bringing you a better chat experience with real-time messaging, 
            group chats, and enhanced privacy controls.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4">
            <Link to="/friends">
              <Button variant="outline" className="w-full sm:w-auto">
                <MessageSquare className="h-4 w-4 mr-2" />
                Manage Friends
              </Button>
            </Link>
            
            <Link to="/game">
              <Button className="w-full sm:w-auto bg-sky-600 hover:bg-sky-500">
                Play Trivia Instead
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}