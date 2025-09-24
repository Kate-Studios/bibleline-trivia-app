import { logApiError } from './errorLogger';

/**
 * Wrapper function that automatically logs API errors
 * Use this to wrap backend API calls for automatic error tracking
 */
export async function withErrorLogging<T>(
  apiCall: () => Promise<T>,
  endpoint: string,
  requestData?: any
): Promise<T> {
  try {
    return await apiCall();
  } catch (error: any) {
    logApiError(error, endpoint, requestData);
    throw error; // Re-throw to maintain original behavior
  }
}

/**
 * Creates a wrapped backend client that automatically logs errors
 */
export function createLoggingBackend(backend: any) {
  return new Proxy(backend, {
    get(target, prop) {
      const value = target[prop];
      
      if (typeof value === 'object' && value !== null) {
        // If it's a service object, proxy its methods
        return new Proxy(value, {
          get(serviceTarget, methodProp) {
            const methodValue = serviceTarget[methodProp];
            
            if (typeof methodValue === 'function') {
              // Wrap API method calls with error logging
              return async (...args: any[]) => {
                try {
                  return await methodValue.apply(serviceTarget, args);
                } catch (error: any) {
                  const endpoint = `${String(prop)}.${String(methodProp)}`;
                  logApiError(error, endpoint, args);
                  throw error;
                }
              };
            }
            
            return methodValue;
          }
        });
      }
      
      return value;
    }
  });
}