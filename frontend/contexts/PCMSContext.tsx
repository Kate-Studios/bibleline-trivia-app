import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './SupabaseAuthContext';
import { supabase } from '../lib/supabase';

export interface PCMSActivity {
  action: string;
  contentId: string;
}

export interface PCMSCompoundValue {
  value: number;
  updated_at: string;
}

export interface PCMSRecommendation {
  type: 'verse' | 'question' | 'topic';
  content: string;
  reference?: string;
  score: number;
  reason: string;
}

export interface PCMSFeature {
  feature: string;
  unlocked: boolean;
  unlocked_at?: string;
}

export interface PCMSAnalyticsEvent {
  event: string;
  data?: Record<string, any>;
}

export interface PCMSAnalyticsMetrics {
  metrics?: Record<string, number | string | boolean>;
}

interface PCMSContextType {
  compoundValue: number;
  recommendations: PCMSRecommendation[];
  isLoading: boolean;
  trackActivity: (action: string, contentId: string) => Promise<void>;
  refreshCompoundValue: () => Promise<void>;
  refreshRecommendations: () => Promise<void>;
  unlockFeature: (feature: string) => Promise<boolean>;
  checkFeatureUnlocked: (feature: string) => Promise<boolean>;
  logAnalytics: (event: any, metrics?: any) => Promise<void>;
}

const PCMSContext = createContext<PCMSContextType | undefined>(undefined);

export const PCMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [compoundValue, setCompoundValue] = useState<number>(0);
  const [recommendations, setRecommendations] = useState<PCMSRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      initializeData();
    } else {
      setCompoundValue(0);
      setRecommendations([]);
      setIsLoading(false);
    }
  }, [user?.id]);

  const initializeData = async () => {
    try {
      setIsLoading(true);
      await Promise.all([
        refreshCompoundValueInternal(),
        refreshRecommendationsInternal()
      ]);
    } catch (error) {
      console.error('Error initializing PCSM data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshCompoundValueInternal = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase.functions.invoke('getCompoundValue', {
        body: { userId: user.id }
      });

      if (error) throw error;
      setCompoundValue(data?.value || 0);
    } catch (error) {
      console.error('Error fetching compound value:', error);
      setCompoundValue(0);
    }
  };

  const refreshRecommendationsInternal = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase.functions.invoke('getRecommendations', {
        body: { userId: user.id }
      });

      if (error) throw error;
      setRecommendations(data || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      setRecommendations([]);
    }
  };

  const trackActivity = async (action: string, contentId: string) => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase.functions.invoke('trackActivity', {
        body: { 
          userId: user.id,
          action,
          contentId 
        }
      });

      if (error) throw error;
      
      // Refresh compound value after tracking activity
      await refreshCompoundValueInternal();
    } catch (error) {
      console.error('Error tracking activity:', error);
    }
  };

  const refreshCompoundValue = async () => {
    await refreshCompoundValueInternal();
  };

  const refreshRecommendations = async () => {
    await refreshRecommendationsInternal();
  };

  const unlockFeature = async (feature: string): Promise<boolean> => {
    if (!user?.id) return false;
    
    try {
      const { error } = await supabase.functions.invoke('unlockFeature', {
        body: { 
          userId: user.id,
          feature 
        }
      });

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error unlocking feature:', error);
      return false;
    }
  };

  const checkFeatureUnlocked = async (feature: string): Promise<boolean> => {
    if (!user?.id) return false;
    
    try {
      const { data, error } = await supabase.functions.invoke('checkFeature', {
        body: { 
          userId: user.id,
          feature 
        }
      });

      if (error) throw error;
      return data?.unlocked || false;
    } catch (error) {
      console.error('Error checking feature:', error);
      return false;
    }
  };

  const logAnalytics = async (event: any, metrics?: any) => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase.functions.invoke('logAnalytics', {
        body: { 
          userId: user.id,
          event,
          metrics: metrics || {}
        }
      });

      if (error) throw error;
    } catch (error) {
      console.error('Error logging analytics:', error);
    }
  };

  const value: PCMSContextType = {
    compoundValue,
    recommendations,
    isLoading,
    trackActivity,
    refreshCompoundValue,
    refreshRecommendations,
    unlockFeature,
    checkFeatureUnlocked,
    logAnalytics
  };

  return (
    <PCMSContext.Provider value={value}>
      {children}
    </PCMSContext.Provider>
  );
};

export const usePCMS = () => {
  const context = useContext(PCMSContext);
  if (context === undefined) {
    throw new Error('usePCMS must be used within a PCMSProvider');
  }
  return context;
};