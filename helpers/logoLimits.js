export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

// Base64 needs four characters per three bytes. Allow 64 more characters
// for an image MIME prefix, including data:image/svg+xml;base64,.
export const MAX_LOGO_DATA_URL = 4 * Math.ceil(MAX_LOGO_BYTES / 3) + 64;
