import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

export default function PrivacyScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>HiramBayan</Text>
          <Text style={styles.title}>Privacy Policy</Text>
          <Text style={styles.sub}>Last updated: 2026-12-24</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.h}>What we collect</Text>
          <Text style={styles.p}>Account alias, password hash, optional area/city, optional bio/avatar, listings, booking requests, agreements, reviews, and reports you submit.</Text>
          <Text style={styles.h}>How we use it</Text>
          <Text style={styles.p}>To operate the app: show listings, connect borrowers/owners, record agreements, calculate trust score, and handle reports/safety issues.</Text>
          <Text style={styles.h}>What is visible to others</Text>
          <Text style={styles.p}>Your alias, area (if provided), profile details you add, trust score, and listings are visible to other users. Do not post sensitive personal information.</Text>
          <Text style={styles.h}>Images</Text>
          <Text style={styles.p}>Images you upload are stored by the configured storage provider and served by URL. Avoid uploading images containing sensitive personal data.</Text>
          <Text style={styles.h}>Security</Text>
          <Text style={styles.p}>Passwords are hashed. Keep your password and recovery code private. No system is perfectly secure.</Text>
          <Text style={styles.h}>Deletion</Text>
          <Text style={styles.p}>You can request account deletion from the Account screen. Some records may be retained/anonymized where needed for safety, dispute handling, or legal obligations.</Text>
          <Text style={styles.h}>Contact</Text>
          <Text style={styles.p}>For privacy or safety concerns, contact the app administrator through the project’s official channel.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 8, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F3D27A", fontWeight: "800", fontSize: 12, textTransform: "uppercase" },
  title: { color: "#FFF9EF", fontSize: 30, fontWeight: "900" },
  sub: { color: "#E6EFE8", fontSize: 13 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  h: { fontSize: 14, fontWeight: "800", color: "#2D241C", marginTop: 4 },
  p: { fontSize: 13, lineHeight: 20, color: "#5A4A3A" },
});
