import {
  Building2,
  User,
  LayoutDashboard,
  Shield,
  Home,
  ClipboardList,
  Clock,
  Users,
  CreditCard,
  MessageSquare,
  Wrench,
  FileText,
  Megaphone,
  HeartHandshake,
  ArrowRightLeft,
} from "lucide-react";

// =========================================================
// ROLE NAVIGATION
// Items with a `path` are built; items without one are "Soon".
// =========================================================
export const roleConfig = {
  super_admin: {
    label: "SmartStay Super Admin",
    nav: [
      { label: "Hostels", icon: Building2, path: "/platform" },
      { label: "My Profile", icon: User, path: "/profile" },
    ],
  },
  admin: {
    label: "Administrator",
    nav: [
      { label: "Overview", icon: LayoutDashboard, path: "/dashboard" },
      { label: "Users & Roles", icon: Shield, path: "/users" },
      { label: "Branches & Rooms", icon: Home, path: "/rooms" },
      { label: "Availability", icon: ClipboardList, path: "/availability" },
      { label: "Activity Log", icon: Clock, path: "/activity" },
      { label: "My Profile", icon: User, path: "/profile" },
      { label: "Residents", icon: Users, path: "/residents" },
      { label: "Payments", icon: CreditCard, path: "/payments" },
      { label: "Complaints", icon: MessageSquare, path: "/complaints" },
      { label: "Maintenance", icon: Wrench, path: "/maintenance" },
      { label: "Notices", icon: Megaphone, path: "/notices" },
      { label: "Roommate Preferences", icon: HeartHandshake, path: "/roommate-preferences" },
      { label: "Room Change Requests", icon: ArrowRightLeft, path: "/room-change-requests" },
    ],
  },
  warden: {
    label: "Warden / Manager",
    nav: [
      { label: "Overview", icon: LayoutDashboard, path: "/dashboard" },
      { label: "Staff", icon: Wrench, path: "/users" },
      { label: "Rooms & Beds", icon: Home, path: "/rooms" },
      { label: "Availability", icon: ClipboardList, path: "/availability" },
      { label: "My Profile", icon: User, path: "/profile" },
      { label: "Residents", icon: Users, path: "/residents" },
      { label: "Payments", icon: CreditCard, path: "/payments" },
      { label: "Complaints", icon: MessageSquare, path: "/complaints" },
      { label: "Maintenance", icon: Wrench, path: "/maintenance" },
      { label: "Notices", icon: Megaphone, path: "/notices" },
      { label: "Roommate Preferences", icon: HeartHandshake, path: "/roommate-preferences" },
      { label: "Room Change Requests", icon: ArrowRightLeft, path: "/room-change-requests" },
    ],
  },
  staff: {
    label: "Staff",
    nav: [
      { label: "Overview", icon: LayoutDashboard, path: "/dashboard" },
      { label: "My Profile", icon: User, path: "/profile" },
      { label: "Complaints Queue", icon: MessageSquare, path: "/complaints" },
      { label: "Maintenance Tasks", icon: Wrench, path: "/maintenance" },
    ],
  },
  resident: {
    label: "Resident",
    nav: [
      { label: "Overview", icon: LayoutDashboard, path: "/dashboard" },
      { label: "My Profile", icon: User, path: "/profile" },
      { label: "My Room", icon: Home },
      { label: "My Payments", icon: CreditCard },
      { label: "My Complaints", icon: FileText },
    ],
  },
};

// Where a user should land after logging in.
export const homePath = (user) => {
  if (!user) return "/login";
  if (user.must_change_password) return "/change-password";
  if (user.role === "super_admin") return "/platform";
  return "/dashboard";
};

export const initials = (name = "") =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
