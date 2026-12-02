import { useEffect, useState } from "react";
import { Check, BedSingle } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import RoomTypesPanel from "../components/RoomTypesPanel";
import { FACILITIES, ROOM_TYPE_NAME_PRESETS, floorName, statusConfig } from "../constants/rooms";
import {
  addBed,
  createBranch,
  createFloor,
  createRoom,
  createRoomType,
  deleteBed,
  deleteBranch,
  deleteFloor,
  deleteRoom,
  getRoomTypes,
  getStructure,
  getUser,
  getUsers,
  setBedStatus,
  setRoomStatus,
  updateBranch,
  updateRoom,
} from "../services/api";
import { checkAmount, checkCity, checkPlaceName, checkRoomNumber } from "../utils/validation";

const STATUSES = Object.keys(statusConfig);

// Beds of a list of rooms, counted by status.
const countBeds = (rooms) => {
  const beds = rooms.flatMap((r) => r.beds);
  return { total: beds.length, free: beds.filter((b) => b.status === "available").length };
};

// =========================================================
// BRANCHES & ROOMS PAGE (Admin sets up · Admin + Warden update status)
// =========================================================
const CUSTOM_NAME = "__custom__";

export default function Rooms() {
  const isAdmin = getUser()?.role === "admin";

  // One page, two tabs: Branches & Rooms, and Room Types & Rent — instead
  // of two separate nav items the Admin had to jump between.
  const [activeTab, setActiveTab] = useState("branches");

  const [branches, setBranches] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [wardens, setWardens] = useState([]);
  const [branchId, setBranchId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Branch form
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState(null);
  const [branchName, setBranchName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [wardenId, setWardenId] = useState("");
  const [branchError, setBranchError] = useState("");

  // Combined "Add Room" form: picks or creates a floor, picks or creates a
  // room type, and creates the room, all in one step (one form instead of
  // three separate pages/buttons).
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [roomNumber, setRoomNumber] = useState("");
  const [roomError, setRoomError] = useState("");

  const [floorMode, setFloorMode] = useState("existing"); // "existing" | "new"
  const [roomFloorId, setRoomFloorId] = useState("");
  const [newFloorNumber, setNewFloorNumber] = useState("0");
  const [newFloorLabel, setNewFloorLabel] = useState("");

  const [typeMode, setTypeMode] = useState("existing"); // "existing" | "new"
  const [roomTypeId, setRoomTypeId] = useState("");
  const [newTypeNamePreset, setNewTypeNamePreset] = useState(ROOM_TYPE_NAME_PRESETS[0]);
  const [newTypeCustomName, setNewTypeCustomName] = useState("");
  const [newTypeIsAc, setNewTypeIsAc] = useState(false);
  const [newTypeSharing, setNewTypeSharing] = useState("2");
  const [newTypeRate, setNewTypeRate] = useState("");
  const [newTypeDeposit, setNewTypeDeposit] = useState("");
  const [newTypeFacilities, setNewTypeFacilities] = useState([]);

  // The bed whose status panel is open
  const [selectedBedId, setSelectedBedId] = useState(null);

  const newTypeName =
    newTypeNamePreset === CUSTOM_NAME ? newTypeCustomName : newTypeNamePreset;

  const loadStructure = () =>
    getStructure()
      .then((data) => {
        setBranches(data.branches);
        setBranchId((current) =>
          data.branches.some((b) => b.id === current) ? current : data.branches[0]?.id || null
        );
      })
      .catch((err) => setError(err.message || "Could not load rooms"))
      .finally(() => setLoading(false));

  useEffect(() => {
    loadStructure();
    getRoomTypes()
      .then((data) => setRoomTypes(data.roomTypes))
      .catch(() => setRoomTypes([]));
    if (isAdmin) {
      getUsers()
        .then((data) => setWardens(data.users.filter((u) => u.role === "warden" && u.is_active)))
        .catch(() => setWardens([]));
    }
  }, []);

  const branch = branches.find((b) => b.id === branchId);

  // Runs a change, shows its message or error, then reloads the rooms.
  const run = async (action, onDone) => {
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const data = await action();
      if (data?.message) setMessage(data.message);
      if (onDone) onDone(data);
      await loadStructure();
      return true;
    } catch (err) {
      setError(err.message || "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  };

  // =========================================================
  // BRANCH: ADD / EDIT / DELETE
  // =========================================================
  const openBranchForm = (b) => {
    setEditingBranchId(b ? b.id : null);
    setBranchName(b ? b.name : "");
    setCity(b?.city || "");
    setAddress(b?.address || "");
    setWardenId(b?.warden_id ? String(b.warden_id) : "");
    setBranchError("");
    setShowBranchForm(true);
  };

  const handleSaveBranch = async (e) => {
    e.preventDefault();
    setBranchError("");

    const fieldError = checkPlaceName(branchName, "Branch name") || checkCity(city);
    if (fieldError) return setBranchError(fieldError);

    const body = {
      name: branchName.trim(),
      city: city.trim(),
      address: address.trim(),
      wardenId: wardenId ? Number(wardenId) : null,
    };

    const ok = await run(
      () => (editingBranchId ? updateBranch(editingBranchId, body) : createBranch(body)),
      (data) => setBranchId(data.branch.id)
    );
    if (ok) setShowBranchForm(false);
  };

  const handleDeleteBranch = () => {
    if (
      !window.confirm(
        `Delete the branch "${branch.name}" with all its floors, rooms and beds?`
      )
    )
      return;
    run(() => deleteBranch(branch.id));
  };

  // =========================================================
  // FLOOR: DELETE (adding a floor now happens inline inside the Add Room form)
  // =========================================================
  const handleDeleteFloor = (floor) => {
    if (!window.confirm(`Delete ${floorName(floor)} with all its rooms and beds?`)) return;
    run(() => deleteFloor(floor.id));
  };

  const toggleNewTypeFacility = (f) =>
    setNewTypeFacilities((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));

  // =========================================================
  // ROOM: ADD (combined: floor + room type + room, in one form) / EDIT / DELETE / STATUS
  // =========================================================
  const openRoomForm = (floorId, room) => {
    setEditingRoomId(room ? room.id : null);
    setRoomNumber(room ? room.room_number : "");

    const defaultFloorId = room ? room.floor_id : floorId || branch?.floors[0]?.id;
    setFloorMode(defaultFloorId ? "existing" : "new");
    setRoomFloorId(defaultFloorId ? String(defaultFloorId) : "");
    setNewFloorNumber("0");
    setNewFloorLabel("");

    setTypeMode("existing");
    setRoomTypeId(room ? String(room.room_type_id) : roomTypes[0] ? String(roomTypes[0].id) : "");
    setNewTypeNamePreset(ROOM_TYPE_NAME_PRESETS[0]);
    setNewTypeCustomName("");
    setNewTypeIsAc(false);
    setNewTypeSharing("2");
    setNewTypeRate("");
    setNewTypeDeposit("");
    setNewTypeFacilities([]);

    setRoomError("");
    setShowRoomForm(true);
  };

  const closeRoomForm = () => {
    setShowRoomForm(false);
    setEditingRoomId(null);
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    setRoomError("");

    // Editing an existing room: just update number + type, nothing to create.
    if (editingRoomId) {
      const fieldError = checkRoomNumber(roomNumber) || (!roomTypeId ? "Please pick a room type" : "");
      if (fieldError) return setRoomError(fieldError);
      const ok = await run(() =>
        updateRoom(editingRoomId, { roomNumber: roomNumber.trim(), roomTypeId: Number(roomTypeId) })
      );
      if (ok) closeRoomForm();
      return;
    }

    // Adding a room: validate whichever floor/type fields are in play.
    const roomNumberError = checkRoomNumber(roomNumber);
    if (roomNumberError) return setRoomError(roomNumberError);

    if (floorMode === "existing" && !roomFloorId) {
      return setRoomError("Please pick a floor, or choose “+ New floor”.");
    }
    if (floorMode === "new" && (Number.isNaN(Number(newFloorNumber)) || newFloorNumber === "")) {
      return setRoomError("Please pick a floor number.");
    }

    if (typeMode === "existing" && !roomTypeId) {
      return setRoomError("Please pick a room type, or choose “+ New room type”.");
    }
    if (typeMode === "new") {
      const typeFieldError =
        checkPlaceName(newTypeName, "Room type name") || checkAmount(newTypeRate, "Monthly rent");
      if (typeFieldError) return setRoomError(typeFieldError);
    }

    setBusy(true);
    setError("");
    try {
      // 1. Resolve (or create) the floor.
      let floorId = roomFloorId;
      if (floorMode === "new") {
        const floorData = await createFloor({
          branchId: branch.id,
          floorNumber: Number(newFloorNumber),
          label: newFloorLabel.trim(),
        });
        floorId = floorData.floor.id;
      }

      // 2. Resolve (or create) the room type.
      let typeId = roomTypeId;
      if (typeMode === "new") {
        const typeData = await createRoomType({
          name: newTypeName.trim(),
          isAc: newTypeIsAc,
          sharingCapacity: Number(newTypeSharing),
          facilities: newTypeFacilities,
          description: "",
          monthlyRate: Number(newTypeRate),
          securityDeposit: newTypeDeposit === "" ? 0 : Number(newTypeDeposit),
        });
        typeId = typeData.roomType.id;
      }

      // 3. Create the room itself, with its beds.
      const data = await createRoom({
        floorId: Number(floorId),
        roomNumber: roomNumber.trim(),
        roomTypeId: Number(typeId),
      });
      if (data?.message) setMessage(data.message);
      await Promise.all([loadStructure(), getRoomTypes().then((d) => setRoomTypes(d.roomTypes))]);
      closeRoomForm();
    } catch (err) {
      setRoomError(err.message || "Could not add the room");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRoom = (room) => {
    if (!window.confirm(`Delete room ${room.room_number} and its beds?`)) return;
    run(() => deleteRoom(room.id));
  };

  const handleRoomStatus = (room, status) => run(() => setRoomStatus(room.id, status));

  // =========================================================
  // BED: ADD / REMOVE / STATUS
  // =========================================================
  const handleBedStatus = async (bed, status) => {
    const ok = await run(() => setBedStatus(bed.id, status));
    if (ok) setSelectedBedId(null);
  };

  const handleDeleteBed = async (bed) => {
    const ok = await run(() => deleteBed(bed.id));
    if (ok) setSelectedBedId(null);
  };

  // Combined Add Room form: floor + room type + room number, all in one
  // step. Editing an existing room shows a shorter version (just number + type).
  const roomForm = (
    <form className="room-form" onSubmit={handleSaveRoom}>
      <div className="form-grid">
        {!editingRoomId && (
          <div className="form-field">
            <label>Floor</label>
            <select
              className="form-select"
              value={floorMode === "new" ? "__new__" : roomFloorId}
              onChange={(e) =>
                e.target.value === "__new__"
                  ? setFloorMode("new")
                  : (setFloorMode("existing"), setRoomFloorId(e.target.value))
              }
            >
              <option value="" disabled>
                Select a floor
              </option>
              {branch?.floors.map((f) => (
                <option key={f.id} value={f.id}>
                  {floorName(f)}
                </option>
              ))}
              <option value="__new__">+ New floor</option>
            </select>
          </div>
        )}

        {!editingRoomId && floorMode === "new" && (
          <>
            <div className="form-field">
              <label>New Floor Number</label>
              <select
                className="form-select"
                value={newFloorNumber}
                onChange={(e) => setNewFloorNumber(e.target.value)}
              >
                {Array.from({ length: 23 }, (_, i) => i - 2).map((n) => (
                  <option key={n} value={n}>
                    {floorName({ floor_number: n })}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Floor Label (optional)</label>
              <input
                value={newFloorLabel}
                onChange={(e) => setNewFloorLabel(e.target.value)}
                placeholder="e.g. Girls Wing"
              />
            </div>
          </>
        )}

        <div className="form-field">
          <label>Room Number</label>
          <input
            value={roomNumber}
            onChange={(e) => setRoomNumber(e.target.value)}
            placeholder="e.g. 101 or G-04"
          />
        </div>

        <div className="form-field">
          <label>Room Type</label>
          <select
            className="form-select"
            value={typeMode === "new" ? "__new__" : roomTypeId}
            onChange={(e) =>
              e.target.value === "__new__"
                ? setTypeMode("new")
                : (setTypeMode("existing"), setRoomTypeId(e.target.value))
            }
          >
            <option value="" disabled>
              Select a room type
            </option>
            {roomTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.sharing_capacity} bed{t.sharing_capacity === 1 ? "" : "s"})
              </option>
            ))}
            {!editingRoomId && <option value="__new__">+ New room type</option>}
          </select>
        </div>
      </div>

      {!editingRoomId && typeMode === "new" && (
        <div className="form-grid new-type-grid">
          <div className="form-field">
            <label>Room Type Name</label>
            <select
              className="form-select"
              value={newTypeNamePreset}
              onChange={(e) => setNewTypeNamePreset(e.target.value)}
            >
              {ROOM_TYPE_NAME_PRESETS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              <option value={CUSTOM_NAME}>Other (type your own)...</option>
            </select>
          </div>
          {newTypeNamePreset === CUSTOM_NAME && (
            <div className="form-field">
              <label>Custom Name</label>
              <input
                value={newTypeCustomName}
                onChange={(e) => setNewTypeCustomName(e.target.value)}
                placeholder="e.g. Girls Wing Premium"
              />
            </div>
          )}
          <div className="form-field">
            <label>Air Conditioning</label>
            <select
              className="form-select"
              value={newTypeIsAc ? "ac" : "non-ac"}
              onChange={(e) => setNewTypeIsAc(e.target.value === "ac")}
            >
              <option value="non-ac">Non-AC</option>
              <option value="ac">AC</option>
            </select>
          </div>
          <div className="form-field">
            <label>Sharing (beds per room)</label>
            <select
              className="form-select"
              value={newTypeSharing}
              onChange={(e) => setNewTypeSharing(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                <option key={n} value={n}>
                  {n === 1 ? "Single (1 person)" : `${n}-sharing`}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Monthly Rent (Rs)</label>
            <input
              type="number"
              min="0"
              value={newTypeRate}
              onChange={(e) => setNewTypeRate(e.target.value)}
              placeholder="e.g. 15000"
            />
          </div>
          <div className="form-field">
            <label>Security Deposit (Rs, optional)</label>
            <input
              type="number"
              min="0"
              value={newTypeDeposit}
              onChange={(e) => setNewTypeDeposit(e.target.value)}
              placeholder="e.g. 10000"
            />
          </div>
          <div className="form-field full">
            <label>Facilities</label>
            <div className="chip-group">
              {FACILITIES.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`chip ${newTypeFacilities.includes(f) ? "active" : ""}`}
                  onClick={() => toggleNewTypeFacility(f)}
                >
                  {newTypeFacilities.includes(f) && <Check size={13} />}
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {roomError && <div className="form-error">{roomError}</div>}
      <div className="action-group">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {editingRoomId ? "Save Room" : "Add Room"}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={closeRoomForm}>
          Cancel
        </button>
      </div>
    </form>
  );

  const branchRooms = branch ? branch.floors.flatMap((f) => f.rooms) : [];
  const branchBeds = countBeds(branchRooms);
  const pageTitle = isAdmin ? "Branches & Rooms" : "Rooms & Beds";

  return (
    <DashboardLayout title={pageTitle}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">
            {activeTab === "branches"
              ? `${branches.length} branch${branches.length === 1 ? "" : "es"} · ${
                  isAdmin
                    ? "set up floors, rooms and beds, and track their status"
                    : "track room and bed status"
                }`
              : "AC / Non-AC, sharing, facilities and monthly rent"}
          </p>
        </div>
        {isAdmin && activeTab === "branches" && (
          <button
            className="btn btn-primary"
            onClick={() => (showBranchForm ? setShowBranchForm(false) : openBranchForm(null))}
          >
            {showBranchForm ? "Close" : "+ Add Branch"}
          </button>
        )}
      </div>

      {/* Tabs: everything to do with the hostel's physical setup, in one place */}
      <div className="toolbar">
        <div className="chip-group">
          <button
            className={`chip ${activeTab === "branches" ? "active" : ""}`}
            onClick={() => setActiveTab("branches")}
          >
            Branches & Rooms
          </button>
          <button
            className={`chip ${activeTab === "roomTypes" ? "active" : ""}`}
            onClick={() => setActiveTab("roomTypes")}
          >
            Room Types & Rent
          </button>
        </div>
      </div>

      {activeTab === "roomTypes" && <RoomTypesPanel />}

      {activeTab === "branches" && (
        <>

      {/* Add / Edit Branch Form */}
      {isAdmin && showBranchForm && (
        <form className="bento-card mb-6" onSubmit={handleSaveBranch}>
          <div className="card-header">
            <div>
              <div className="card-title">{editingBranchId ? "Edit branch" : "Add a branch"}</div>
              <p className="card-text form-intro">
                A branch is one building of your hostel. Add its floors and rooms after
                saving it.
              </p>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label>Branch Name</label>
              <input
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="e.g. Main Branch"
              />
            </div>
            <div className="form-field">
              <label>City (optional)</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Karachi" />
            </div>
            <div className="form-field">
              <label>Address (optional)</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Block 5, Gulshan-e-Iqbal"
              />
            </div>
            <div className="form-field">
              <label>Warden (optional)</label>
              <select
                className="form-select"
                value={wardenId}
                onChange={(e) => setWardenId(e.target.value)}
              >
                <option value="">No warden yet</option>
                {wardens.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {branchError && <div className="form-error">{branchError}</div>}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {editingBranchId ? "Save Branch" : "Add Branch"}
          </button>
        </form>
      )}

      {message && <div className="form-success">{message}</div>}
      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <div className="bento-card table-empty">Loading rooms...</div>
      ) : branches.length === 0 ? (
        <div className="bento-card table-empty">
          {isAdmin
            ? 'No branches yet. Click "Add Branch" to start.'
            : "No branches yet. The Admin sets these up."}
        </div>
      ) : (
        <>
          {/* Branch picker */}
          {branches.length > 1 && (
            <div className="toolbar">
              <div className="chip-group">
                {branches.map((b) => (
                  <button
                    key={b.id}
                    className={`chip ${b.id === branchId ? "active" : ""}`}
                    onClick={() => setBranchId(b.id)}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {branch && (
            <>
              {/* Branch card */}
              <div className="bento-card mb-6">
                <div className="card-header">
                  <div>
                    <div className="card-title">{branch.name}</div>
                    <p className="card-text">
                      {[branch.address, branch.city].filter(Boolean).join(", ") || "No address"} ·
                      Warden: {branch.warden_name || "not assigned"} · {branch.floors.length} floor
                      {branch.floors.length === 1 ? "" : "s"} · {branchRooms.length} room
                      {branchRooms.length === 1 ? "" : "s"} · {branchBeds.free} of {branchBeds.total} beds
                      available
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="action-group">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => (showRoomForm ? closeRoomForm() : openRoomForm(null, null))}
                      >
                        {showRoomForm && !editingRoomId ? "Close" : "+ Add Room"}
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => openBranchForm(branch)}>
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={handleDeleteBranch} disabled={busy}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Combined Add Room form: floor, room type and room number in one step */}
                {isAdmin && showRoomForm && !editingRoomId && roomForm}

                {/* Status legend */}
                <div className="status-legend">
                  {STATUSES.map((s) => (
                    <span key={s} className={`badge ${statusConfig[s].className}`}>
                      <span className="dot" />
                      {statusConfig[s].label}
                    </span>
                  ))}
                </div>
              </div>

              {branch.floors.length === 0 && (
                <div className="bento-card table-empty">
                  {isAdmin ? 'No rooms yet. Click "Add Room" to set up your first floor and room.' : "No floors yet."}
                </div>
              )}

              {/* Floors */}
              {branch.floors.map((floor) => {
                const beds = countBeds(floor.rooms);
                return (
                  <div key={floor.id} className="bento-card mb-6">
                    <div className="card-header">
                      <div>
                        <div className="card-title">{floorName(floor)}</div>
                        <p className="card-text">
                          {floor.rooms.length} room{floor.rooms.length === 1 ? "" : "s"} ·{" "}
                          {beds.free} of {beds.total} beds available
                        </p>
                      </div>
                      {isAdmin && (
                        <div className="action-group">
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteFloor(floor)}
                            disabled={busy}
                          >
                            Delete Floor
                          </button>
                        </div>
                      )}
                    </div>

                    {floor.rooms.length === 0 ? (
                      <p className="card-text">No rooms on this floor yet.</p>
                    ) : (
                      <div className="room-grid">
                        {floor.rooms.map((room) => {
                          const selectedBed = room.beds.find((b) => b.id === selectedBedId);
                          return (
                            <div key={room.id} className="room-card">
                              {editingRoomId === room.id ? (
                                roomForm
                              ) : (
                                <>
                                  <div className="room-card-top">
                                    <div>
                                      <div className="cell-title">Room {room.room_number}</div>
                                      <div className="cell-sub">
                                        {room.room_type_name || "No type"} ·{" "}
                                        {room.is_ac ? "AC" : "Non-AC"}
                                      </div>
                                    </div>
                                    <span className={`badge ${statusConfig[room.status].className}`}>
                                      {statusConfig[room.status].label}
                                    </span>
                                  </div>

                                  {/* Beds */}
                                  <div className="bed-row">
                                    {room.beds.map((bed) => (
                                      <button
                                        key={bed.id}
                                        className={`bed-chip ${bed.status} ${bed.id === selectedBedId ? "selected" : ""}`}
                                        onClick={() =>
                                          setSelectedBedId(bed.id === selectedBedId ? null : bed.id)
                                        }
                                        title={`Bed ${bed.bed_label}: ${statusConfig[bed.status].label}`}
                                      >
                                        <BedSingle size={14} /> {bed.bed_label}
                                      </button>
                                    ))}
                                    {isAdmin && (
                                      <button
                                        className="bed-chip add"
                                        onClick={() => run(() => addBed(room.id))}
                                        disabled={busy || room.beds.length >= room.sharing_capacity}
                                        title={
                                          room.beds.length >= room.sharing_capacity
                                            ? "Room is at its sharing limit"
                                            : "Add a bed"
                                        }
                                      >
                                        + Bed
                                      </button>
                                    )}
                                  </div>

                                  {/* Bed status panel */}
                                  {selectedBed && (
                                    <div className="bed-panel">
                                      <div className="cell-sub">Bed {selectedBed.bed_label} status:</div>
                                      <div className="chip-group">
                                        {STATUSES.map((s) => (
                                          <button
                                            key={s}
                                            className={`chip ${selectedBed.status === s ? "active" : ""}`}
                                            onClick={() => handleBedStatus(selectedBed, s)}
                                            disabled={busy || selectedBed.status === s}
                                          >
                                            {statusConfig[s].label}
                                          </button>
                                        ))}
                                      </div>
                                      {isAdmin && (
                                        <button
                                          className="link-btn danger"
                                          onClick={() => handleDeleteBed(selectedBed)}
                                          disabled={busy}
                                        >
                                          Remove bed {selectedBed.bed_label}
                                        </button>
                                      )}
                                    </div>
                                  )}

                                  {/* Room actions */}
                                  <div className="room-card-actions">
                                    <select
                                      className="select"
                                      value={room.status}
                                      onChange={(e) => handleRoomStatus(room, e.target.value)}
                                      disabled={busy}
                                    >
                                      {STATUSES.map((s) => (
                                        <option key={s} value={s}>
                                          Room: {statusConfig[s].label}
                                        </option>
                                      ))}
                                    </select>
                                    {isAdmin && (
                                      <div className="action-group">
                                        <button
                                          className="btn btn-secondary btn-sm"
                                          onClick={() => openRoomForm(null, room)}
                                        >
                                          Edit
                                        </button>
                                        <button
                                          className="btn btn-danger btn-sm"
                                          onClick={() => handleDeleteRoom(room)}
                                          disabled={busy}
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </>
      )}
        </>
      )}
    </DashboardLayout>
  );
}
