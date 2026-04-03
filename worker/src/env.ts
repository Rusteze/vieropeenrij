export interface Env {
  DB: D1Database;
  RATE_LIMIT_PER_MINUTE?: string;
  LIVE_RESPONSE_WEIGHT?: string;
  MIN_LIVE_COUNT_FOR_NEW_RESPONSE?: string;
  MIN_UNIQUE_USERS_FOR_NEW_RESPONSE?: string;
  /** Komma-gescheiden lijst met toegestane browser-origins voor CORS (geen wildcard). */
  ALLOWED_ORIGINS?: string;
}
