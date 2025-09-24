import React from 'react';
import { useErrorReporting } from '../hooks/useErrorReporting';
import { AlertTriangle } from 'lucide-react';

export function ErrorDemoButton() {
  const { reportError, reportCriticalError, reportUserActionError } = useErrorReporting();

  const triggerJavaScriptError = () => {
    try {
      // This will throw an error
      (null as any).someMethod();
    } catch (error) {
      reportError(error as Error, 'Demo JavaScript Error', 'medium');
    }
  };

  const triggerCriticalError = () => {
    reportCriticalError(new Error('This is a simulated critical error'), 'Demo Critical Error');
  };

  const triggerUserActionError = () => {
    reportUserActionError(
      'demo action',
      new Error('Failed to complete demo action'),
      { buttonClicked: true, timestamp: new Date() }
    );
  };

  const triggerUncaughtError = () => {
    // This will be caught by the global error handler
    throw new Error('This is an uncaught error for testing');
  };

  const triggerPromiseRejection = () => {
    // This will be caught by the unhandled rejection handler
    Promise.reject(new Error('This is an unhandled promise rejection'));
  };

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="h-5 w-5 text-yellow-400" />
        <h3 className="text-yellow-400 font-medium">Error Logging Demo (Development Only)</h3>
      </div>
      <p className="text-yellow-200 text-sm mb-4">
        Test the error logging system by triggering different types of errors:
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={triggerJavaScriptError}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 rounded transition-colors"
        >
          JS Error
        </button>
        <button
          onClick={triggerCriticalError}
          className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1 rounded transition-colors"
        >
          Critical Error
        </button>
        <button
          onClick={triggerUserActionError}
          className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-3 py-1 rounded transition-colors"
        >
          User Action Error
        </button>
        <button
          onClick={triggerUncaughtError}
          className="bg-orange-600 hover:bg-orange-700 text-white text-xs px-3 py-1 rounded transition-colors"
        >
          Uncaught Error
        </button>
        <button
          onClick={triggerPromiseRejection}
          className="bg-pink-600 hover:bg-pink-700 text-white text-xs px-3 py-1 rounded transition-colors"
        >
          Promise Rejection
        </button>
      </div>
    </div>
  );
}