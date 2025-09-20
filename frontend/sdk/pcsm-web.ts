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
  [key: string]: any;
}

export interface PCMSAnalyticsMetrics {
  [key: string]: number | string | boolean;
}

export default class PCSM {
  private baseUrl: string;
  private userId: string;

  constructor(baseUrl: string, userId: string) {
    this.baseUrl = baseUrl;
    this.userId = userId;
  }

  async trackActivity(action: string, contentId: string): Promise<PCMSActivity> {
    return await this._post('trackActivity', { 
      userId: this.userId, 
      action, 
      contentId 
    });
  }

  async getCompoundValue(): Promise<PCMSCompoundValue> {
    return await this._post('getCompoundValue', { 
      userId: this.userId 
    });
  }

  async getRecommendations(): Promise<PCMSRecommendation[]> {
    return await this._post('getRecommendations', { 
      userId: this.userId 
    });
  }

  async unlockFeature(feature: string): Promise<PCMSFeature> {
    return await this._post('unlockFeature', { 
      userId: this.userId, 
      feature 
    });
  }

  async logAnalytics(events: PCMSAnalyticsEvent, metrics: PCMSAnalyticsMetrics): Promise<void> {
    return await this._post('logAnalytics', { 
      userId: this.userId, 
      events, 
      metrics 
    });
  }

  async checkFeatureUnlocked(feature: string): Promise<boolean> {
    try {
      const result = await this._post('checkFeature', { 
        userId: this.userId, 
        feature 
      });
      return result.unlocked || false;
    } catch (error) {
      console.error('Error checking feature:', error);
      return false;
    }
  }

  private async _post(endpoint: string, data: any): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/${endpoint}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.VITE_SUPABASE_ANON_KEY || ''}`
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Error calling ${endpoint}:`, error);
      throw error;
    }
  }
}