export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  errors: string[] | null;
  /** Stable error code from the backend; only on failures. */
  code?: string | null;
  traceId?: string | null;
  timestamp: string;
}
