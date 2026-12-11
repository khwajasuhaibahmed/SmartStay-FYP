import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

// The phone can't reach "localhost" on the laptop, so use the laptop's
// LAN IP that Expo is already serving from.
const host = Constants.expoConfig?.hostUri?.split(":")[0] || "localhost";
const API_URL = `http://${host}:5000/api`;

const TOKEN_KEY = "smartstay_token";
const USER_KEY = "smartstay_user";

// =========================================================
// REQUEST HELPER
// =========================================================
async function request(path, { method = "GET", body } = {}) {
  const token = await getToken();

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      data.message || data.errors?.[0]?.msg || "Something went wrong";
    const error = new Error(message);
    error.status = res.status;
    error.code = data.code;
    error.wait = data.wait;
    throw error;
  }

  return data;
}

// =========================================================
// AUTH
// =========================================================
export function loginUser({ email, password }) {
  return request("/auth/login", { method: "POST", body: { email, password, platform: "mobile" } });
}

export function registerUser({ fullName, email, phone, city, password }) {
  return request("/auth/register", {
    method: "POST",
    body: { fullName, email, phone, city, password },
  });
}

// Hostels a resident can browse after logging in (name, city, rating) —
// no hostel is chosen at sign-up anymore.
export function getJoinableHostels() {
  return request("/auth/hostels");
}

// A hostel's most recent reviews, so the resident can judge it before
// requesting to join.
export function getHostelReviews(hostelId) {
  return request(`/auth/hostels/${hostelId}/reviews`);
}

// Resident: rate the hostel they belong to (one review, editable).
export function submitHostelReview({ rating, comment }) {
  return request("/reviews", { method: "POST", body: { rating, comment } });
}

// =========================================================
// HOSTEL JOIN REQUESTS (resident side)
// =========================================================
export function requestToJoinHostel(hostelId) {
  return request("/join-requests", { method: "POST", body: { hostelId } });
}

export function getMyJoinRequest() {
  return request("/join-requests/me");
}

export function redeemJoinCode(code) {
  return request("/join-requests/redeem", { method: "POST", body: { code } });
}

export function getMyHostelReview() {
  return request("/reviews/me");
}

export function getMe() {
  return request("/auth/me");
}

// =========================================================
// COMPLAINTS (Module 4 - Resident Portal)
// =========================================================
export function getMyComplaints() {
  return request("/complaints/me");
}

export function submitComplaint({ category, priority, description }) {
  return request("/complaints", { method: "POST", body: { category, priority, description } });
}

// =========================================================
// MAINTENANCE REQUESTS (Module 4 - Resident Portal)
// =========================================================
export function getMyMaintenanceRequests() {
  return request("/maintenance/me");
}

export function submitMaintenanceRequest(issueDescription) {
  return request("/maintenance", { method: "POST", body: { issueDescription } });
}

// =========================================================
// NOTICES (Module 4 - Resident Portal)
// =========================================================
export function getMyNotices() {
  return request("/notices/me");
}

// =========================================================
// ROOMMATE PREFERENCES (Module 4 - Resident Portal)
// =========================================================
export function getMyRoommatePreferences() {
  return request("/roommate-preferences/me");
}

export function saveMyRoommatePreferences(preferences) {
  return request("/roommate-preferences/me", { method: "PUT", body: preferences });
}

// =========================================================
// ROOM CHANGE REQUESTS (Module 4 - Resident Portal)
// =========================================================
export function getMyRoomChangeRequests() {
  return request("/room-change-requests/me");
}

export function submitRoomChangeRequest({ requestedRoomTypeId, reason }) {
  return request("/room-change-requests", { method: "POST", body: { requestedRoomTypeId, reason } });
}

export function getRoomChangeRoomTypes() {
  return request("/room-change-requests/room-types");
}

// =========================================================
// EMAIL VERIFICATION & PASSWORD RESET
// =========================================================
export function verifyEmail({ email, code }) {
  return request("/auth/verify-email", { method: "POST", body: { email, code, platform: "mobile" } });
}

export function resendVerification(email) {
  return request("/auth/resend-verification", { method: "POST", body: { email } });
}

export function forgotPassword(email) {
  return request("/auth/forgot-password", { method: "POST", body: { email } });
}

export function resetPassword({ email, code, newPassword }) {
  return request("/auth/reset-password", {
    method: "POST",
    body: { email, code, newPassword },
  });
}

// =========================================================
// SESSION STORAGE
// =========================================================
export async function saveToken(token) {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function saveUser(user) {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getUser() {
  const stored = await AsyncStorage.getItem(USER_KEY);
  return stored ? JSON.parse(stored) : null;
}

export async function clearSession() {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}
