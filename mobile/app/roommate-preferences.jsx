import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors, fonts } from "../constants/theme";
import { getMyRoommatePreferences, saveMyRoommatePreferences } from "../services/api";

const SLEEP_SCHEDULES = [
  { value: "early_bird", label: "Early Bird" },
  { value: "night_owl", label: "Night Owl" },
  { value: "flexible", label: "Flexible" },
];
const STUDY_HABITS = [
  { value: "silence", label: "Needs Silence" },
  { value: "music", label: "Music" },
  { value: "group_study", label: "Group Study" },
  { value: "flexible", label: "Flexible" },
];
const SOCIAL_HABITS = [
  { value: "introvert", label: "Introvert" },
  { value: "extrovert", label: "Extrovert" },
  { value: "balanced", label: "Balanced" },
];
const LEVELS = [1, 2, 3, 4, 5];

function ChipGroup({ options, value, onChange }) {
  return (
    <View style={styles.chipRow}>
      {options.map((opt) => {
        const optValue = typeof opt === "object" ? opt.value : opt;
        const optLabel = typeof opt === "object" ? opt.label : String(opt);
        const active = value === optValue;
        return (
          <TouchableOpacity
            key={optValue}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(optValue)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{optLabel}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// =========================================================
// ROOMMATE PREFERENCES (Resident)
// One editable questionnaire, used by Admin/Warden to judge
// roommate compatibility. Module 4: Resident Portal.
// =========================================================
export default function RoommatePreferences() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [sleepSchedule, setSleepSchedule] = useState(null);
  const [cleanlinessLevel, setCleanlinessLevel] = useState(null);
  const [noiseTolerance, setNoiseTolerance] = useState(null);
  const [studyHabits, setStudyHabits] = useState(null);
  const [socialHabits, setSocialHabits] = useState(null);
  const [smokes, setSmokes] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    getMyRoommatePreferences()
      .then((data) => {
        const p = data.preferences;
        if (!p) return;
        setSleepSchedule(p.sleep_schedule);
        setCleanlinessLevel(p.cleanliness_level);
        setNoiseTolerance(p.noise_tolerance);
        setStudyHabits(p.study_habits);
        setSocialHabits(p.social_habits);
        setSmokes(p.smokes);
        setNotes(p.notes || "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setMessage("");
    setSaving(true);
    try {
      await saveMyRoommatePreferences({
        sleepSchedule,
        cleanlinessLevel,
        noiseTolerance,
        studyHabits,
        socialHabits,
        smokes,
        notes: notes.trim(),
      });
      setMessage("Preferences saved.");
    } catch (err) {
      setMessage(err.message || "Could not save your preferences");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.brand}>Roommate Preferences</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.label}>Sleep Schedule</Text>
          <ChipGroup options={SLEEP_SCHEDULES} value={sleepSchedule} onChange={setSleepSchedule} />

          <Text style={styles.label}>Cleanliness Level (1–5)</Text>
          <ChipGroup options={LEVELS} value={cleanlinessLevel} onChange={setCleanlinessLevel} />

          <Text style={styles.label}>Noise Tolerance (1–5)</Text>
          <ChipGroup options={LEVELS} value={noiseTolerance} onChange={setNoiseTolerance} />

          <Text style={styles.label}>Study Habits</Text>
          <ChipGroup options={STUDY_HABITS} value={studyHabits} onChange={setStudyHabits} />

          <Text style={styles.label}>Social Habits</Text>
          <ChipGroup options={SOCIAL_HABITS} value={socialHabits} onChange={setSocialHabits} />

          <View style={styles.switchRow}>
            <Text style={styles.label}>Smokes</Text>
            <Switch value={smokes} onValueChange={setSmokes} />
          </View>

          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={styles.textarea}
            value={notes}
            onChangeText={setNotes}
            placeholder="Anything else a future roommate should know"
            placeholderTextColor={colors.textLight}
            multiline
          />

          {message ? <Text style={styles.message}>{message}</Text> : null}
          <TouchableOpacity
            style={[styles.button, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.buttonText}>{saving ? "Saving..." : "Save Preferences"}</Text>
          </TouchableOpacity>
        </View>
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
  },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.textMuted, marginBottom: 6, marginTop: 4 },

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

  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },

  textarea: {
    fontFamily: fonts.body,
    minHeight: 72,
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

  message: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.primaryHover, marginBottom: 12 },
  button: {
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { fontFamily: fonts.displayBold, color: "#fff", fontSize: 15 },
});
