import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import Logo from "../components/Logo";
import StarRow from "../components/StarRow";
import { colors, fonts } from "../constants/theme";
import {
  clearSession,
  getHostelReviews,
  getJoinableHostels,
  getMyJoinRequest,
  redeemJoinCode,
  requestToJoinHostel,
  saveUser,
} from "../services/api";

// =========================================================
// CHOOSE HOSTEL
// Shown to a Resident with no hostel yet. Three states:
//  - no request: browse hostels (with reviews) and request to join one
//  - pending: waiting for the hostel to approve the request
//  - code_sent: enter the code emailed after approval
// =========================================================
export default function ChooseHostel() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState(null);

  // Browse state
  const [hostels, setHostels] = useState([]);
  const [hostelsError, setHostelsError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [reviewsByHostel, setReviewsByHostel] = useState({});
  const [requestingId, setRequestingId] = useState(null);
  const [requestError, setRequestError] = useState("");

  // Code entry state
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);

  const loadStatus = () => {
    setLoading(true);
    getMyJoinRequest()
      .then((data) => {
        setRequest(data.request);
        if (!data.request) loadHostels();
      })
      .catch(() => loadHostels())
      .finally(() => setLoading(false));
  };

  const loadHostels = () => {
    getJoinableHostels()
      .then((data) => setHostels(data.hostels))
      .catch((err) => setHostelsError(err.message || "Could not load the hostel list"));
  };

  useEffect(() => {
    loadStatus();
  }, []);

  // While waiting on admin approval, poll in the background so the code-entry
  // screen appears on its own once the status flips to code_sent — no manual
  // app reload needed.
  useEffect(() => {
    if (request?.status !== "pending") return;
    const interval = setInterval(() => {
      getMyJoinRequest()
        .then((data) => setRequest(data.request))
        .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [request?.status]);

  const toggleReviews = async (id) => {
    if (expandedId === id) return setExpandedId(null);
    setExpandedId(id);
    if (reviewsByHostel[id]) return;
    try {
      const data = await getHostelReviews(id);
      setReviewsByHostel((prev) => ({ ...prev, [id]: data.reviews }));
    } catch {
      setReviewsByHostel((prev) => ({ ...prev, [id]: [] }));
    }
  };

  const handleRequestToJoin = async (hostel) => {
    setRequestError("");
    setRequestingId(hostel.id);
    try {
      await requestToJoinHostel(hostel.id);
      loadStatus();
    } catch (err) {
      setRequestError(err.message || "Could not send your request");
    } finally {
      setRequestingId(null);
    }
  };

  const handleRedeemCode = async () => {
    setCodeError("");
    if (!/^\d{6}$/.test(code)) {
      return setCodeError("Please enter the 6-digit code");
    }
    setCodeLoading(true);
    try {
      const data = await redeemJoinCode(code);
      await saveUser(data.user);
      router.replace("/dashboard");
    } catch (err) {
      setCodeError(err.message || "Could not confirm your code");
    } finally {
      setCodeLoading(false);
    }
  };

  const handleLogout = async () => {
    await clearSession();
    router.replace("/auth/login");
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  // =========================================================
  // PENDING: waiting for the hostel to approve
  // =========================================================
  if (request?.status === "pending") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Feather name="clock" size={40} color={colors.amber} />
          <Text style={styles.stateTitle}>Request sent</Text>
          <Text style={styles.stateText}>
            Your request to join <Text style={styles.bold}>{request.hostel_name}</Text> is
            waiting for approval. You'll get an email with a code once it's approved.
          </Text>
          <TouchableOpacity style={styles.linkBtn} onPress={() => { setRequest(null); loadHostels(); }}>
            <Text style={styles.linkBtnText}>Choose a different hostel instead</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutLink} onPress={handleLogout}>
            <Text style={styles.logoutLinkText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // =========================================================
  // REJECTED
  // =========================================================
  if (request?.status === "rejected") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Feather name="x-circle" size={40} color={colors.rose} />
          <Text style={styles.stateTitle}>Request not approved</Text>
          <Text style={styles.stateText}>
            Your request to join <Text style={styles.bold}>{request.hostel_name}</Text> wasn't
            approved. You can try another hostel.
          </Text>
          <TouchableOpacity style={styles.button} onPress={() => { setRequest(null); loadHostels(); }}>
            <Text style={styles.buttonText}>Browse Hostels</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // =========================================================
  // CODE SENT: enter the code emailed after approval
  // =========================================================
  if (request?.status === "code_sent") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Feather name="mail" size={40} color={colors.primary} />
          <Text style={styles.stateTitle}>You're approved!</Text>
          <Text style={styles.stateText}>
            Check your email for a 6-digit code to finish joining{" "}
            <Text style={styles.bold}>{request.hostel_name}</Text>.
          </Text>
          <TextInput
            style={styles.codeInput}
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            placeholderTextColor={colors.textLight}
            keyboardType="number-pad"
            maxLength={6}
          />
          {codeError ? <Text style={styles.errorText}>{codeError}</Text> : null}
          <TouchableOpacity
            style={[styles.button, codeLoading && { opacity: 0.6 }]}
            onPress={handleRedeemCode}
            disabled={codeLoading}
          >
            <Text style={styles.buttonText}>{codeLoading ? "Checking..." : "Confirm Code"}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // =========================================================
  // BROWSE: no request yet — pick a hostel
  // =========================================================
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Logo />
          <Text style={styles.brand}>SmartStay</Text>
        </View>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutLinkText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Choose your hostel</Text>
        <Text style={styles.subtitle}>
          Browse hostels on SmartStay and request to join the one that suits you.
        </Text>

        {hostelsError ? <Text style={styles.errorText}>{hostelsError}</Text> : null}
        {requestError ? <Text style={styles.errorText}>{requestError}</Text> : null}

        <FlatList
          data={hostels}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <View style={styles.hostelCard}>
              <Text style={styles.hostelName}>{item.name}</Text>
              {(item.area || item.city) ? (
                <Text style={styles.hostelCity}>
                  {[item.area, item.city].filter(Boolean).join(", ")}
                </Text>
              ) : null}
              <View style={styles.ratingRow}>
                <StarRow rating={item.avg_rating} reviewCount={item.review_count} />
                {item.is_near_you && (
                  <View style={styles.nearBadge}>
                    <Feather name="map-pin" size={10} color={colors.primary} />
                    <Text style={styles.nearBadgeText}>Near You</Text>
                  </View>
                )}
              </View>

              <View style={styles.hostelActions}>
                <TouchableOpacity
                  style={styles.reviewsToggle}
                  onPress={() => toggleReviews(item.id)}
                >
                  <Text style={styles.reviewsToggleText}>
                    {expandedId === item.id ? "Hide reviews" : "See reviews"}
                  </Text>
                  <Feather
                    name={expandedId === item.id ? "chevron-up" : "chevron-down"}
                    size={14}
                    color={colors.primaryHover}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.joinBtn, requestingId === item.id && { opacity: 0.6 }]}
                  onPress={() => handleRequestToJoin(item)}
                  disabled={requestingId === item.id}
                >
                  <Text style={styles.joinBtnText}>
                    {requestingId === item.id ? "Sending..." : "Request to Join"}
                  </Text>
                </TouchableOpacity>
              </View>

              {expandedId === item.id && (
                <View style={styles.reviewsBox}>
                  {reviewsByHostel[item.id] === undefined ? (
                    <Text style={styles.hint}>Loading reviews...</Text>
                  ) : reviewsByHostel[item.id].length === 0 ? (
                    <Text style={styles.hint}>No reviews yet.</Text>
                  ) : (
                    reviewsByHostel[item.id].map((r, i) => (
                      <View key={i} style={styles.reviewItem}>
                        <StarRow rating={r.rating} size={11} showCount={false} />
                        {r.comment ? <Text style={styles.reviewComment}>{r.comment}</Text> : null}
                        <Text style={styles.reviewer}>— {r.reviewer_first_name || "Resident"}</Text>
                      </View>
                    ))
                  )}
                </View>
              )}
            </View>
          )}
          ListEmptyComponent={
            !hostelsError ? <Text style={styles.hint}>Loading hostels...</Text> : null
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgApp },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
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
  brandRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  brand: { fontFamily: fonts.display, fontSize: 18, color: colors.textMain },
  logoutLink: { marginTop: 24 },
  logoutLinkText: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.rose },

  title: { fontFamily: fonts.display, fontSize: 22, color: colors.textMain, marginBottom: 6 },
  subtitle: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginBottom: 16 },

  stateTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 20,
    color: colors.textMain,
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  stateText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 21,
  },
  bold: { fontFamily: fonts.bodySemiBold, color: colors.textMain },
  linkBtn: { marginTop: 20 },
  linkBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.primaryHover },

  hostelCard: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  hostelName: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.textMain },
  hostelCity: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  ratingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nearBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primaryLight || "rgba(79,70,229,0.1)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  nearBadgeText: { fontFamily: fonts.bodySemiBold, fontSize: 10, color: colors.primary },
  hostelActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  reviewsToggle: { flexDirection: "row", alignItems: "center", gap: 4 },
  reviewsToggleText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.primaryHover },
  joinBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  joinBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: "#fff" },
  reviewsBox: { marginTop: 12, gap: 10 },
  reviewItem: { borderLeftWidth: 2, borderLeftColor: colors.borderLight, paddingLeft: 10 },
  reviewComment: { fontFamily: fonts.body, fontSize: 12, color: colors.textMain, marginTop: 4 },
  reviewer: {
    fontFamily: fonts.body,
    fontSize: 11,
    fontStyle: "italic",
    color: colors.textMuted,
    marginTop: 2,
  },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.textLight },
  errorText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.rose,
    marginBottom: 12,
    textAlign: "center",
  },

  codeInput: {
    fontFamily: fonts.displayBold,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: "center",
    height: 56,
    width: 200,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 8,
    marginTop: 20,
    marginBottom: 16,
    color: colors.textMain,
    backgroundColor: colors.bgInput,
  },
  button: {
    height: 48,
    minWidth: 200,
    borderRadius: 8,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { fontFamily: fonts.displayBold, color: "#fff", fontSize: 15 },
});
