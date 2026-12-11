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
import { getMyComplaints, submitComplaint } from "../services/api";

const PRIORITIES = ["low", "medium", "high"];

const STATUS_META = {
  open: { label: "Open", color: colors.amber },
  in_progress: { label: "In Progress", color: colors.primary },
  resolved: { label: "Resolved", color: colors.primaryHover },
};

// =========================================================
// MY COMPLAINTS (Resident)
// Submit a complaint about the hostel and track its status.
// Module 4: Resident Portal.
// =========================================================
export default function Complaints() {
  const router = useRouter();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    getMyComplaints()
      .then((data) => setComplaints(data.complaints))
      .catch(() => {});

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleSubmit = async () => {
    setFormError("");
    if (!description.trim()) return setFormError("Please describe the issue.");

    setSaving(true);
    try {
      await submitComplaint({ category: category.trim(), priority, description: description.trim() });
      setCategory("");
      setPriority("medium");
      setDescription("");
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(err.message || "Could not submit your complaint");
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
        <Text style={styles.brand}>My Complaints</Text>
        <TouchableOpacity onPress={() => setShowForm((v) => !v)}>
          <Feather name={showForm ? "x" : "plus"} size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {showForm && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>New Complaint</Text>
            <Text style={styles.label}>Category (optional)</Text>
            <TextInput
              style={styles.input}
              value={category}
              onChangeText={setCategory}
              placeholder="e.g. Electricity, Water, Cleanliness"
              placeholderTextColor={colors.textLight}
            />
            <Text style={styles.label}>Priority</Text>
            <View style={styles.priorityRow}>
              {PRIORITIES.map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.priorityChip, priority === p && styles.priorityChipActive]}
                  onPress={() => setPriority(p)}
                >
                  <Text style={[styles.priorityChipText, priority === p && styles.priorityChipTextActive]}>
                    {p[0].toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={styles.textarea}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe the issue"
              placeholderTextColor={colors.textLight}
              multiline
            />
            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <TouchableOpacity
              style={[styles.button, saving && { opacity: 0.6 }]}
              onPress={handleSubmit}
              disabled={saving}
            >
              <Text style={styles.buttonText}>{saving ? "Submitting..." : "Submit Complaint"}</Text>
            </TouchableOpacity>
          </View>
        )}

        <FlatList
          data={complaints}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={false}
          renderItem={({ item }) => {
            const meta = STATUS_META[item.status];
            return (
              <View style={styles.complaintCard}>
                <View style={styles.complaintHeader}>
                  <Text style={styles.complaintCategory}>{item.category || "General"}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: `${meta.color}22` }]}>
                    <Text style={[styles.statusBadgeText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>
                <Text style={styles.complaintDescription}>{item.description}</Text>
                <Text style={styles.complaintDate}>
                  {new Date(item.created_at).toLocaleDateString("en-GB")}
                </Text>
              </View>
            );
          }}
          ListEmptyComponent={
            !loading ? <Text style={styles.hint}>No complaints yet.</Text> : null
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
  input: {
    fontFamily: fonts.body,
    height: 44,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.textMain,
    backgroundColor: colors.bgInput,
    marginBottom: 12,
  },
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
  priorityRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  priorityChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  priorityChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  priorityChipText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.textMuted },
  priorityChipTextActive: { color: "#fff" },

  button: {
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { fontFamily: fonts.displayBold, color: "#fff", fontSize: 15 },
  errorText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.rose, marginBottom: 12 },

  complaintCard: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  complaintHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  complaintCategory: { fontFamily: fonts.displayBold, fontSize: 14, color: colors.textMain },
  statusBadge: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999 },
  statusBadgeText: { fontFamily: fonts.bodySemiBold, fontSize: 11 },
  complaintDescription: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginTop: 8 },
  complaintDate: { fontFamily: fonts.body, fontSize: 11, color: colors.textLight, marginTop: 8 },

  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.textLight, textAlign: "center", marginTop: 20 },
});
