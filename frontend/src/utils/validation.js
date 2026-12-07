// Client-side validation mirrors the backend rules (the backend is still the source of truth)
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_RE = /^[A-Za-z0-9_.-]+$/;

export const MAX_FILE_MB = 2;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validatePassword(pw) {
  if (!pw) return 'Password is required';
  if (pw.length < 8 || pw.length > 64) return 'Password must be 8-64 characters';
  if (!/[a-z]/.test(pw)) return 'Password needs a lowercase letter';
  if (!/[A-Z]/.test(pw)) return 'Password needs an uppercase letter';
  if (!/[0-9]/.test(pw)) return 'Password needs a number';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Password needs a special character';
  return '';
}

export function validateSignup({ username, email, password, confirm }) {
  const e = {};
  const u = username.trim();
  if (!u) e.username = 'Username is required';
  else if (u.length < 3 || u.length > 30) e.username = 'Username must be 3-30 characters';
  else if (!USERNAME_RE.test(u)) e.username = 'Only letters, numbers, _ . - are allowed';
  if (!email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address';
  const pw = validatePassword(password);
  if (pw) e.password = pw;
  if (confirm !== password) e.confirm = 'Passwords do not match';
  return e;
}

export function validateLogin({ identifier, password }) {
  const e = {};
  const id = identifier.trim();
  if (!id) e.identifier = 'Username or email is required';
  else if (id.includes('@') && !EMAIL_RE.test(id)) e.identifier = 'Enter a valid email address';
  if (!password) e.password = 'Password is required';
  return e;
}

export function validateEmployee(v) {
  const e = {};
  const req = (k, label, max) => {
    const val = String(v[k] ?? '').trim();
    if (!val) e[k] = `${label} is required`;
    else if (val.length > max) e[k] = `${label} must be at most ${max} characters`;
  };
  req('first_name', 'First name', 50);
  req('last_name', 'Last name', 50);
  req('position', 'Position', 100);
  req('department', 'Department', 100);
  if (!String(v.email ?? '').trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address';
  const salary = Number(v.salary);
  if (v.salary === '' || v.salary === undefined) e.salary = 'Salary is required';
  else if (!Number.isFinite(salary) || salary <= 0) e.salary = 'Salary must be a positive number';
  else if (salary > 1e9) e.salary = 'Salary is too large';
  if (!v.date_of_joining) e.date_of_joining = 'Date of joining is required';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date_of_joining) || Number.isNaN(Date.parse(v.date_of_joining))) {
    e.date_of_joining = 'Enter a valid date';
  }
  return e;
}

export function validateImage(file) {
  if (!file) return '';
  if (!IMAGE_TYPES.includes(file.type)) return 'Invalid file type. Choose a JPEG, PNG or WebP image.';
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File too large. Maximum size is ${MAX_FILE_MB} MB.`;
  return '';
}

// MongoDB ObjectId format (checked before calling the API)
export const isValidId = (id) => /^[a-f0-9]{24}$/i.test(id || '');
