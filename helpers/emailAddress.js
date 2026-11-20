const LOCAL_PART = /^[a-zA-Z0-9_+-]+(?:\.[a-zA-Z0-9_+-]+)*$/;
const DOMAIN_LABEL = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?$/;
const TOP_LEVEL_LABEL = /^[a-zA-Z]{2,63}$/;

export function isValidEmail(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) {
    return false;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 254) {
    return false;
  }
  const at = trimmed.indexOf('@');
  const local = trimmed.slice(0, at);
  if (at < 1 || local.length > 64 || !LOCAL_PART.test(local)) {
    return false;
  }
  const labels = trimmed.slice(at + 1).split('.');
  return (
    labels.length >= 2 &&
    TOP_LEVEL_LABEL.test(labels.at(-1)) &&
    labels.every(label => label.length <= 63 && DOMAIN_LABEL.test(label))
  );
}
