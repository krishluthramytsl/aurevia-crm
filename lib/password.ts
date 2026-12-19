// Shared password strength policy used by signup and reset.
export const passwordRules =
  "Use at least 8 characters with an uppercase letter, a lowercase letter and a number.";

export function isStrongPassword(pw: string): boolean {
  return (
    pw.length >= 8 &&
    /[a-z]/.test(pw) &&
    /[A-Z]/.test(pw) &&
    /[0-9]/.test(pw)
  );
}
