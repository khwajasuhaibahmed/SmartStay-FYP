import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { getRoomChangeRequests, updateRoomChangeRequestStatus } from "../services/api";

const STATUS_BADGE = {
  pending: "amber",
  approved: "green",
  rejected: "red",
};

const STATUS_LABEL = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

// =========================================================
// ROOM CHANGE REQUESTS (Admin + Warden)
// Resident-filed requests to move rooms: approve or reject.
// Module 4: Resident Portal.
// =========================================================
export default function RoomChangeRequests() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadRequests = () =>
    getRoomChangeRequests(statusFilter === "all" ? null : statusFilter)
      .then((data) => setRequests(data.requests))
      .catch((err) => setError(err.message || "Could not load room change requests"));

  useEffect(() => {
    loadRequests().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!loading) loadRequests();
  }, [statusFilter]);

  const handleStatus = async (request, status) => {
    setError("");
    setBusyId(request.id);
    try {
      await updateRoomChangeRequestStatus(request.id, status);
      await loadRequests();
    } catch (err) {
      setError(err.message || "Could not update this request");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title="Room Change Requests">
      <div className="page-header">
        <div>
          <h1 className="page-title">Room Change Requests</h1>
          <p className="page-subtitle">
            {requests.length} request{requests.length === 1 ? "" : "s"} in this hostel
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="chip-group">
          {["all", "pending", "approved", "rejected"].map((s) => (
            <button
              key={s}
              className={`chip ${statusFilter === s ? "active" : ""}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === "all" ? "All" : STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Resident</th>
              <th>Current Room</th>
              <th>Requested Type</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="table-empty">Loading requests...</td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan={6} className="table-empty">No room change requests to show.</td></tr>
            ) : (
              requests.map((r) => (
                <tr key={r.id}>
                  <td className="cell-title">{r.resident_name}</td>
                  <td className="cell-muted">{r.current_room_number || "—"}</td>
                  <td className="cell-muted">{r.requested_room_type_name || "—"}</td>
                  <td className="cell-sub">{r.reason}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[r.status]}`}>
                      <span className="dot" />
                      {STATUS_LABEL[r.status]}
                    </span>
                  </td>
                  <td>
                    {r.status === "pending" && (
                      <div className="action-group">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleStatus(r, "approved")}
                          disabled={busyId === r.id}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleStatus(r, "rejected")}
                          disabled={busyId === r.id}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
