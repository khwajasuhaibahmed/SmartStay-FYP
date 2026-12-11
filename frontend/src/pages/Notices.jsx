import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { createNotice, deleteNotice, getNotices, getStructure } from "../services/api";

// =========================================================
// NOTICES (Admin + Warden)
// Post hostel-wide announcements, or scope one to a single branch.
// Module 4: Resident Portal.
// =========================================================
export default function Notices() {
  const [notices, setNotices] = useState([]);
  const [branches, setBranches] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [branchId, setBranchId] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadNotices = () =>
    getNotices()
      .then((data) => setNotices(data.notices))
      .catch((err) => setError(err.message || "Could not load notices"));

  useEffect(() => {
    Promise.all([loadNotices(), getStructure().then((data) => setBranches(data.branches))])
      .catch((err) => setError(err.message || "Could not load notices"))
      .finally(() => setLoading(false));
  }, []);

  const openForm = () => {
    setTitle("");
    setBody("");
    setBranchId("");
    setFormError("");
    setShowForm(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!title.trim()) return setFormError("Please enter a title");
    if (!body.trim()) return setFormError("Please enter the notice text");

    setSaving(true);
    try {
      await createNotice({ title: title.trim(), body: body.trim(), branchId: branchId || null });
      setShowForm(false);
      await loadNotices();
    } catch (err) {
      setFormError(err.message || "Could not post this notice");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (notice) => {
    if (!window.confirm(`Remove "${notice.title}"?`)) return;
    setError("");
    setBusyId(notice.id);
    try {
      await deleteNotice(notice.id);
      await loadNotices();
    } catch (err) {
      setError(err.message || "Could not remove this notice");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title="Notices">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notices</h1>
          <p className="page-subtitle">
            {notices.length} notice{notices.length === 1 ? "" : "s"} posted
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => (showForm ? setShowForm(false) : openForm())}>
          {showForm ? "Close" : "+ Post Notice"}
        </button>
      </div>

      {showForm && (
        <form className="bento-card mb-6" onSubmit={handleCreate}>
          <div className="card-header">
            <div>
              <div className="card-title">Post a notice</div>
              <p className="card-text form-intro">
                Leave "Branch" unset to show this to every resident in the hostel.
              </p>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label>Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Water supply maintenance" />
            </div>
            <div className="form-field">
              <label>Branch (optional)</label>
              <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                <option value="">All branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="form-field full">
              <label>Notice</label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="What do residents need to know?"
              />
            </div>
          </div>
          {formError && <div className="form-error">{formError}</div>}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Posting..." : "Post Notice"}
          </button>
        </form>
      )}

      {error && <div className="form-error">{error}</div>}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Branch</th>
              <th>Posted By</th>
              <th>Posted On</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="table-empty">Loading notices...</td></tr>
            ) : notices.length === 0 ? (
              <tr><td colSpan={5} className="table-empty">No notices posted yet.</td></tr>
            ) : (
              notices.map((n) => (
                <tr key={n.id}>
                  <td>
                    <div className="cell-title">{n.title}</div>
                    <div className="cell-sub">{n.body}</div>
                  </td>
                  <td className="cell-muted">{n.branch_name || "All branches"}</td>
                  <td className="cell-muted">{n.created_by_name || "—"}</td>
                  <td className="cell-muted">{new Date(n.created_at).toLocaleDateString("en-GB")}</td>
                  <td>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(n)}
                      disabled={busyId === n.id}
                    >
                      Remove
                    </button>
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
