import React, { createContext, useContext, useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import PCSM, { PCMSCompoundValue, PCMSRecommendation } from '../sdk/pcsm-web';
import { config } from '../config';
import { useAuth } from './SupabaseAuthContext';

interface PCMSContextType {
  pcsm: PCSM | null;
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
  const { user } = useUser();
  const { getAuthenticatedBackend, isSignedIn } = useAuth();
  const [pcsm, setPcsm] = useState<PCSM | null>(null);
  const [compoundValue, setCompoundValue] = useState<number>(0);
  const [recommendations, setRecommendations] = useState<PCMSRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id && isSignedIn) {
      const authenticatedBackend = getAuthenticatedBackend();
      const pcsmInstance = new PCSM('', user.id, authenticatedBackend);
      setPcsm(pcsmInstance);
      
      // Initialize data
      initializeData(pcsmInstance);
    } else {
      setPcsm(null);
      setCompoundValue(0);
      setRecommendations([]);
      setIsLoading(false);
    }
  }, [user?.id, isSignedIn, getAuthenticatedBackend]);

  const initializeData = async (pcsmInstance: PCSM) => {
    try {
      setIsLoading(true);
      await Promise.all([
        refreshCompoundValueInternal(pcsmInstance),
        refreshRecommendationsInternal(pcsmInstance)
      ]);
    } catch (error) {
      console.error('Error initializing PCSM data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshCompoundValueInternal = async (pcsmInstance: PCSM) => {
    try {
      const result: PCMSCompoundValue = await pcsmInstance.getCompoundValue();
      setCompoundValue(result.value || 0);
    } catch (error) {
      console.error('Error fetching compound value:', error);
    }
  };

  const refreshRecommendationsInternal = async (pcsmInstance: PCSM) => {
    try {
      const result = await pcsmInstance.getRecommendations();
      setRecommendations(result || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  };

  const trackActivity = async (action: string, contentId: string) => {
    if (!pcsm) return;
    
    try {
      await pcsm.trackActivity(action, contentId);
      // Refresh compound value after tracking activity
      await refreshCompoundValueInternal(pcsm);
    } catch (error) {
      console.error('Error tracking activity:', error);
    }
  };

  const refreshCompoundValue = async () => {
    if (!pcsm) return;
    await refreshCompoundValueInternal(pcsm);
  };

  const refreshRecommendations = async () => {
    if (!pcsm) return;
    await refreshRecommendationsInternal(pcsm);
  };

  const unlockFeature = async (feature: string): Promise<boolean> => {
    if (!pcsm) return false;
    
    try {
      await pcsm.unlockFeature(feature);
      return true;
    } catch (error) {
      console.error('Error unlocking feature:', error);
      return false;
    }
  };

  const checkFeatureUnlocked = async (feature: string): Promise<boolean> => {
    if (!pcsm) return false;
    
    try {
      return await pcsm.checkFeatureUnlocked(feature);
    } catch (error) {
      console.error('Error checking feature:', error);
      return false;
    }
  };

  const logAnalytics = async (event: any, metrics?: any) => {
    if (!pcsm) return;
    
    try {
      await pcsm.logAnalytics(event, metrics || {});
    } catch (error) {
      console.error('Error logging analytics:', error);
    }
  };

  const value: PCMSContextType = {
    pcsm,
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