const API_URL = "/api";

const TOKEN_KEY = "smartstay_token";
const USER_KEY = "smartstay_user";

// =========================================================
// REQUEST HELPER
// =========================================================
async function request(path, { method = "GET", body } = {}) {
  const token = getToken();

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
  return request("/auth/login", { method: "POST", body: { email, password, platform: "web" } });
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
// HOSTEL JOIN REQUESTS (Admin / Warden review queue)
// =========================================================
export function getPendingJoinRequests() {
  return request("/join-requests");
}

export function approveJoinRequest(id) {
  return request(`/join-requests/${id}/approve`, { method: "POST" });
}

export function rejectJoinRequest(id) {
  return request(`/join-requests/${id}/reject`, { method: "POST" });
}

export function getMyHostelReview() {
  return request("/reviews/me");
}

// =========================================================
// FIRST-TIME SETUP (creates the first Super Admin)
// =========================================================
export function getSetupStatus() {
  return request("/setup/status");
}

export function runSetup({ setupKey, fullName, email, password }) {
  return request("/setup", {
    method: "POST",
    body: { setupKey, fullName, email, password },
  });
}

// =========================================================
// PLATFORM (Super Admin only)
// =========================================================
export function getHostels() {
  return request("/platform/hostels");
}

export function createHostel({ hostelName, city, area, ownerName, ownerEmail, ownerPhone }) {
  return request("/platform/hostels", {
    method: "POST",
    body: { hostelName, city, area, ownerName, ownerEmail, ownerPhone },
  });
}

export function setHostelStatus(id, status) {
  return request(`/platform/hostels/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function getMe() {
  return request("/auth/me");
}

// =========================================================
// EMAIL VERIFICATION & PASSWORD RESET
// =========================================================
export function verifyEmail({ email, code }) {
  return request("/auth/verify-email", { method: "POST", body: { email, code, platform: "web" } });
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
// PROFILE
// =========================================================
export function updateProfile({ fullName, phone }) {
  return request("/auth/me", { method: "PUT", body: { fullName, phone } });
}

export function changePassword({ currentPassword, newPassword }) {
  return request("/auth/me/password", {
    method: "PUT",
    body: { currentPassword, newPassword },
  });
}

// =========================================================
// ADMIN
// =========================================================
export function getUsers() {
  return request("/users");
}

export function addUser({ fullName, email, phone, role }) {
  return request("/users", {
    method: "POST",
    body: { fullName, email, phone, role },
  });
}

export function setUserStatus(id, isActive) {
  return request(`/users/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}

export function getActivityLog() {
  return request("/users/activity");
}

// =========================================================
// DASHBOARD
// =========================================================
export function getUserStats() {
  return request("/users/stats");
}

// =========================================================
// HOSTEL & ROOM MANAGEMENT
// =========================================================
export function getStructure() {
  return request("/hostel/structure");
}

export function getAvailability() {
  return request("/hostel/availability");
}

export function createBranch({ name, address, city, wardenId }) {
  return request("/hostel/branches", {
    method: "POST",
    body: { name, address, city, wardenId },
  });
}

export function updateBranch(id, { name, address, city, wardenId }) {
  return request(`/hostel/branches/${id}`, {
    method: "PUT",
    body: { name, address, city, wardenId },
  });
}

export function deleteBranch(id) {
  return request(`/hostel/branches/${id}`, { method: "DELETE" });
}

export function createFloor({ branchId, floorNumber, label }) {
  return request("/hostel/floors", {
    method: "POST",
    body: { branchId, floorNumber, label },
  });
}

export function deleteFloor(id) {
  return request(`/hostel/floors/${id}`, { method: "DELETE" });
}

export function createRoom({ floorId, roomNumber, roomTypeId }) {
  return request("/hostel/rooms", {
    method: "POST",
    body: { floorId, roomNumber, roomTypeId },
  });
}

export function updateRoom(id, { roomNumber, roomTypeId }) {
  return request(`/hostel/rooms/${id}`, {
    method: "PUT",
    body: { roomNumber, roomTypeId },
  });
}

export function deleteRoom(id) {
  return request(`/hostel/rooms/${id}`, { method: "DELETE" });
}

export function setRoomStatus(id, status) {
  return request(`/hostel/rooms/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function addBed(roomId) {
  return request(`/hostel/rooms/${roomId}/beds`, { method: "POST" });
}

export function deleteBed(id) {
  return request(`/hostel/beds/${id}`, { method: "DELETE" });
}

export function setBedStatus(id, status) {
  return request(`/hostel/beds/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function getRoomTypes() {
  return request("/hostel/room-types");
}

export function createRoomType(roomType) {
  return request("/hostel/room-types", { method: "POST", body: roomType });
}

export function updateRoomType(id, roomType) {
  return request(`/hostel/room-types/${id}`, { method: "PUT", body: roomType });
}

export function deleteRoomType(id) {
  return request(`/hostel/room-types/${id}`, { method: "DELETE" });
}

export function getRentHistory(id) {
  return request(`/hostel/room-types/${id}/rent-history`);
}

// =========================================================
// RESIDENT & PAYMENT MANAGEMENT (Module 3)
// =========================================================
export function getResidents() {
  return request("/residents");
}

export function getFreeBeds() {
  return request("/residents/free-beds");
}

export function onboardResident({
  userId,
  bedId,
  cnic,
  guardianName,
  guardianContact,
  emergencyContact,
  checkInDate,
}) {
  return request("/residents/onboard", {
    method: "POST",
    body: { userId, bedId, cnic, guardianName, guardianContact, emergencyContact, checkInDate },
  });
}

export function checkOutResident(id, deductions) {
  return request(`/residents/${id}/check-out`, {
    method: "POST",
    body: { deductions },
  });
}

export function getPayments(status) {
  return request(status ? `/payments?status=${status}` : "/payments");
}

export function getDues() {
  return request("/payments/dues");
}

export function getResidentPayments(residentId) {
  return request(`/payments/resident/${residentId}`);
}

export function recordPayment({ residentId, amount, type, status, dueDate }) {
  return request("/payments", {
    method: "POST",
    body: { residentId, amount, type, status, dueDate },
  });
}

export function markPaymentPaid(id) {
  return request(`/payments/${id}/mark-paid`, { method: "PATCH" });
}

export function getMonthlyReport(year, month) {
  return request(`/payments/report?year=${year}&month=${month}`);
}

// =========================================================
// COMPLAINTS (Module 4)
// =========================================================
export function getComplaints(status) {
  return request(status ? `/complaints?status=${status}` : "/complaints");
}

export function updateComplaintStatus(id, status) {
  return request(`/complaints/${id}`, { method: "PATCH", body: { status } });
}

// =========================================================
// MAINTENANCE REQUESTS (Module 4)
// =========================================================
export function getMaintenanceRequests(status) {
  return request(status ? `/maintenance?status=${status}` : "/maintenance");
}

export function updateMaintenanceStatus(id, status) {
  return request(`/maintenance/${id}`, { method: "PATCH", body: { status } });
}

// =========================================================
// NOTICES (Module 4)
// =========================================================
export function getNotices() {
  return request("/notices");
}

export function createNotice({ title, body, branchId }) {
  return request("/notices", { method: "POST", body: { title, body, branchId: branchId || null } });
}

export function deleteNotice(id) {
  return request(`/notices/${id}`, { method: "DELETE" });
}

// =========================================================
// ROOMMATE PREFERENCES (Module 4)
// =========================================================
export function getRoommatePreferences() {
  return request("/roommate-preferences");
}

// =========================================================
// ROOM CHANGE REQUESTS (Module 4)
// =========================================================
export function getRoomChangeRequests(status) {
  return request(status ? `/room-change-requests?status=${status}` : "/room-change-requests");
}

export function updateRoomChangeRequestStatus(id, status) {
  return request(`/room-change-requests/${id}`, { method: "PATCH", body: { status } });
}

// =========================================================
// SESSION STORAGE
// =========================================================
export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  // Lets the sidebar show the new name right after a profile update
  window.dispatchEvent(new Event("smartstay-user-updated"));
}

export function getUser() {
  const stored = localStorage.getItem(USER_KEY);
  return stored ? JSON.parse(stored) : null;
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
