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

import backend from '~backend/client';

export default class PCSM {
  private userId: string;

  constructor(baseUrl: string, userId: string) {
    this.userId = userId;
  }

  async trackActivity(action: string, contentId: string): Promise<PCMSActivity> {
    return await backend.auth.trackActivity({ action, contentId });
  }

  async getCompoundValue(): Promise<PCMSCompoundValue> {
    return await backend.auth.getCompoundValue();
  }

  async getRecommendations(): Promise<PCMSRecommendation[]> {
    const result = await backend.auth.getRecommendations();
    return result.recommendations;
  }

  async unlockFeature(feature: string): Promise<PCMSFeature> {
    return await backend.auth.unlockFeature({ feature });
  }

  async logAnalytics(events: PCMSAnalyticsEvent, metrics?: PCMSAnalyticsMetrics): Promise<void> {
    return await backend.auth.logAnalytics({ events, metrics });
  }

  async checkFeatureUnlocked(feature: string): Promise<boolean> {
    try {
      const result = await backend.auth.checkFeature({ feature });
      return result.unlocked || false;
    } catch (error) {
      console.error('Error checking feature:', error);
      return false;
    }
  }


}