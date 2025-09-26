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
  edgeFunctionsAvailable: boolean;
  trackActivity: (action: string, contentId: string) => Promise<void>;
  refreshCompoundValue: () => Promise<void>;
  refreshRecommendations: () => Promise<void>;
  unlockFeature: (feature: string) => Promise<boolean>;
  checkFeatureUnlocked: (feature: string) => Promise<boolean>;
  logAnalytics: (event: any, metrics?: any) => Promise<void>;
}

const PCMSContext = createContext<PCMSContextType | undefined>(undefined);

// Local storage keys for fallback data
const STORAGE_KEYS = {
  COMPOUND_VALUE: 'pcsm_compound_value',
  RECOMMENDATIONS: 'pcsm_recommendations',
  UNLOCKED_FEATURES: 'pcsm_unlocked_features',
  ACTIVITIES: 'pcsm_activities',
};

// Default recommendations for fallback
const DEFAULT_RECOMMENDATIONS: PCMSRecommendation[] = [
  {
    type: 'verse',
    content: 'For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, to give you hope and a future.',
    reference: 'Jeremiah 29:11',
    score: 95,
    reason: 'An encouraging verse about God\'s plans'
  },
  {
    type: 'question',
    content: 'What are the fruits of the Spirit mentioned in Galatians?',
    score: 85,
    reason: 'Learn about Christian character traits'
  },
  {
    type: 'topic',
    content: 'The Parables of Jesus',
    score: 90,
    reason: 'Deepen your understanding of Jesus\' teachings'
  }
];

// Point values for different activities
const ACTIVITY_POINTS = {
  'question_answered': 10,
  'correct_answer': 25,
  'game_completed': 100,
  'daily_login': 5,
  'streak_milestone': 50,
  'share_result': 15,
  'view_explanation': 5
};

