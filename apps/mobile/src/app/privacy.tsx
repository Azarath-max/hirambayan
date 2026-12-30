import { Stack } from "expo-router";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

type Lang = "taglish" | "bisaya" | "tagalog" | "ilocano" | "english";
const LANG_KEY = "hirambayan_lang";

function readSavedLang(): Lang {
  try {
    const v = (globalThis as any).localStorage?.getItem(LANG_KEY);
    if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "ilocano" || v === "english") return v;
  } catch {}
  return "taglish";
}

type Section = { h: string; p: string };
type Copy = { header: string; title: string; updated: string; sections: Section[] };

const COPY: Record<Lang, Copy> = {
  english: {
    header: "Privacy Policy",
    title: "Privacy Policy",
    updated: "Last updated: 2026-12-24",
    sections: [
      { h: "What we collect", p: "Account alias, password hash, optional area/city, optional bio/avatar, listings, booking requests, agreements, reviews, and reports you submit, plus a hashed device/installation identifier used for safety and anti-abuse checks." },
      { h: "How we use it", p: "To operate the app: show listings, connect borrowers/owners, record agreements, calculate trust score, and handle reports/safety issues." },
      { h: "What is visible to others", p: "Your alias, area (if provided), profile details you add, trust score, and listings are visible to other users. Do not post sensitive personal information." },
      { h: "Images", p: "Images you upload are stored by the configured storage provider and served by URL. Avoid uploading images containing sensitive personal data." },
      { h: "Security", p: "Passwords are hashed. Keep your password and recovery code private. No system is perfectly secure." },
      { h: "Deletion", p: "You can request account deletion from the Account screen. Some records may be retained/anonymized where needed for safety, dispute handling, or legal obligations." },
      { h: "Contact", p: "For privacy or safety concerns, contact the app administrator through the project’s official channel." },
    ],
  },
  taglish: {
    header: "Privacy Policy",
    title: "Privacy Policy",
    updated: "Last updated: 2026-12-24",
    sections: [
      { h: "What we collect", p: "Account alias, password hash, optional na area/city, optional na bio/avatar, listings, booking requests, agreements, reviews, at mga reports na isinusubmit mo, kasama ang hashed device/installation ID para sa safety at anti-abuse checks." },
      { h: "How we use it", p: "Para mapatakbo ang app: ipakita ang listings, i-connect ang borrowers/owners, i-record ang agreements, i-calculate ang trust score, at i-handle ang reports/safety issues." },
      { h: "What is visible to others", p: "Visible sa ibang users ang alias mo, area (kung binigay), profile details na in-add mo, trust score, at listings. Huwag mag-post ng sensitive personal info." },
      { h: "Images", p: "Ang mga images na ina-upload mo ay naka-store sa configured storage provider at served by URL. Iwasan ang pag-upload ng images na may sensitive personal data." },
      { h: "Security", p: "Hashed ang passwords. Keep private ang password at recovery code mo. Walang system na perfect ang security." },
      { h: "Deletion", p: "Puwede kang mag-request ng account deletion sa Account screen. May ilang records na puwedeng i-retain/i-anonymize kung kailangan para sa safety, dispute handling, o legal obligations." },
      { h: "Contact", p: "Para sa privacy o safety concerns, makipag-ugnayan sa app administrator through sa official channel ng project." },
    ],
  },
  tagalog: {
    header: "Privacy Policy",
    title: "Privacy Policy",
    updated: "Huling update: 2026-12-24",
    sections: [
      { h: "Ano ang kinokolekta namin", p: "Account alias, password hash, opsyonal na area/lungsod, opsyonal na bio/avatar, mga listing, booking requests, mga kasunduan, reviews, at mga report na isinusubmit mo, pati naka-hash na device/installation ID para sa safety at anti-abuse checks." },
      { h: "Paano namin ito ginagamit", p: "Para mapatakbo ang app: ipakita ang listings, i-connect ang borrowers/owners, i-record ang agreements, i-compute ang trust score, at i-handle ang reports/safety issues." },
      { h: "Ano ang nakikita ng iba", p: "Makikita ng ibang users ang alias mo, area (kung meron), profile details na inilagay mo, trust score, at listings. Huwag mag-post ng sensitive personal info." },
      { h: "Mga image", p: "Ang mga image na ina-upload mo ay naka-store sa storage provider at pinapakita sa URL. Iwasan mag-upload ng image na may sensitive personal data." },
      { h: "Security", p: "Naka-hash ang mga password. Itago nang private ang password at recovery code mo. Walang system na 100% safe." },
      { h: "Pag-delete", p: "Puwede kang mag-request ng account deletion sa Account screen. May mga record na puwedeng itago/i-anonymize kung kailangan para sa safety, dispute handling, o legal obligations." },
      { h: "Kontak", p: "Para sa privacy o safety concerns, kontakin ang app administrator sa official channel ng project." },
    ],
  },
  bisaya: {
    header: "Privacy Policy",
    title: "Privacy Policy",
    updated: "Last update: 2026-12-24",
    sections: [
      { h: "Unsa ang among kolektahon", p: "Account alias, password hash, opsyonal nga area/siyudad, opsyonal nga bio/avatar, mga listing, booking requests, mga kasabutan, reviews, ug mga report nga imong isumite, apil ang naka-hash nga device/installation ID para sa safety ug anti-abuse checks." },
      { h: "Giunsa namo kini paggamit", p: "Para mapadagan ang app: ipakita ang mga listing, i-connect ang borrowers/owners, i-record ang mga kasabutan, i-compute ang trust score, ug i-handle ang reports/safety issues." },
      { h: "Unsa ang makita sa uban", p: "Makita sa ubang users ang imong alias, area (kung naa), profile details nga gihatag nimo, trust score, ug mga listing. Ayaw pag-post og sensitive personal info." },
      { h: "Mga image", p: "Ang mga image nga imong gi-upload kay naka-store sa storage provider ug gipakita pinaagi sa URL. Likayi ang pag-upload og image nga naay sensitive personal data." },
      { h: "Security", p: "Naka-hash ang mga password. Itago nga private ang imong password ug recovery code. Walay system nga 100% safe." },
      { h: "Pag-delete", p: "Puwede ka mangayo og account deletion sa Account screen. Ang uban nga records puwedeng itago/i-anonymize kung kailangan para sa safety, dispute handling, o legal obligations." },
      { h: "Kontak", p: "Para sa privacy o safety concerns, kontaka ang app administrator sa official channel sa project." },
    ],
  },
  ilocano: {
    header: "Privacy Policy",
    title: "Privacy Policy",
    updated: "Last updated: 2026-12-24",
    sections: [
      { h: "Ano ti kolektahon mi", p: "Account alias, password hash, opsyonal a area/siudad, opsyonal a bio/avatar, dagiti listing, booking requests, dagiti kasunduan, reviews, ken dagiti report nga ipatulod mo, agraman ti naka-hash a device/installation ID para iti safety ken anti-abuse checks." },
      { h: "Kasano mi nga usaren", p: "Para mapatakbo ti app: ipakita dagiti listing, i-connect dagiti borrowers/owners, i-record dagiti kasunduan, i-compute ti trust score, ken i-handle dagiti reports/safety issues." },
      { h: "Ano ti makita dagiti sabali", p: "Makita dagiti sabali a user ti alias mo, area (no adda), profile details nga inikabil mo, trust score, ken dagiti listing. Bawal ti ag-post ti sensitibo a personal info." },
      { h: "Dagiti image", p: "Dagiti image nga i-upload mo ket naka-store iti storage provider ken ipakita babaen ti URL. Likayan ti ag-upload ti image nga adda sensitibo a personal data." },
      { h: "Security", p: "Naka-hash dagiti password. Salaknibam a private ti password ken recovery code mo. Awan system a 100% safe." },
      { h: "Pag-delete", p: "Mabalin ka nga ag-request ti account deletion iti Account screen. Dagiti dadduma a record ket mabalin a taginayonen/i-anonymize no kailangan para iti safety, dispute handling, wenno legal obligations." },
      { h: "Kontak", p: "Para kadagiti privacy wenno safety concerns, kontaken ti app administrator iti official channel ti project." },
    ],
  },
};

export default function PrivacyScreen() {
  const t = COPY[readSavedLang()];
  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ title: t.header }} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>HiramBayan</Text>
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.sub}>{t.updated}</Text>
        </View>
        <View style={styles.card}>
          {t.sections.map((s) => (
            <View key={s.h} style={{ gap: 4 }}>
              <Text style={styles.h}>{s.h}</Text>
              <Text style={styles.p}>{s.p}</Text>
            </View>
          ))}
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
