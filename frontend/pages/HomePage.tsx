import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';

import { Book, Users, Trophy, Zap, Crown, MessageSquare } from 'lucide-react';

export function HomePage({ showGameHistory = false }: { showGameHistory?: boolean }) {
  const { user, loading } = useFirebaseAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <div className="text-center space-y-6">
        <div className="space-y-4">
          <h1 className="text-4xl md:text-6xl font-bold text-sky-400">
            BibleLine
          </h1>
          <p className="text-xl md:text-2xl text-slate-300 max-w-2xl mx-auto">
            Engage with Scripture through fun, gamified trivia. Learn, compete, and grow in your faith journey.
          </p>
        </div>
        
        {user ? (
          <Link to="/game">
            <Button size="lg" className="text-lg px-8 py-6 bg-sky-600 hover:bg-sky-500 text-white">
              <Zap className="mr-2 h-5 w-5" />
              Start Playing
            </Button>
          </Link>
        ) : (
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth/signup">
              <Button size="lg" className="text-lg px-8 py-6 bg-sky-600 hover:bg-sky-500 text-white">
                Get Started
              </Button>
            </Link>
            <Link to="/auth/signin">
              <Button variant="outline" size="lg" className="text-lg px-8 py-6 border-slate-600 text-slate-200 hover:bg-slate-700">
                Login
              </Button>
            </Link>
          </div>
        )}
        {user?.emailVerified && showGameHistory && (
          <Link to="/results" className="block text-sky-400 hover:underline">
            View Game History
          </Link>
        )}
      </div>

      
      {/* Features Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="bg-slate-800 border-slate-700 transition hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <Book className="h-5 w-5 text-sky-400" />
              <span>4 Game Modes</span>
            </CardTitle>
            <CardDescription className="text-slate-400">
              Multiple choice, true/false, fill-in-the-blank, and timed challenges
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300">
              Test your scripture knowledge with various question formats, each designed to challenge different aspects of your biblical understanding.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700 transition hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <Trophy className="h-5 w-5 text-sky-400" />
              <span>Badge System</span>
            </CardTitle>
            <CardDescription className="text-slate-400">
              Unlock 30 unique badges as you progress
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300">
              Earn badges from common to epic rarity. Premium members get access to exclusive badges and special achievements.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700 transition hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <MessageSquare className="h-5 w-5 text-sky-400" />
              <span>Chat System</span>
            </CardTitle>
            <CardDescription className="text-slate-400">
              Connect with fellow believers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300">
              Send direct messages to other users. Premium members can create and join group chats with up to 5 participants.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700 transition hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <Zap className="h-5 w-5 text-sky-400" />
              <span>XP & Progression</span>
            </CardTitle>
            <CardDescription className="text-slate-400">
              Track your learning journey
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300">
              Earn experience points for correct answers, maintain streaks, and see your knowledge grow over time.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700 transition hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <Book className="h-5 w-5 text-sky-400" />
              <span>KJV Scripture</span>
            </CardTitle>
            <CardDescription className="text-slate-400">
              Based on the King James Version
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300">
              All questions are sourced from the KJV Bible with verse references and explanations to deepen your understanding.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700 transition hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <Crown className="h-5 w-5 text-red-400" />
              <span>Premium Features</span>
            </CardTitle>
            <CardDescription className="text-slate-400">
              Unlock exclusive content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-300">
              Get access to premium badges, group chats, and exclusive features designed for dedicated learners.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Categories Section */}
      <div className="text-center space-y-6">
        <h2 className="text-3xl font-bold text-slate-100">Question Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {['People', 'Miracles', 'Salvation', 'History', 'Prophecy', 'Wisdom'].map((category) => (
            <div key={category} className="bg-sky-900/30 border border-sky-700 rounded-lg p-4 text-center">
              <p className="font-medium text-sky-300">{category}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Section */}
      {!user && (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-8 text-center space-y-4">
          <h2 className="text-2xl font-bold text-slate-100">Ready to Test Your Scripture Knowledge?</h2>
          <p className="text-slate-300 max-w-lg mx-auto">
            Join thousands of believers strengthening their faith through interactive Bible trivia.
          </p>
          <Link to="/auth/signup">
            <Button size="lg" className="text-lg px-8 py-6 bg-sky-600 hover:bg-sky-500 text-white">
              Create Your Account
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
