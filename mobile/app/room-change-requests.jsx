import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors, fonts } from "../constants/theme";
import { getMyRoomChangeRequests, getRoomChangeRoomTypes, submitRoomChangeRequest } from "../services/api";

const STATUS_META = {
  pending: { label: "Pending", color: colors.amber },
  approved: { label: "Approved", color: colors.primaryHover },
  rejected: { label: "Rejected", color: colors.rose },
};

// =========================================================
// ROOM CHANGE REQUESTS (Resident)
// Ask to move to a different room type and track the decision.
// Module 4: Resident Portal.
// =========================================================
export default function RoomChangeRequests() {
  const router = useRouter();

  const [requests, setRequests] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [requestedRoomTypeId, setRequestedRoomTypeId] = useState(null);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    getMyRoomChangeRequests()
      .then((data) => setRequests(data.requests))
      .catch(() => {});

  useEffect(() => {
    Promise.all([load(), getRoomChangeRoomTypes().then((data) => setRoomTypes(data.roomTypes))])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async () => {
    setFormError("");
    if (!requestedRoomTypeId) return setFormError("Please choose a room type.");
    if (!reason.trim()) return setFormError("Please tell us why you want to change rooms.");

    setSaving(true);
    try {
      await submitRoomChangeRequest({ requestedRoomTypeId, reason: reason.trim() });
      setRequestedRoomTypeId(null);
      setReason("");
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(err.message || "Could not submit your request");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.brand}>Room Change Requests</Text>
        <TouchableOpacity onPress={() => setShowForm((v) => !v)}>
          <Feather name={showForm ? "x" : "plus"} size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {showForm && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Request a Room Change</Text>
            <Text style={styles.label}>Requested Room Type</Text>
            <View style={styles.chipRow}>
              {roomTypes.map((rt) => (
                <TouchableOpacity
                  key={rt.id}
                  style={[styles.chip, requestedRoomTypeId === rt.id && styles.chipActive]}
                  onPress={() => setRequestedRoomTypeId(rt.id)}
                >
                  <Text style={[styles.chipText, requestedRoomTypeId === rt.id && styles.chipTextActive]}>
                    {rt.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Reason</Text>
            <TextInput
              style={styles.textarea}
              value={reason}
              onChangeText={setReason}
              placeholder="Why do you want to move?"
              placeholderTextColor={colors.textLight}
              multiline
            />
            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <TouchableOpacity
              style={[styles.button, saving && { opacity: 0.6 }]}
              onPress={handleSubmit}
              disabled={saving}
            >
              <Text style={styles.buttonText}>{saving ? "Submitting..." : "Submit Request"}</Text>
            </TouchableOpacity>
          </View>
        )}

        <FlatList
          data={requests}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={false}
          renderItem={({ item }) => {
            const meta = STATUS_META[item.status];
            return (
              <View style={styles.requestCard}>
                <View style={styles.requestHeader}>
                  <Text style={styles.requestType}>{item.requested_room_type_name || "—"}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: `${meta.color}22` }]}>
                    <Text style={[styles.statusBadgeText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>
                <Text style={styles.requestReason}>{item.reason}</Text>
                <Text style={styles.requestDate}>
                  {new Date(item.created_at).toLocaleDateString("en-GB")}
                </Text>
              </View>
            );
          }}
          ListEmptyComponent={
            !loading ? <Text style={styles.hint}>No room change requests yet.</Text> : null
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgApp },
  scrollContent: { padding: 16, paddingBottom: 40 },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  brand: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.textMain },

  card: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.textMain, marginBottom: 12 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.textMuted, marginBottom: 6 },

  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.textMuted },
  chipTextActive: { color: "#fff" },

  textarea: {
    fontFamily: fonts.body,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textMain,
    backgroundColor: colors.bgInput,
    textAlignVertical: "top",
    marginBottom: 12,
  },

  button: {
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { fontFamily: fonts.displayBold, color: "#fff", fontSize: 15 },
  errorText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.rose, marginBottom: 12 },

  requestCard: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  requestHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  requestType: { fontFamily: fonts.displayBold, fontSize: 14, color: colors.textMain },
  statusBadge: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999 },
  statusBadgeText: { fontFamily: fonts.bodySemiBold, fontSize: 11 },
  requestReason: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginTop: 8 },
  requestDate: { fontFamily: fonts.body, fontSize: 11, color: colors.textLight, marginTop: 8 },

  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.textLight, textAlign: "center", marginTop: 20 },
});