export const PCMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [compoundValue, setCompoundValue] = useState<number>(0);
  const [recommendations, setRecommendations] = useState<PCMSRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [edgeFunctionsAvailable, setEdgeFunctionsAvailable] = useState(false);

  useEffect(() => {
    if (user?.id) {
      initializeData();
    } else {
      setCompoundValue(0);
      setRecommendations([]);
      setIsLoading(false);
    }
  }, [user?.id]);

  // Separate effect for daily login tracking to avoid circular dependency
  useEffect(() => {
    if (user?.id && !isLoading) {
      // Track daily login XP only once per day
      const lastLoginDate = sessionStorage.getItem(`last_login_${user.id}`);
      const today = new Date().toDateString();
      
      if (lastLoginDate !== today) {
        // Track daily login for XP
        trackActivity('daily_login', `login-${Date.now()}`);
        sessionStorage.setItem(`last_login_${user.id}`, today);
      }
    }
  }, [user?.id, isLoading]);

  const checkEdgeFunctionsHealth = async (): Promise<boolean> => {
    try {
      // Simple health check - try to call a basic function
      const { error } = await supabase.functions.invoke('checkFeature', {
        body: { userId: 'health-check', feature: 'test' }
      });
      
      // If we get a response (even an error response), Edge Functions are working
      return true;
    } catch (error) {
      console.warn('Edge Functions health check failed:', error);
      return false;
    }
  };

  const initializeData = async () => {
    try {
      setIsLoading(true);
      
      // Check if Edge Functions are available
      const functionsAvailable = await checkEdgeFunctionsHealth();
      setEdgeFunctionsAvailable(functionsAvailable);
      
      // Try to load data from Edge Functions first
      if (functionsAvailable) {
        try {
          await Promise.all([
            refreshCompoundValueInternal(),
            refreshRecommendationsInternal()
          ]);
        } catch (error) {
          console.warn('Edge Functions failed after health check, falling back to local storage:', error);
          setEdgeFunctionsAvailable(false);
          loadFromLocalStorage();
        }
      } else {
        console.info('Edge Functions not available, using local storage');
        loadFromLocalStorage();
      }
    } catch (error) {
      console.error('Error initializing PCSM data:', error);
      loadFromLocalStorage();
    } finally {
      setIsLoading(false);
    }
  };

  const loadFromLocalStorage = () => {
    try {
      const storedValue = localStorage.getItem(`${STORAGE_KEYS.COMPOUND_VALUE}_${user?.id}`);
      const storedRecommendations = localStorage.getItem(`${STORAGE_KEYS.RECOMMENDATIONS}_${user?.id}`);
      
      setCompoundValue(storedValue ? parseInt(storedValue, 10) : 0);
      setRecommendations(
        storedRecommendations 
          ? JSON.parse(storedRecommendations) 
          : DEFAULT_RECOMMENDATIONS
      );
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      setCompoundValue(0);
      setRecommendations(DEFAULT_RECOMMENDATIONS);
    }
  };

  const saveToLocalStorage = (newValue?: number, newRecommendations?: PCMSRecommendation[]) => {
    if (!user?.id) return;
    
    try {
      if (newValue !== undefined) {
        localStorage.setItem(`${STORAGE_KEYS.COMPOUND_VALUE}_${user.id}`, newValue.toString());
      }
      if (newRecommendations) {
        localStorage.setItem(`${STORAGE_KEYS.RECOMMENDATIONS}_${user.id}`, JSON.stringify(newRecommendations));
      }
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  const refreshCompoundValueInternal = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase.functions.invoke('getCompoundValue', {
        body: { userId: user.id }
      });

      if (error) throw error;
      const newValue = data?.value || 0;
      setCompoundValue(newValue);
      saveToLocalStorage(newValue);
    } catch (error) {
      console.error('Error fetching compound value via Edge Function:', error);
      throw error;
    }
  };

  const refreshRecommendationsInternal = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase.functions.invoke('getRecommendations', {
        body: { userId: user.id }
      });

      if (error) throw error;
      const newRecommendations = data || DEFAULT_RECOMMENDATIONS;
      setRecommendations(newRecommendations);
      saveToLocalStorage(undefined, newRecommendations);
    } catch (error) {
      console.error('Error fetching recommendations via Edge Function:', error);
      throw error;
    }
  };

  const trackActivity = async (action: string, contentId: string) => {
    if (!user?.id) return;
    
    try {
      if (edgeFunctionsAvailable) {
        // Try Edge Function first
        try {
          const { error } = await supabase.functions.invoke('trackActivity', {
            body: { 
              userId: user.id,
              action,
              contentId 
            }
          });

          if (error) throw error;
          await refreshCompoundValueInternal();
        } catch (error) {
          console.warn('Edge Function trackActivity failed, using local fallback:', error);
          setEdgeFunctionsAvailable(false);
          trackActivityLocally(action, contentId);
        }
      } else {
        // Use local fallback
        trackActivityLocally(action, contentId);
      }
    } catch (error) {
      console.error('Error tracking activity:', error);
      // Still try local fallback as last resort
      trackActivityLocally(action, contentId);
    }
  };

  const trackActivityLocally = (action: string, contentId: string) => {
    try {
      // Update compound value locally
      const points = ACTIVITY_POINTS[action as keyof typeof ACTIVITY_POINTS] || 1;
      const newValue = compoundValue + points;
      setCompoundValue(newValue);
      saveToLocalStorage(newValue);

      // Store activity for potential sync later
      const activities = JSON.parse(
        localStorage.getItem(`${STORAGE_KEYS.ACTIVITIES}_${user?.id}`) || '[]'
      );
      activities.push({
        action,
        contentId,
        points,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem(`${STORAGE_KEYS.ACTIVITIES}_${user?.id}`, JSON.stringify(activities));

      console.log(`Tracked activity locally: ${action} (+${points} points)`);
    } catch (error) {
      console.error('Error tracking activity locally:', error);
    }
  };

  const refreshCompoundValue = async () => {
    if (edgeFunctionsAvailable) {
      try {
        await refreshCompoundValueInternal();
      } catch (error) {
        console.warn('Refresh compound value failed, Edge Functions may not be available');
        setEdgeFunctionsAvailable(false);
      }
    }
  };

  const refreshRecommendations = async () => {
    if (edgeFunctionsAvailable) {
      try {
        await refreshRecommendationsInternal();
      } catch (error) {
        console.warn('Refresh recommendations failed, Edge Functions may not be available');
        setEdgeFunctionsAvailable(false);
      }
    }
  };

  const unlockFeature = async (feature: string): Promise<boolean> => {
    if (!user?.id) return false;
    
    try {
      if (edgeFunctionsAvailable) {
        try {
          const { error } = await supabase.functions.invoke('unlockFeature', {
            body: { 
              userId: user.id,
              feature 
            }
          });

          if (error) {
            console.warn('Edge Function unlockFeature error:', error);
            throw error;
          }
          return true;
        } catch (error) {
          console.warn('Edge Function unlockFeature failed, using local fallback:', error);
          setEdgeFunctionsAvailable(false);
          // Continue to local fallback
        }
      }
      
      // Local fallback
      try {
        const unlockedFeatures = JSON.parse(
          localStorage.getItem(`${STORAGE_KEYS.UNLOCKED_FEATURES}_${user.id}`) || '[]'
        );
        if (!unlockedFeatures.includes(feature)) {
          unlockedFeatures.push(feature);
          localStorage.setItem(`${STORAGE_KEYS.UNLOCKED_FEATURES}_${user.id}`, JSON.stringify(unlockedFeatures));
        }
        return true;
      } catch (storageError) {
        console.warn('Error writing to localStorage:', storageError);
        return false;
      }
    } catch (error) {
      console.error('Error unlocking feature:', error);
      return false;
    }
  };

  const checkFeatureUnlocked = async (feature: string): Promise<boolean> => {
    if (!user?.id) return false;
    
    try {
      if (edgeFunctionsAvailable) {
        try {
          const { data, error } = await supabase.functions.invoke('checkFeature', {
            body: { 
              userId: user.id,
              feature 
            }
          });

          if (error) {
            console.warn('Edge Function checkFeature error:', error);
            throw error;
          }
          return data?.unlocked || false;
        } catch (error) {
          console.warn('Edge Function checkFeature failed, using local fallback:', error);
          setEdgeFunctionsAvailable(false);
          // Continue to local fallback
        }
      }
      
      // Local fallback
      try {
        const unlockedFeatures = JSON.parse(
          localStorage.getItem(`${STORAGE_KEYS.UNLOCKED_FEATURES}_${user.id}`) || '[]'
        );
        return unlockedFeatures.includes(feature);
      } catch (storageError) {
        console.warn('Error reading from localStorage:', storageError);
        return false;
      }
    } catch (error) {
      console.error('Error checking feature:', error);
      return false;
    }
  };

  const logAnalytics = async (event: any, metrics?: any) => {
    if (!user?.id) return;
    
    try {
      if (edgeFunctionsAvailable) {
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
          console.warn('Edge Function logAnalytics failed:', error);
          setEdgeFunctionsAvailable(false);
        }
      }
      
      // For local fallback, just log to console in debug mode
      if (process.env.NODE_ENV === 'development') {
        console.log('Analytics event (local):', { event, metrics, userId: user.id });
      }
    } catch (error) {
      console.error('Error logging analytics:', error);
    }
  };

  const value: PCMSContextType = {
    compoundValue,
    recommendations,
    isLoading,
    edgeFunctionsAvailable,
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