import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { AlertCircle, CheckCircle, Clock, Filter, RefreshCw } from 'lucide-react';

interface ErrorLog {
  id: number;
  user_id: string | null;
  error_type: string;
  error_message: string;
  stack_trace: string | null;
  url: string | null;
  user_agent: string | null;
  browser_info: any;
  additional_data: any;
  severity: string;
  resolved: boolean;
  created_at: string;
  updated_at: string;
}

export function ErrorLogsPage() {
  const { getAuthenticatedBackend } = useAuth();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({
    severity: '',
    resolved: undefined as boolean | undefined,
    limit: 50,
    offset: 0
  });

  const { data: errors, isLoading, error } = useQuery({
    queryKey: ['errors', filters],
    queryFn: async () => {
      const backend = getAuthenticatedBackend();
      return backend.logging.getErrors(filters);
    }
  });

  const markResolvedMutation = useMutation({
    mutationFn: async (id: number) => {
      const backend = getAuthenticatedBackend();
      return backend.logging.markErrorResolved({ id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['errors'] });
    }
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-500 bg-red-50 dark:bg-red-900/20';
      case 'high': return 'text-orange-500 bg-orange-50 dark:bg-orange-900/20';
      case 'medium': return 'text-yellow-500 bg-yellow-50 dark:bg-yellow-900/20';
      case 'low': return 'text-blue-500 bg-blue-50 dark:bg-blue-900/20';
      default: return 'text-gray-500 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
      case 'high':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
            <p className="text-red-400">Failed to load error logs: {(error as Error).message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-100">Error Logs</h1>
            <p className="text-slate-400">Track and manage application errors</p>
          </div>
          
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['errors'] })}
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="bg-slate-800 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-4">
            <Filter className="h-5 w-5 text-slate-400" />
            <select
              value={filters.severity}
              onChange={(e) => setFilters(prev => ({ ...prev, severity: e.target.value }))}
              className="bg-slate-700 border border-slate-600 rounded px-3 py-1 text-slate-100"
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={filters.resolved === undefined ? '' : filters.resolved.toString()}
              onChange={(e) => {
                const value = e.target.value;
                setFilters(prev => ({ 
                  ...prev, 
                  resolved: value === '' ? undefined : value === 'true' 
                }));
              }}
              className="bg-slate-700 border border-slate-600 rounded px-3 py-1 text-slate-100"
            >
              <option value="">All Status</option>
              <option value="false">Unresolved</option>
              <option value="true">Resolved</option>
            </select>
          </div>
        </div>

        {/* Error List */}
        <div className="space-y-4">
          {!errors || (errors as any[])?.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-300 mb-2">No Errors Found</h3>
              <p className="text-slate-400">Great! No errors match your current filters.</p>
            </div>
          ) : (
            (errors as any[])?.map((errorLog: any) => (
              <div key={errorLog.id} className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center gap-2 px-2 py-1 rounded-full text-sm font-medium ${getSeverityColor(errorLog.severity)}`}>
                      {getSeverityIcon(errorLog.severity)}
                      {errorLog.severity.toUpperCase()}
                    </div>
                    <h3 className="text-lg font-medium text-slate-100">{errorLog.error_type}</h3>
                    {errorLog.resolved && (
                      <div className="flex items-center gap-1 text-green-400 text-sm">
                        <CheckCircle className="h-4 w-4" />
                        Resolved
                      </div>
                    )}
                  </div>
                  
                  {!errorLog.resolved && (
                    <button
                      onClick={() => markResolvedMutation.mutate(errorLog.id)}
                      disabled={markResolvedMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm transition-colors disabled:opacity-50"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>

                <p className="text-slate-300 mb-4">{errorLog.error_message}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-400 mb-4">
                  <div>
                    <strong>When:</strong> {new Date(errorLog.created_at).toLocaleString()}
                  </div>
                  {errorLog.url && (
                    <div>
                      <strong>URL:</strong> {errorLog.url}
                    </div>
                  )}
                  {errorLog.user_id && (
                    <div>
                      <strong>User:</strong> {errorLog.user_id}
                    </div>
                  )}
                  {errorLog.browser_info?.userAgent && (
                    <div>
                      <strong>Browser:</strong> {errorLog.browser_info.userAgent.split(' ').slice(0, 3).join(' ')}...
                    </div>
                  )}
                </div>

                {errorLog.stack_trace && (
                  <details className="mb-4">
                    <summary className="cursor-pointer text-slate-300 hover:text-slate-100">
                      Stack Trace
                    </summary>
                    <pre className="mt-2 text-xs bg-slate-900 p-3 rounded overflow-auto max-h-40 text-slate-300">
                      {errorLog.stack_trace}
                    </pre>
                  </details>
                )}

                {errorLog.additional_data && Object.keys(errorLog.additional_data).length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-slate-300 hover:text-slate-100">
                      Additional Data
                    </summary>
                    <pre className="mt-2 text-xs bg-slate-900 p-3 rounded overflow-auto max-h-40 text-slate-300">
                      {JSON.stringify(errorLog.additional_data, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}