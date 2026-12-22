import { StyleSheet, View, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF9F4",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#174D35",
    textTransform: "capitalize",
  },
  subtitle: {
    fontSize: 14,
    color: "#707A71",
    marginTop: 8,
  },
});

export default function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{slug}</Text>
      <Text style={styles.subtitle}>Category browse — placeholder</Text>
    </View>
  );
}