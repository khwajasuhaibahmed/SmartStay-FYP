import { useEffect, useState } from "react";
import { BedDouble, CheckCircle2, User, Pin, Wrench } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { floorName } from "../constants/rooms";
import { getAvailability } from "../services/api";

// =========================================================
// FLOOR-WISE ROOM & BED AVAILABILITY PAGE (Admin + Warden)
// =========================================================
export default function Availability() {
  const [floors, setFloors] = useState([]);
  const [branchFilter, setBranchFilter] = useState("all");
  const [highlight, setHighlight] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAvailability()
      .then((data) => setFloors(data.floors))
      .catch((err) => setError(err.message || "Could not load availability"))
      .finally(() => setLoading(false));
  }, []);

  // One chip per branch
  const branches = floors.reduce(
    (list, f) =>
      list.some((b) => b.id === f.branch_id)
        ? list
        : [...list, { id: f.branch_id, name: f.branch_name }],
    []
  );

  const shown =
    branchFilter === "all" ? floors : floors.filter((f) => f.branch_id === branchFilter);

  const total = (key) => shown.reduce((sum, f) => sum + f[key], 0);

  const kpis = [
    { title: "Total Beds", value: total("beds"), icon: BedDouble, color: "blue", key: "beds" },
    { title: "Available", value: total("available"), icon: CheckCircle2, color: "emerald", key: "available" },
    { title: "Occupied", value: total("occupied"), icon: User, color: "cyan", key: "occupied" },
    { title: "Reserved", value: total("reserved"), icon: Pin, color: "amber", key: "reserved" },
    { title: "Under Maintenance", value: total("maintenance"), icon: Wrench, color: "rose", key: "maintenance" },
  ];

  const handleKpiClick = (key) => {
    setHighlight((prev) => (prev === key ? null : key));
    document.getElementById("availability-table")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <DashboardLayout title="Availability">
      <div className="page-header">
        <div>
          <h1 className="page-title">Room & Bed Availability</h1>
          <p className="page-subtitle">
            Floor-wise view · {total("rooms")} room{total("rooms") === 1 ? "" : "s"} on{" "}
            {shown.length} floor{shown.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        {kpis.map((k) => (
          <div
            key={k.title}
            className={`kpi clickable ${highlight === k.key ? "kpi-active" : ""}`}
            onClick={() => handleKpiClick(k.key)}
          >
            <div className="kpi-top">
              <div className="kpi-title">{k.title}</div>
              <div className={`kpi-icon ${k.color}`}><k.icon size={18} /></div>
            </div>
            <div className="kpi-value">{loading ? "—" : k.value}</div>
            <div className="kpi-link">{highlight === k.key ? "Clear highlight" : "Highlight column"} →</div>
          </div>
        ))}
      </div>

      {/* Branch filter */}
      {branches.length > 1 && (
        <div className="toolbar">
          <div className="chip-group">
            <button
              className={`chip ${branchFilter === "all" ? "active" : ""}`}
              onClick={() => setBranchFilter("all")}
            >
              All branches
            </button>
            {branches.map((b) => (
              <button
                key={b.id}
                className={`chip ${branchFilter === b.id ? "active" : ""}`}
                onClick={() => setBranchFilter(b.id)}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <div className="form-error">{error}</div>}

      {/* Floor-wise Table */}
      <div className="table-card" id="availability-table">
        <table>
          <thead>
            <tr>
              <th>Floor</th>
              <th>Rooms</th>
              <th className={highlight === "beds" ? "col-highlight" : ""}>Beds</th>
              <th className={highlight === "available" ? "col-highlight" : ""}>Available</th>
              <th className={highlight === "occupied" ? "col-highlight" : ""}>Occupied</th>
              <th className={highlight === "reserved" ? "col-highlight" : ""}>Reserved</th>
              <th className={highlight === "maintenance" ? "col-highlight" : ""}>Maintenance</th>
              <th>Occupancy</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" className="table-empty">Loading availability...</td>
              </tr>
            ) : shown.length === 0 ? (
              <tr>
                <td colSpan="8" className="table-empty">
                  No floors yet. Add branches and floors on Branches & Rooms.
                </td>
              </tr>
            ) : (
              shown.map((f) => {
                const occupancy = f.beds ? Math.round((f.occupied / f.beds) * 100) : 0;
                return (
                  <tr key={f.floor_id}>
                    <td>
                      <div className="cell-title">
                        {floorName({ label: f.floor_label, floor_number: f.floor_number })}
                      </div>
                      <div className="cell-sub">{f.branch_name}</div>
                    </td>
                    <td className="cell-muted">{f.rooms}</td>
                    <td className={`cell-muted ${highlight === "beds" ? "col-highlight" : ""}`}>{f.beds}</td>
                    <td className={highlight === "available" ? "col-highlight" : ""}>
                      <span className="badge green">{f.available}</span>
                    </td>
                    <td className={highlight === "occupied" ? "col-highlight" : ""}>
                      <span className="badge indigo">{f.occupied}</span>
                    </td>
                    <td className={highlight === "reserved" ? "col-highlight" : ""}>
                      <span className="badge amber">{f.reserved}</span>
                    </td>
                    <td className={highlight === "maintenance" ? "col-highlight" : ""}>
                      <span className="badge red">{f.maintenance}</span>
                    </td>
                    <td>
                      <div className="occupancy">
                        <div className="occupancy-bar">
                          <div className="occupancy-fill" style={{ width: `${occupancy}%` }} />
                        </div>
                        <span className="cell-sub">{occupancy}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
