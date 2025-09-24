import { api } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { getAuthData } from "~encore/auth";

// Database connection for error logging
const db = new SQLDatabase("error_logs", {
  migrations: "./migrations",
});

export interface LogErrorRequest {
  error_type: string;
  error_message: string;
  stack_trace?: string;
  url?: string;
  user_agent?: string;
  browser_info?: {
    userAgent: string;
    language: string;
    platform: string;
    cookieEnabled: boolean;
    onLine: boolean;
    viewport: {
      width: number;
      height: number;
    };
  };
  additional_data?: Record<string, any>;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export interface LogErrorResponse {
  id: number;
  logged_at: Date;
}

export const logError = api(
  { method: "POST", path: "/errors/log", expose: true },
  async (req: LogErrorRequest): Promise<LogErrorResponse> => {
    const auth = getAuthData();
    
    const row = await db.queryRow<{id: number, created_at: Date}>`
      INSERT INTO error_logs (
        user_id, error_type, error_message, stack_trace, url, 
        user_agent, browser_info, additional_data, severity
      ) VALUES (
        ${auth?.userID || null}, ${req.error_type}, ${req.error_message}, 
        ${req.stack_trace || null}, ${req.url || null}, 
        ${req.user_agent || null}, ${req.browser_info || null}, 
        ${req.additional_data || null}, ${req.severity || 'medium'}
      ) RETURNING id, created_at
    `;
    
    if (!row) throw new Error('Failed to insert error log');
    return {
      id: row.id,
      logged_at: row.created_at
    };
  }
);

export interface GetErrorsRequest {
  limit?: number;
  offset?: number;
  severity?: string;
  resolved?: boolean;
  user_id?: string;
}

export interface ErrorLog {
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
  created_at: Date;
  updated_at: Date;
}

export const getErrors = api(
  { method: "GET", path: "/errors", expose: true, auth: true },
  async (req: GetErrorsRequest) => {
    const auth = getAuthData()!;
    
    // Build query dynamically based on filters
    let query = 'SELECT * FROM error_logs WHERE user_id = $1';
    const params: any[] = [auth.userID];
    let paramIndex = 2;
    
    if (req.severity) {
      query += ` AND severity = $${paramIndex}`;
      params.push(req.severity);
      paramIndex++;
    }
    
    if (req.resolved !== undefined) {
      query += ` AND resolved = $${paramIndex}`;
      params.push(req.resolved);
      paramIndex++;
    }
    
    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(req.limit || 50, req.offset || 0);
    
    return await db.rawQueryAll<ErrorLog>(query, ...params);
  }
);

export const markErrorResolved = api(
  { method: "PATCH", path: "/errors/:id/resolve", expose: true, auth: true },
  async ({ id }: { id: number }): Promise<{ success: boolean }> => {
    await db.exec`
      UPDATE error_logs 
      SET resolved = TRUE, updated_at = NOW() 
      WHERE id = ${id}
    `;
    
    return { success: true };
  }
);