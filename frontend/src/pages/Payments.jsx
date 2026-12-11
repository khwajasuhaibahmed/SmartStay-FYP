import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import {
  getDues,
  getMonthlyReport,
  getPayments,
  getResidents,
  markPaymentPaid,
  recordPayment,
} from "../services/api";
import { checkAmount } from "../utils/validation";

const TYPE_LABEL = {
  rent: "Rent",
  security_deposit: "Security Deposit",
  fine: "Fine",
  refund: "Refund",
};

const STATUS_BADGE = {
  paid: "green",
  pending: "amber",
  overdue: "red",
};

const now = new Date();

// =========================================================
// PAYMENTS PAGE (Admin + Warden)
// Rent & deposit recording, payment history & receipts, outstanding dues,
// and the monthly financial report — Module 3: Resident & Payment Mgmt.
// =========================================================
export default function Payments() {
  const [activeTab, setActiveTab] = useState("payments"); // payments | dues | report

  const [payments, setPayments] = useState([]);
  const [dues, setDues] = useState([]);
  const [residents, setResidents] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");

  const [reportYear, setReportYear] = useState(now.getFullYear());
  const [reportMonth, setReportMonth] = useState(now.getMonth() + 1);
  const [report, setReport] = useState([]);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Record payment form
  const [showForm, setShowForm] = useState(false);
  const [residentId, setResidentId] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("rent");
  const [status, setStatus] = useState("pending");
  const [dueDate, setDueDate] = useState("");
  const [formError, setFormError] = useState("");

  const loadPayments = () =>
    getPayments(statusFilter === "all" ? null : statusFilter).then((data) =>
      setPayments(data.payments)
    );

  useEffect(() => {
    Promise.all([loadPayments(), getDues(), getResidents()])
      .then(([, duesData, residentData]) => {
        setDues(duesData.dues);
        setResidents(residentData.residents.filter((r) => r.status === "active"));
      })
      .catch((err) => setError(err.message || "Could not load payments"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!loading) loadPayments().catch((err) => setError(err.message || "Could not load payments"));
  }, [statusFilter]);

  const loadReport = () =>
    getMonthlyReport(reportYear, reportMonth)
      .then((data) => setReport(data.report))
      .catch((err) => setError(err.message || "Could not load the report"));

  useEffect(() => {
    if (activeTab === "report") loadReport();
  }, [activeTab, reportYear, reportMonth]);

  // =========================================================
  // RECORD PAYMENT
  // =========================================================
  const openForm = () => {
    setResidentId(residents[0] ? String(residents[0].id) : "");
    setAmount("");
    setType("rent");
    setStatus("pending");
    setDueDate("");
    setFormError("");
    setShowForm(true);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!residentId) return setFormError("Please pick a resident.");
    const amountError = checkAmount(amount, "Amount");
    if (amountError) return setFormError(amountError);

    setBusy(true);
    try {
      const data = await recordPayment({
        residentId: Number(residentId),
        amount: Number(amount),
        type,
        status,
        dueDate: dueDate || null,
      });
      setMessage(data.message);
      setShowForm(false);
      await Promise.all([loadPayments(), getDues().then((d) => setDues(d.dues))]);
    } catch (err) {
      setFormError(err.message || "Could not record this payment");
    } finally {
      setBusy(false);
    }
  };

  // =========================================================
  // MARK PAID
  // =========================================================
  const handleMarkPaid = async (payment) => {
    setError("");
    setBusy(true);
    try {
      const data = await markPaymentPaid(payment.id);
      setMessage(data.message);
      await Promise.all([loadPayments(), getDues().then((d) => setDues(d.dues))]);
    } catch (err) {
      setError(err.message || "Could not mark this payment as paid");
    } finally {
      setBusy(false);
    }
  };

  const totalDue = dues.reduce((sum, d) => sum + Number(d.total_due), 0);

  return (
    <DashboardLayout title="Payments">
      <div className="page-header">
        <div>
          <h1 className="page-title">Payments</h1>
          <p className="page-subtitle">
            {payments.length} payment record{payments.length === 1 ? "" : "s"} · Rs {totalDue}{" "}
            outstanding across {dues.length} resident{dues.length === 1 ? "" : "s"}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => (showForm ? setShowForm(false) : openForm())}>
          {showForm ? "Close" : "+ Record Payment"}
        </button>
      </div>

      <div className="toolbar">
        <div className="chip-group">
          <button className={`chip ${activeTab === "payments" ? "active" : ""}`} onClick={() => setActiveTab("payments")}>
            Payment History
          </button>
          <button className={`chip ${activeTab === "dues" ? "active" : ""}`} onClick={() => setActiveTab("dues")}>
            Outstanding Dues
          </button>
          <button className={`chip ${activeTab === "report" ? "active" : ""}`} onClick={() => setActiveTab("report")}>
            Monthly Report
          </button>
        </div>
      </div>

      {message && <div className="form-success">{message}</div>}
      {error && <div className="form-error">{error}</div>}

      {/* Record Payment Form */}
      {showForm && (
        <form className="bento-card mb-6" onSubmit={handleRecordPayment}>
          <div className="card-header">
            <div>
              <div className="card-title">Record a payment</div>
              <p className="card-text form-intro">
                Record rent, a security deposit, a fine or a refund. Mark it "Paid" if
                already collected, or "Pending" to track it as a due.
              </p>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label>Resident</label>
              <select className="form-select" value={residentId} onChange={(e) => setResidentId(e.target.value)}>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.full_name} ({r.room_number ? `${r.room_number}-${r.bed_label}` : "no bed"})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Type</label>
              <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                {Object.entries(TYPE_LABEL).map(([v, label]) => (
                  <option key={v} value={v}>{label}</option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Amount (Rs)</label>
              <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 15000" />
            </div>
            <div className="form-field">
              <label>Status</label>
              <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="pending">Pending</option>
                <option value="paid">Paid (collected now)</option>
              </select>
            </div>
            <div className="form-field">
              <label>Due Date (optional)</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          {formError && <div className="form-error">{formError}</div>}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving..." : "Record Payment"}
          </button>
        </form>
      )}

      {/* Payment History */}
      {activeTab === "payments" && (
        <>
          <div className="toolbar">
            <div className="chip-group">
              {["all", "pending", "overdue", "paid"].map((s) => (
                <button key={s} className={`chip ${statusFilter === s ? "active" : ""}`} onClick={() => setStatusFilter(s)}>
                  {s === "all" ? "All" : s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Resident</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Receipt</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="table-empty">Loading payments...</td></tr>
                ) : payments.length === 0 ? (
                  <tr><td colSpan={7} className="table-empty">No payment records yet.</td></tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="cell-title">{p.resident_name}</div>
                        <div className="cell-sub">{p.room_number ? `${p.room_number}-${p.bed_label}` : "—"}</div>
                      </td>
                      <td>{TYPE_LABEL[p.type]}</td>
                      <td className="cell-mono">Rs {p.amount}</td>
                      <td className="cell-muted">{p.due_date ? new Date(p.due_date).toLocaleDateString("en-GB") : "—"}</td>
                      <td>
                        <span className={`badge ${STATUS_BADGE[p.status]}`}>
                          <span className="dot" />
                          {p.status[0].toUpperCase() + p.status.slice(1)}
                        </span>
                      </td>
                      <td className="cell-mono">{p.receipt_number || "—"}</td>
                      <td>
                        {p.status !== "paid" && (
                          <button className="btn btn-primary btn-sm" onClick={() => handleMarkPaid(p)} disabled={busy}>
                            Mark Paid
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Outstanding Dues */}
      {activeTab === "dues" && (
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Resident</th>
                <th>Room / Bed</th>
                <th>Total Due</th>
                <th>Overdue Items</th>
              </tr>
            </thead>
            <tbody>
              {dues.length === 0 ? (
                <tr><td colSpan={4} className="table-empty">No outstanding dues. Everyone is paid up.</td></tr>
              ) : (
                dues.map((d) => (
                  <tr key={d.resident_id}>
                    <td className="cell-title">{d.full_name}</td>
                    <td className="cell-mono">{d.room_number ? `${d.room_number}-${d.bed_label}` : "—"}</td>
                    <td className="cell-mono">Rs {d.total_due}</td>
                    <td>
                      {d.overdue_count > 0 ? (
                        <span className="badge red"><span className="dot" />{d.overdue_count} overdue</span>
                      ) : (
                        <span className="badge amber"><span className="dot" />Not yet due</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Monthly Financial Report */}
      {activeTab === "report" && (
        <>
          <div className="toolbar">
            <div className="form-field">
              <label>Month</label>
              <select className="form-select" value={reportMonth} onChange={(e) => setReportMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {new Date(2000, m - 1, 1).toLocaleString("en-GB", { month: "long" })}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Year</label>
              <select className="form-select" value={reportYear} onChange={(e) => setReportYear(Number(e.target.value))}>
                {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Collected</th>
                  <th>Outstanding</th>
                </tr>
              </thead>
              <tbody>
                {report.length === 0 ? (
                  <tr><td colSpan={3} className="table-empty">No payment activity for this month.</td></tr>
                ) : (
                  report.map((r) => (
                    <tr key={r.type}>
                      <td>{TYPE_LABEL[r.type]}</td>
                      <td className="cell-mono">Rs {r.collected}</td>
                      <td className="cell-mono">Rs {r.outstanding}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
