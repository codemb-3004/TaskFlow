// Quick checks in the browser for fast feedback. The server validates again,
// because anyone can call the API without using this website.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAuth(values, { isRegister }) {
  const errors = {};
  if (isRegister && values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (!values.password) errors.password = 'Password is required';
  else if (isRegister && values.password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (isRegister && values.password !== values.confirmPassword) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function validateTaskForm(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = 'Title is required';
  return errors; // length limits are enforced by maxLength on the inputs
}
