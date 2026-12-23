import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

export default function TermsScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>HiramBayan</Text>
          <Text style={styles.title}>Terms of Use</Text>
          <Text style={styles.sub}>Last updated: 2026-12-24</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.h}>1. Community platform</Text>
          <Text style={styles.p}>HiramBayan is a community tool-sharing platform that helps neighbors list, borrow, lend, and give away items. HiramBayan is not a party to transactions between users.</Text>
          <Text style={styles.h}>2. Your responsibility</Text>
          <Text style={styles.p}>You are responsible for the accuracy of your listings, your communications, and your meetups/returns. Meet in safe public places when possible. Inspect items before borrowing/lending.</Text>
          <Text style={styles.h}>3. Borrowing agreement</Text>
          <Text style={styles.p}>When you borrow an item, you agree to use it for the stated purpose, care for it, and return it on or before the due date. Late return, damage, misuse, or failure to return may reduce your trust score and may be reported.</Text>
          <Text style={styles.h}>4. Legal and disputes</Text>
          <Text style={styles.p}>If an item is not returned, is damaged, or is overdue, users may pursue legal remedies under applicable laws. HiramBayan may provide records (such as agreement snapshots) to support dispute resolution where required by law.</Text>
          <Text style={styles.h}>5. Prohibited use</Text>
          <Text style={styles.p}>Do not post illegal, dangerous, stolen, or misleading items. Do not harass, scam, or impersonate others. Do not upload unlawful or infringing content.</Text>
          <Text style={styles.h}>6. Accounts</Text>
          <Text style={styles.p}>You must provide accurate account information and keep your password/recovery code safe. You may request account deletion from the Account screen.</Text>
          <Text style={styles.h}>7. Changes</Text>
          <Text style={styles.p}>We may update these terms as the product evolves. Continued use after updates means you accept the updated terms.</Text>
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
