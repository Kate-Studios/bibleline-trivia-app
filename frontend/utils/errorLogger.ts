import backend from '~backend/client';
import { config } from '../config';
import type { LogErrorRequest } from '~backend/logging/log_error';

interface ErrorLogData {
  error_type: string;
  error_message: string;
  stack_trace?: string;
  url?: string;
  user_agent?: string;
  additional_data?: Record<string, any>;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

// Get browser information
function getBrowserInfo() {
  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    cookieEnabled: navigator.cookieEnabled,
    onLine: navigator.onLine,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight
    }
  };
}

// Log error to console
function logToConsole(data: ErrorLogData) {
  if (!config.errorLogging.logToConsole) return;
  
  console.group(`🚨 ${data.severity?.toUpperCase() || 'ERROR'}: ${data.error_type}`);
  console.error('Message:', data.error_message);
  console.error('URL:', data.url || window.location.href);
  if (data.stack_trace) console.error('Stack:', data.stack_trace);
  if (data.additional_data) console.error('Additional Data:', data.additional_data);
  console.groupEnd();
}

// Log error to backend
export async function logErrorToBackend(data: ErrorLogData): Promise<void> {
  if (!config.errorLogging.enabled) return;
  
  // Always log to console first
  logToConsole(data);
  
  if (!config.errorLogging.sendToBackend) return;
  
  try {
    const errorData: LogErrorRequest = {
      ...data,
      url: data.url || window.location.href,
      user_agent: data.user_agent || navigator.userAgent,
      browser_info: getBrowserInfo(),
      severity: data.severity || 'medium'
    };
    
    await backend.logging.logError(errorData);
  } catch (error) {
    // Use console.warn instead of console.error to avoid infinite loops
    console.warn('Failed to log error to backend:', error);
  }
}

// Global error handler for uncaught errors
export function setupGlobalErrorHandling() {
  // Handle uncaught JavaScript errors
  window.addEventListener('error', (event) => {
    logErrorToBackend({
      error_type: 'Uncaught Error',
      error_message: event.message,
      stack_trace: event.error?.stack,
      url: event.filename,
      additional_data: {
        lineno: event.lineno,
        colno: event.colno,
        global: true
      },
      severity: 'high'
    });
  });

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    logErrorToBackend({
      error_type: 'Unhandled Promise Rejection',
      error_message: event.reason?.message || String(event.reason),
      stack_trace: event.reason?.stack,
      additional_data: {
        reason: event.reason,
        global: true
      },
      severity: 'high'
    });
  });

  // Handle console errors (optional - can be noisy)
  const originalConsoleError = console.error;
  let isLoggingConsoleError = false; // Prevent infinite loops
  
  console.error = (...args: any[]) => {
    originalConsoleError.apply(console, args);
    
    // Prevent infinite loops by checking if we're already logging
    if (isLoggingConsoleError) return;
    
    // Only log if it looks like an actual error (not just debug messages)
    const message = args.join(' ');
    if (message.toLowerCase().includes('error') || message.toLowerCase().includes('failed')) {
      // Don't log messages that are already error logs to prevent loops
      if (message.includes('Failed to log error to backend') || 
          message.includes('Console Error') ||
          message.includes('Message: Message:')) {
        return;
      }
      
      isLoggingConsoleError = true;
      try {
        logErrorToBackend({
          error_type: 'Console Error',
          error_message: message,
          additional_data: {
            args: args,
            console: true
          },
          severity: 'low'
        });
      } finally {
        isLoggingConsoleError = false;
      }
    }
  };
}

// Helper for manual error logging
export function logError(error: Error, context?: string, severity: 'low' | 'medium' | 'high' | 'critical' = 'medium') {
  logErrorToBackend({
    error_type: context || 'Manual Error',
    error_message: error.message,
    stack_trace: error.stack,
    additional_data: {
      manual: true,
      context
    },
    severity
  });
}

// Helper for API errors
export function logApiError(error: any, endpoint: string, requestData?: any) {
  logErrorToBackend({
    error_type: 'API Error',
    error_message: error.message || 'API request failed',
    stack_trace: error.stack,
    additional_data: {
      endpoint,
      requestData,
      response: error.response,
      status: error.status,
      api: true
    },
    severity: 'medium'
  });
}

// Helper for user action errors
export function logUserActionError(action: string, error: Error, userContext?: any) {
  logErrorToBackend({
    error_type: 'User Action Error',
    error_message: `Error during ${action}: ${error.message}`,
    stack_trace: error.stack,
    additional_data: {
      action,
      userContext,
      userAction: true
    },
    severity: 'medium'
  });
}