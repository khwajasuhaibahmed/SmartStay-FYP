import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { getMaintenanceRequests, updateMaintenanceStatus } from "../services/api";

const STATUS_BADGE = {
  open: "amber",
  in_progress: "indigo",
  resolved: "green",
};

const STATUS_LABEL = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Completed",
};

// =========================================================
// MAINTENANCE TASKS (Admin + Warden + Staff)
// Resident-reported faults, tied to a room: triage (pick up) and complete.
// Module 4: Resident Portal.
// =========================================================
export default function Maintenance() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadRequests = () =>
    getMaintenanceRequests(statusFilter === "all" ? null : statusFilter)
      .then((data) => setRequests(data.requests))
      .catch((err) => setError(err.message || "Could not load maintenance requests"));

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
      await updateMaintenanceStatus(request.id, status);
      await loadRequests();
    } catch (err) {
      setError(err.message || "Could not update this request");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title="Maintenance">
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance Tasks</h1>
          <p className="page-subtitle">
            {requests.length} request{requests.length === 1 ? "" : "s"} in this hostel
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="chip-group">
          {["all", "open", "in_progress", "resolved"].map((s) => (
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
              <th>Room</th>
              <th>Reported By</th>
              <th>Issue</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="table-empty">Loading maintenance requests...</td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan={5} className="table-empty">No maintenance requests to show.</td></tr>
            ) : (
              requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="cell-title">{r.room_number}</div>
                    <div className="cell-sub">{r.branch_name}</div>
                  </td>
                  <td className="cell-muted">{r.resident_name || "—"}</td>
                  <td className="cell-sub">{r.issue_description}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[r.status]}`}>
                      <span className="dot" />
                      {STATUS_LABEL[r.status]}
                    </span>
                  </td>
                  <td>
                    <div className="action-group">
                      {r.status === "open" && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleStatus(r, "in_progress")}
                          disabled={busyId === r.id}
                        >
                          Pick Up
                        </button>
                      )}
                      {r.status !== "resolved" && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleStatus(r, "resolved")}
                          disabled={busyId === r.id}
                        >
                          Mark Complete
                        </button>
                      )}
                    </div>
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
