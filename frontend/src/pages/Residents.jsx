import { useEffect, useState } from "react";
import { BedSingle, UserPlus } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { initials } from "../constants/roles";
import {
  checkOutResident,
  getFreeBeds,
  getResidents,
  onboardResident,
} from "../services/api";
import { checkCnic, checkPhone } from "../utils/validation";

const avatarColors = ["#4F46E5", "#F43F5E", "#F59E0B", "#10B981", "#06B6D4", "#8B5CF6"];

// =========================================================
// RESIDENTS PAGE (Admin + Warden)
// Onboarding (CNIC, guardian, bed assignment) and check-out & deposit
// settlement for Module 3: Resident & Payment Management.
// =========================================================
export default function Residents() {
  const [residents, setResidents] = useState([]);
  const [pending, setPending] = useState([]);
  const [freeBeds, setFreeBeds] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Onboard form
  const [onboardingUserId, setOnboardingUserId] = useState(null);
  const [bedId, setBedId] = useState("");
  const [cnic, setCnic] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianContact, setGuardianContact] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [checkInDate, setCheckInDate] = useState(new Date().toISOString().slice(0, 10));
  const [formError, setFormError] = useState("");

  // Check-out form
  const [checkingOutId, setCheckingOutId] = useState(null);
  const [deductions, setDeductions] = useState("0");

  const load = () =>
    Promise.all([getResidents(), getFreeBeds()])
      .then(([residentData, bedData]) => {
        setResidents(residentData.residents);
        setPending(residentData.pending);
        setFreeBeds(bedData.beds);
      })
      .catch((err) => setError(err.message || "Could not load residents"))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  // =========================================================
  // ONBOARD: pick a pending resident, assign a bed, record CNIC/guardian
  // =========================================================
  const openOnboardForm = (userId) => {
    setOnboardingUserId(userId);
    setBedId(freeBeds[0] ? String(freeBeds[0].id) : "");
    setCnic("");
    setGuardianName("");
    setGuardianContact("");
    setEmergencyContact("");
    setCheckInDate(new Date().toISOString().slice(0, 10));
    setFormError("");
  };

  const closeOnboardForm = () => setOnboardingUserId(null);

  const handleOnboard = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!bedId) return setFormError("Please pick a bed.");
    const fieldError =
      checkCnic(cnic) || checkPhone(guardianContact) || checkPhone(emergencyContact);
    if (fieldError) return setFormError(fieldError);

    setBusy(true);
    setError("");
    try {
      const data = await onboardResident({
        userId: onboardingUserId,
        bedId: Number(bedId),
        cnic: cnic.trim(),
        guardianName: guardianName.trim(),
        guardianContact: guardianContact.trim(),
        emergencyContact: emergencyContact.trim(),
        checkInDate,
      });
      setMessage(data.message);
      closeOnboardForm();
      await load();
    } catch (err) {
      setFormError(err.message || "Could not onboard this resident");
    } finally {
      setBusy(false);
    }
  };

  // =========================================================
  // CHECK-OUT & DEPOSIT SETTLEMENT
  // =========================================================
  const openCheckOut = (resident) => {
    setCheckingOutId(resident.id);
    setDeductions("0");
  };

  const handleCheckOut = async (resident) => {
    setError("");
    setBusy(true);
    try {
      const data = await checkOutResident(resident.id, Number(deductions) || 0);
      setMessage(
        `${resident.full_name} checked out. Refunded Rs ${data.settlement?.refunded_amount ?? 0}.`
      );
      setCheckingOutId(null);
      await load();
    } catch (err) {
      setError(err.message || "Could not check out this resident");
    } finally {
      setBusy(false);
    }
  };

  const activeResidents = residents.filter((r) => r.status === "active");
  const checkedOutResidents = residents.filter((r) => r.status === "checked_out");

  return (
    <DashboardLayout title="Residents">
      <div className="page-header">
        <div>
          <h1 className="page-title">Residents</h1>
          <p className="page-subtitle">
            {activeResidents.length} active · {pending.length} awaiting onboarding ·{" "}
            {checkedOutResidents.length} checked out
          </p>
        </div>
      </div>

      {message && <div className="form-success">{message}</div>}
      {error && <div className="form-error">{error}</div>}

      {/* Pending onboarding: residents who joined the hostel but have no bed yet */}
      {pending.length > 0 && (
        <div className="bento-card mb-6">
          <div className="card-header">
            <div>
              <div className="card-title">Waiting to be onboarded</div>
              <p className="card-text form-intro">
                These residents have joined the hostel. Assign them a bed and record their
                CNIC and guardian details to finish onboarding them.
              </p>
            </div>
          </div>

          {pending.map((p) => (
            <div key={p.user_id} className="task-row">
              <div className="task-icon">
                <UserPlus size={18} />
              </div>
              <div className="task-text">
                <div className="cell-title">{p.full_name}</div>
                <div className="cell-sub">
                  {p.email}
                  {p.phone ? ` · ${p.phone}` : ""}
                </div>
              </div>
              <div className="action-group">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => openOnboardForm(p.user_id)}
                  disabled={freeBeds.length === 0}
                  title={freeBeds.length === 0 ? "No free beds available" : undefined}
                >
                  Onboard
                </button>
              </div>

              {onboardingUserId === p.user_id && (
                <form className="bento-card mt-4" style={{ width: "100%" }} onSubmit={handleOnboard}>
                  <div className="form-grid">
                    <div className="form-field">
                      <label>Bed</label>
                      <select className="form-select" value={bedId} onChange={(e) => setBedId(e.target.value)}>
                        {freeBeds.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.branch_name} · {b.room_number} · Bed {b.bed_label} (
                            {b.room_type_name || "No type"} — Rs {b.monthly_rate ?? 0}/mo)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label>CNIC (optional)</label>
                      <input value={cnic} onChange={(e) => setCnic(e.target.value)} placeholder="42101-1234567-1" />
                    </div>
                    <div className="form-field">
                      <label>Guardian Name (optional)</label>
                      <input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} />
                    </div>
                    <div className="form-field">
                      <label>Guardian Contact (optional)</label>
                      <input
                        value={guardianContact}
                        onChange={(e) => setGuardianContact(e.target.value)}
                        placeholder="0300-1234567"
                      />
                    </div>
                    <div className="form-field">
                      <label>Emergency Contact (optional)</label>
                      <input
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value)}
                        placeholder="0300-1234567"
                      />
                    </div>
                    <div className="form-field">
                      <label>Check-in Date</label>
                      <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} />
                    </div>
                  </div>
                  {formError && <div className="form-error">{formError}</div>}
                  <div className="action-group">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                      {busy ? "Saving..." : "Confirm Onboarding"}
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={closeOnboardForm}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Active + checked-out residents */}
      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Resident</th>
              <th>Room / Bed</th>
              <th>Rent</th>
              <th>Check-in</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="table-empty">Loading residents...</td>
              </tr>
            ) : residents.length === 0 ? (
              <tr>
                <td colSpan={6} className="table-empty">No residents onboarded yet.</td>
              </tr>
            ) : (
              residents.map((r) => (
                <tr key={r.id} className={r.status === "checked_out" ? "row-inactive" : ""}>
                  <td>
                    <div className="avatar-group">
                      <div className="avatar" style={{ background: avatarColors[r.user_id % avatarColors.length] }}>
                        {initials(r.full_name)}
                      </div>
                      <div>
                        <div className="cell-title">{r.full_name}</div>
                        <div className="cell-sub">{r.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="cell-mono">
                    {r.bed_id ? (
                      <>
                        <BedSingle size={14} /> {r.branch_name} · {r.room_number}-{r.bed_label}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{r.monthly_rate ? `Rs ${r.monthly_rate}/mo` : "—"}</td>
                  <td className="cell-muted">
                    {r.check_in_date ? new Date(r.check_in_date).toLocaleDateString("en-GB") : "—"}
                  </td>
                  <td>
                    {r.status === "active" ? (
                      <span className="badge green"><span className="dot" />Active</span>
                    ) : (
                      <span className="badge red"><span className="dot" />Checked Out</span>
                    )}
                  </td>
                  <td>
                    {r.status === "active" &&
                      (checkingOutId === r.id ? (
                        <div className="action-group">
                          <input
                            type="number"
                            min="0"
                            className="cell-mono"
                            style={{ width: 90 }}
                            value={deductions}
                            onChange={(e) => setDeductions(e.target.value)}
                            placeholder="Deductions"
                          />
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCheckOut(r)}
                            disabled={busy}
                          >
                            Confirm
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setCheckingOutId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button className="btn btn-secondary btn-sm" onClick={() => openCheckOut(r)}>
                          Check Out
                        </button>
                      ))}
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
