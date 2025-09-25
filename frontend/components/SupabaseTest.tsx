import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function SupabaseTest() {
  const [status, setStatus] = useState<'testing' | 'connected' | 'error'>('testing');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const testConnection = async () => {
      try {
        console.log('Testing Supabase connection...');
        
        // Try to get the current session
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Supabase connection error:', error);
          setError(error.message);
          setStatus('error');
        } else {
          console.log('Supabase connection successful');
          setStatus('connected');
        }
      } catch (err) {
        console.error('Supabase test failed:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        setStatus('error');
      }
    };

    testConnection();
  }, []);

  return (
    <div className="p-4 border rounded-lg bg-slate-800 border-slate-700">
      <h3 className="text-lg font-semibold mb-2">Supabase Connection Test</h3>
      
      {status === 'testing' && (
        <div className="text-yellow-400">Testing connection...</div>
      )}
      
      {status === 'connected' && (
        <div className="text-green-400">✅ Supabase connected successfully!</div>
      )}
      
      {status === 'error' && (
        <div className="text-red-400">
          ❌ Connection failed: {error}
        </div>
      )}
    </div>
  );
}