import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, fonts } from "../constants/theme";

// =========================================================
// STAR RATING (read-only display)
// Shows up to 5 stars, filled according to the rounded rating.
// =========================================================
export default function StarRow({ rating = 0, reviewCount = 0, size = 13, showCount = true }) {
  const rounded = Math.round(rating);

  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Feather
          key={n}
          name="star"
          size={size}
          color={n <= rounded ? "#F59E0B" : "#CBD5E1"}
          style={n <= rounded ? styles.filled : undefined}
        />
      ))}
      {showCount && (
        <Text style={styles.text}>
          {reviewCount > 0 ? `${rating.toFixed(1)} (${reviewCount})` : "No reviews yet"}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 2 },
  filled: { opacity: 1 },
  text: { fontFamily: fonts.body, fontSize: 11, color: colors.textMuted, marginLeft: 4 },
});
