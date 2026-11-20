const INVALID_EMAIL_CHARS = /[,;?&#<>"\s]/;
const EMAIL_REGEX =
  /^([a-zA-Z0-9_\.\-+])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/;

export function isValidEmail(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) {
    return false;
  }
  const trimmed = value.trim();
  return (
    Boolean(trimmed) &&
    !INVALID_EMAIL_CHARS.test(trimmed) &&
    EMAIL_REGEX.test(trimmed)
  );
}
