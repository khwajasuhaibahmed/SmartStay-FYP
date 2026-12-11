import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors, fonts } from "../constants/theme";
import { getMyNotices } from "../services/api";

// =========================================================
// NOTICES (Resident)
// Hostel-wide and branch-specific announcements.
// Module 4: Resident Portal.
// =========================================================
export default function Notices() {
  const router = useRouter();

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyNotices()
      .then((data) => setNotices(data.notices))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.brand}>Notices</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <FlatList
          data={notices}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <View style={styles.noticeCard}>
              <View style={styles.noticeHeader}>
                <Text style={styles.noticeTitle}>{item.title}</Text>
                <View style={styles.scopeBadge}>
                  <Text style={styles.scopeBadgeText}>{item.branch_name || "All branches"}</Text>
                </View>
              </View>
              <Text style={styles.noticeBody}>{item.body}</Text>
              <Text style={styles.noticeDate}>
                {new Date(item.created_at).toLocaleDateString("en-GB")}
              </Text>
            </View>
          )}
          ListEmptyComponent={
            !loading ? <Text style={styles.hint}>No notices yet.</Text> : null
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

  noticeCard: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  noticeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  noticeTitle: { fontFamily: fonts.displayBold, fontSize: 14, color: colors.textMain, flex: 1, marginRight: 8 },
  scopeBadge: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: `${colors.primary}22`,
  },
  scopeBadgeText: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.primary },
  noticeBody: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginTop: 8 },
  noticeDate: { fontFamily: fonts.body, fontSize: 11, color: colors.textLight, marginTop: 8 },

  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.textLight, textAlign: "center", marginTop: 20 },
});
