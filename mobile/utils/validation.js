// =========================================================
// FORM VALIDATION (same rules as the web app and backend)
// Each function returns an error message, or "" when valid.
// =========================================================

// Must start with a letter; only letters and spaces.
export const checkName = (value, label = "Name") => {
  const name = value.trim();
  if (!name) return `Please enter your ${label.toLowerCase()}`;
  if (!/^[A-Za-z]/.test(name)) return `${label} must start with a letter`;
  if (!/^[A-Za-z][A-Za-z ]*$/.test(name))
    return `${label} can contain only letters and spaces`;
  if (name.length < 2) return `${label} must be at least 2 characters`;
  return "";
};

// Must contain @ and look like name@domain.com
export const checkEmail = (value) => {
  const email = value.trim();
  if (!email) return "Please enter your email";
  if (!email.includes("@")) return "Email must contain the @ sign (e.g. name@gmail.com)";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Please enter a valid email (e.g. name@gmail.com)";
  return "";
};

// At least 6 characters.
export const checkPassword = (value, label = "Password") => {
  if (!value) return `Please enter your ${label.toLowerCase()}`;
  if (value.length < 6) return `${label} must be at least 6 characters`;
  return "";
};

// Optional Pakistani mobile number, e.g. 0300-1234567
export const checkPhone = (value) => {
  const phone = value.trim();
  if (phone && !/^03\d{2}-?\d{7}$/.test(phone))
    return "Please enter a valid phone (e.g. 0300-1234567)";
  return "";
};

// Resident's own area/city at sign-up, e.g. "Gulshan-e-Iqbal, Karachi"
export const checkArea = (value) => {
  const area = value.trim();
  if (!area) return "Please enter your area or city";
  if (!/^[A-Za-z]/.test(area)) return "Area/city must start with a letter";
  if (area.length < 2) return "Area/city must be at least 2 characters";
  return "";
};

// Hostel join code, e.g. IGH-4821
export const checkHostelCode = (value) => {
  const code = value.trim().toUpperCase();
  if (!code) return "Please enter your hostel code (ask your warden)";
  if (!/^[A-Z]{2,6}-\d{4}$/.test(code)) return "Hostel code must look like IGH-4821";
  return "";
};
