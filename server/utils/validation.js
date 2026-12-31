const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 10;

export function validateRegistration({ email, password, displayName }) {
  const errors = {};
  const normalizedEmail = email?.trim().toLowerCase() ?? '';
  const normalizedDisplayName = displayName?.trim() ?? '';

  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 254) {
    errors.email = 'Enter a valid email address.';
  }
  if (!normalizedDisplayName || normalizedDisplayName.length > 80) {
    errors.displayName = 'Display name must be between 1 and 80 characters.';
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
    errors.password = `Password must be between ${MIN_PASSWORD_LENGTH} and 128 characters.`;
  }

  return { errors, value: { email: normalizedEmail, displayName: normalizedDisplayName, password } };
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email?.trim()) errors.email = 'Email is required.';
  if (!password) errors.password = 'Password is required.';
  return { errors };
}
