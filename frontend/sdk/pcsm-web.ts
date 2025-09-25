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

export default class PCSM {
  private userId: string;
  private backend: any;

  constructor(baseUrl: string, userId: string, authenticatedBackend?: any) {
    this.userId = userId;
    this.backend = authenticatedBackend;
  }

  async trackActivity(action: string, contentId: string): Promise<PCMSActivity> {
    if (!this.backend) {
      throw new Error('PCSM not initialized with authenticated backend');
    }
    return await this.backend.auth.trackActivity({ action, contentId });
  }

  async getCompoundValue(): Promise<PCMSCompoundValue> {
    if (!this.backend) {
      throw new Error('PCSM not initialized with authenticated backend');
    }
    return await this.backend.auth.getCompoundValue();
  }

  async getRecommendations(): Promise<PCMSRecommendation[]> {
    if (!this.backend) {
      throw new Error('PCSM not initialized with authenticated backend');
    }
    const result = await this.backend.auth.getRecommendations();
    return result.recommendations;
  }

  async unlockFeature(feature: string): Promise<PCMSFeature> {
    if (!this.backend) {
      throw new Error('PCSM not initialized with authenticated backend');
    }
    return await this.backend.auth.unlockFeature({ feature });
  }

  async logAnalytics(events: PCMSAnalyticsEvent, metrics?: PCMSAnalyticsMetrics): Promise<void> {
    if (!this.backend) {
      throw new Error('PCSM not initialized with authenticated backend');
    }
    return await this.backend.auth.logAnalytics({ events, metrics });
  }

  async checkFeatureUnlocked(feature: string): Promise<boolean> {
    if (!this.backend) {
      throw new Error('PCSM not initialized with authenticated backend');
    }
    try {
      const result = await this.backend.auth.checkFeature({ feature });
      return result.unlocked || false;
    } catch (error) {
      console.error('Error checking feature:', error);
      return false;
    }
  }


}