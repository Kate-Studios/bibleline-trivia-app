import { useCallback } from 'react';
import { logError, logApiError, logUserActionError } from '../utils/errorLogger';

export function useErrorReporting() {
  const reportError = useCallback((error: Error, context?: string, severity: 'low' | 'medium' | 'high' | 'critical' = 'medium') => {
    logError(error, context, severity);
  }, []);

  const reportApiError = useCallback((error: any, endpoint: string, requestData?: any) => {
    logApiError(error, endpoint, requestData);
  }, []);

  const reportUserActionError = useCallback((action: string, error: Error, userContext?: any) => {
    logUserActionError(action, error, userContext);
  }, []);

  const reportCriticalError = useCallback((error: Error, context?: string) => {
    logError(error, context, 'critical');
  }, []);

  const reportFormError = useCallback((error: Error, formName: string, formData?: any) => {
    logUserActionError(`form submission - ${formName}`, error, { formData });
  }, []);

  const reportGameError = useCallback((error: Error, gameState?: any) => {
    logUserActionError('game error', error, { gameState });
  }, []);

  return {
    reportError,
    reportApiError,
    reportUserActionError,
    reportCriticalError,
    reportFormError,
    reportGameError
  };
}

// Hook for wrapping async operations with error reporting
export function useAsyncErrorHandler() {
  const { reportError } = useErrorReporting();

  const handleAsync = useCallback(
    async <T>(operation: () => Promise<T>, context?: string): Promise<T | null> => {
      try {
        return await operation();
      } catch (error) {
        reportError(error as Error, context);
        return null;
      }
    },
    [reportError]
  );

  const handleAsyncWithThrow = useCallback(
    async <T>(operation: () => Promise<T>, context?: string): Promise<T> => {
      try {
        return await operation();
      } catch (error) {
        reportError(error as Error, context);
        throw error;
      }
    },
    [reportError]
  );

  return {
    handleAsync,
    handleAsyncWithThrow
  };
}