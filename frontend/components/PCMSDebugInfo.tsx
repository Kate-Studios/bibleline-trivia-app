import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, Database, Cloud } from 'lucide-react';

interface PCMSDebugInfoProps {
  edgeFunctionsAvailable?: boolean;
  compoundValue: number;
  recommendations: any[];
}

export function PCMSDebugInfo({ 
  edgeFunctionsAvailable = false, 
  compoundValue, 
  recommendations 
}: PCMSDebugInfoProps) {
  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <Card className="bg-slate-800 border-slate-700 border-dashed">
      <CardHeader>
        <CardTitle className="text-slate-100 flex items-center gap-2 text-sm">
          <Database className="h-4 w-4" />
          PCSM Debug Info
        </CardTitle>
        <CardDescription className="text-slate-400 text-xs">
          Development mode only
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge 
            variant="outline" 
            className={edgeFunctionsAvailable 
              ? "text-green-400 border-green-400" 
              : "text-yellow-400 border-yellow-400"
            }
          >
            {edgeFunctionsAvailable ? (
              <>
                <Cloud className="h-3 w-3 mr-1" />
                Edge Functions Active
              </>
            ) : (
              <>
                <AlertTriangle className="h-3 w-3 mr-1" />
                Local Fallback Mode
              </>
            )}
          </Badge>
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <div className="text-slate-400">Compound Value:</div>
            <div className="text-slate-200 font-medium">{compoundValue}</div>
          </div>
          <div>
            <div className="text-slate-400">Recommendations:</div>
            <div className="text-slate-200 font-medium">{recommendations.length}</div>
          </div>
        </div>
        
        {!edgeFunctionsAvailable && (
          <div className="bg-yellow-900/20 border border-yellow-700 rounded p-2">
            <div className="text-yellow-400 text-xs font-medium mb-1">Fallback Mode Active</div>
            <div className="text-yellow-200 text-xs">
              Supabase Edge Functions are not available. PCSM is using local storage for data persistence.
              To enable full functionality, deploy the Edge Functions to your Supabase project.
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}