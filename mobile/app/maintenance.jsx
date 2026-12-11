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
import { getMyMaintenanceRequests, submitMaintenanceRequest } from "../services/api";

const STATUS_META = {
  open: { label: "Open", color: colors.amber },
  in_progress: { label: "In Progress", color: colors.primary },
  resolved: { label: "Completed", color: colors.primaryHover },
};

// =========================================================
// MAINTENANCE REQUESTS (Resident)
// Report a fault in your room and track its status.
// Module 4: Resident Portal.
// =========================================================
export default function Maintenance() {
  const router = useRouter();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [issueDescription, setIssueDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    getMyMaintenanceRequests()
      .then((data) => setRequests(data.requests))
      .catch(() => {});

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleSubmit = async () => {
    setFormError("");
    if (!issueDescription.trim()) return setFormError("Please describe the issue.");

    setSaving(true);
    try {
      await submitMaintenanceRequest(issueDescription.trim());
      setIssueDescription("");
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
        <Text style={styles.brand}>Maintenance Requests</Text>
        <TouchableOpacity onPress={() => setShowForm((v) => !v)}>
          <Feather name={showForm ? "x" : "plus"} size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {showForm && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Report a Fault</Text>
            <Text style={styles.label}>What's wrong?</Text>
            <TextInput
              style={styles.textarea}
              value={issueDescription}
              onChangeText={setIssueDescription}
              placeholder="e.g. The ceiling fan in my room isn't working"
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
                  <Text style={styles.requestRoom}>Room {item.room_number}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: `${meta.color}22` }]}>
                    <Text style={[styles.statusBadgeText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>
                <Text style={styles.requestDescription}>{item.issue_description}</Text>
                <Text style={styles.requestDate}>
                  {new Date(item.created_at).toLocaleDateString("en-GB")}
                </Text>
              </View>
            );
          }}
          ListEmptyComponent={
            !loading ? <Text style={styles.hint}>No maintenance requests yet.</Text> : null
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
  requestRoom: { fontFamily: fonts.displayBold, fontSize: 14, color: colors.textMain },
  statusBadge: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999 },
  statusBadgeText: { fontFamily: fonts.bodySemiBold, fontSize: 11 },
  requestDescription: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginTop: 8 },
  requestDate: { fontFamily: fonts.body, fontSize: 11, color: colors.textLight, marginTop: 8 },

  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.textLight, textAlign: "center", marginTop: 20 },
});
