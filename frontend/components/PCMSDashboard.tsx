import React from 'react';
import { CompoundValueCard } from './CompoundValueCard';
import { RecommendationsCard } from './RecommendationsCard';
import { PremiumFeaturesCard } from './PremiumFeaturesCard';
import { PCMSDebugInfo } from './PCMSDebugInfo';
import { usePCMS } from '../contexts/PCMSContext';

export function PCMSDashboard() {
  const { edgeFunctionsAvailable, compoundValue, recommendations } = usePCMS();
  
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-100">Your Progress Dashboard</h2>
        <p className="text-slate-400">Track your Bible knowledge journey and unlock new features</p>
      </div>
      
      {/* Debug info for development */}
      <PCMSDebugInfo 
        edgeFunctionsAvailable={edgeFunctionsAvailable}
        compoundValue={compoundValue}
        recommendations={recommendations}
      />
      
      <div className="grid lg:grid-cols-3 gap-6">
        <CompoundValueCard />
        <RecommendationsCard />
        <PremiumFeaturesCard />
      </div>
    </div>
  );
}