import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { getComplaints, updateComplaintStatus } from "../services/api";

const PRIORITY_BADGE = {
  low: "green",
  medium: "amber",
  high: "red",
};

const STATUS_BADGE = {
  open: "amber",
  in_progress: "indigo",
  resolved: "green",
};

const STATUS_LABEL = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
};

// =========================================================
// COMPLAINTS QUEUE (Admin + Warden + Staff)
// Resident-filed complaints: triage (pick up) and resolve.
// Module 4: Resident Portal.
// =========================================================
export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadComplaints = () =>
    getComplaints(statusFilter === "all" ? null : statusFilter)
      .then((data) => setComplaints(data.complaints))
      .catch((err) => setError(err.message || "Could not load complaints"));

  useEffect(() => {
    loadComplaints().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!loading) loadComplaints();
  }, [statusFilter]);

  const handleStatus = async (complaint, status) => {
    setError("");
    setBusyId(complaint.id);
    try {
      await updateComplaintStatus(complaint.id, status);
      await loadComplaints();
    } catch (err) {
      setError(err.message || "Could not update this complaint");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title="Complaints">
      <div className="page-header">
        <div>
          <h1 className="page-title">Complaints</h1>
          <p className="page-subtitle">
            {complaints.length} complaint{complaints.length === 1 ? "" : "s"} in this hostel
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
              <th>Resident</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Description</th>
              <th>Status</th>
              <th>Assigned To</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="table-empty">Loading complaints...</td></tr>
            ) : complaints.length === 0 ? (
              <tr><td colSpan={7} className="table-empty">No complaints to show.</td></tr>
            ) : (
              complaints.map((c) => (
                <tr key={c.id}>
                  <td className="cell-title">{c.resident_name}</td>
                  <td>{c.category || "—"}</td>
                  <td>
                    <span className={`badge ${PRIORITY_BADGE[c.priority]}`}>
                      <span className="dot" />
                      {c.priority[0].toUpperCase() + c.priority.slice(1)}
                    </span>
                  </td>
                  <td className="cell-sub">{c.description}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[c.status]}`}>
                      <span className="dot" />
                      {STATUS_LABEL[c.status]}
                    </span>
                  </td>
                  <td className="cell-muted">{c.assigned_staff_name || "—"}</td>
                  <td>
                    <div className="action-group">
                      {c.status === "open" && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleStatus(c, "in_progress")}
                          disabled={busyId === c.id}
                        >
                          Pick Up
                        </button>
                      )}
                      {c.status !== "resolved" && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleStatus(c, "resolved")}
                          disabled={busyId === c.id}
                        >
                          Resolve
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
