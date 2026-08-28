export const SIGNAL_ID_PATTERN = /^EF-\d{8}-[A-Z]{1,6}(?:\.[A-Z]{1,2})?-\d{3}$/;

export function isValidSignalId(signalId: string): boolean {
  return SIGNAL_ID_PATTERN.test(signalId);
}
