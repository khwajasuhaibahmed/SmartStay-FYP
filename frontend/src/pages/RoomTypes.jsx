import DashboardLayout from "../components/DashboardLayout";
import RoomTypesPanel from "../components/RoomTypesPanel";

// =========================================================
// ROOM TYPES & RENT PAGE
// The full management UI now lives in RoomTypesPanel, shared with the
// "Room Types & Rent" tab on Branches & Rooms so Admin never has to leave
// that page to set up AC/Non-AC options before adding a room.
// =========================================================
export default function RoomTypes() {
  return (
    <DashboardLayout title="Room Types & Rent">
      <h1 className="page-title mb-6">Room Types & Rent</h1>
      <RoomTypesPanel />
    </DashboardLayout>
  );
}
