import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Button } from '@/components/ui/button';

export function SupabaseTest() {
  const [status, setStatus] = useState<string>('Not tested');

  const testConnection = async () => {
    try {
      setStatus('Testing...');
      
      // Test basic connection
      const { data, error } = await supabase
        .from('questions')
        .select('count')
        .limit(1);

      if (error) {
        setStatus(`Error: ${error.message}`);
      } else {
        setStatus('✅ Connection successful!');
      }
    } catch (err: any) {
      setStatus(`❌ Connection failed: ${err.message}`);
    }
  };

  const testAuth = async () => {
    try {
      setStatus('Testing auth...');
      
      const { data, error } = await supabase.auth.signUp({
        email: 'test@example.com',
        password: 'testpassword123',
        options: {
          data: { username: 'testuser' }
        }
      });

      if (error) {
        setStatus(`Auth Error: ${error.message}`);
      } else {
        setStatus('✅ Auth test successful! (Check your email)');
      }
    } catch (err: any) {
      setStatus(`❌ Auth failed: ${err.message}`);
    }
  };

  return (
    <div className="p-4 bg-slate-800 rounded-lg">
      <h3 className="text-lg font-semibold text-white mb-4">Supabase Connection Test</h3>
      <div className="space-y-2">
        <Button onClick={testConnection} variant="outline">
          Test Database Connection
        </Button>
        <Button onClick={testAuth} variant="outline">
          Test Auth (Sign Up)
        </Button>
        <p className="text-sm text-slate-300">Status: {status}</p>
      </div>
    </div>
  );
}