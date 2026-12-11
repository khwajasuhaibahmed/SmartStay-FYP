import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { getRoommatePreferences } from "../services/api";

const LABELS = {
  sleep_schedule: { early_bird: "Early Bird", night_owl: "Night Owl", flexible: "Flexible" },
  study_habits: { silence: "Needs Silence", music: "Studies with Music", group_study: "Group Study", flexible: "Flexible" },
  social_habits: { introvert: "Introvert", extrovert: "Extrovert", balanced: "Balanced" },
};

// =========================================================
// ROOMMATE PREFERENCES (Admin + Warden)
// Read-only view of every active resident's roommate questionnaire,
// to help judge compatibility. Residents fill this in on mobile.
// Module 4: Resident Portal.
// =========================================================
export default function RoommatePreferences() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRoommatePreferences()
      .then((data) => setRows(data.preferences))
      .catch((err) => setError(err.message || "Could not load roommate preferences"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Roommate Preferences">
      <div className="page-header">
        <div>
          <h1 className="page-title">Roommate Preferences</h1>
          <p className="page-subtitle">
            {rows.length} resident{rows.length === 1 ? "" : "s"} in this hostel
          </p>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Resident</th>
              <th>Room</th>
              <th>Sleep Schedule</th>
              <th>Cleanliness</th>
              <th>Noise Tolerance</th>
              <th>Study Habits</th>
              <th>Social Habits</th>
              <th>Smokes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="table-empty">Loading preferences...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={8} className="table-empty">No active residents yet.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.resident_id}>
                  <td className="cell-title">{r.full_name}</td>
                  <td className="cell-muted">
                    {r.room_number ? `${r.branch_name} · ${r.room_number}${r.bed_label || ""}` : "—"}
                  </td>
                  <td className="cell-muted">{LABELS.sleep_schedule[r.sleep_schedule] || "—"}</td>
                  <td className="cell-muted">{r.cleanliness_level ? `${r.cleanliness_level} / 5` : "—"}</td>
                  <td className="cell-muted">{r.noise_tolerance ? `${r.noise_tolerance} / 5` : "—"}</td>
                  <td className="cell-muted">{LABELS.study_habits[r.study_habits] || "—"}</td>
                  <td className="cell-muted">{LABELS.social_habits[r.social_habits] || "—"}</td>
                  <td className="cell-muted">{r.smokes ? "Yes" : "No"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
