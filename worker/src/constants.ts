export const MAX_RESPONSE_LENGTH = 50;
export const MAX_CUE_PARAM_LENGTH = 80;
export const MAX_JSON_BYTES = 8192;
/** Max aantal associaties in /v1/aggregate (default blijft 5 voor game/result). */
export const MAX_AGGREGATE_LIMIT = 500;
export const MAX_MATCHES_ARRAY = 32;
export const MIN_USERNAME_LENGTH = 2;
export const MAX_USERNAME_LENGTH = 24;

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
