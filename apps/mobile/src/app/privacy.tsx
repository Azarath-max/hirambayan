import { Stack } from "expo-router";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

type Lang = "taglish" | "bisaya" | "tagalog" | "english";
const LANG_KEY = "hirambayan_lang";

function readSavedLang(): Lang {
  try {
    const v = (globalThis as any).localStorage?.getItem(LANG_KEY);
    if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "english") return v;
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
    header: "Patakaran sa Privacy",
    title: "Patakaran sa Privacy",
    updated: "Huling na-update: 2026-12-24",
    sections: [
      { h: "Ano ang kinokolekta namin", p: "Account alias, password hash, opsyonal na area/lungsod, opsyonal na bio/avatar, mga listing, booking requests, mga kasunduan, reviews, at mga report na isinusumite mo, kasama ang naka-hash na device/installation ID para sa kaligtasan at anti-abuse na pagsusuri." },
      { h: "Paano namin ito ginagamit", p: "Upang patakbuhin ang app: ipakita ang mga listing, ikonekta ang mga borrower/owner, itala ang mga kasunduan, kalkulahin ang trust score, at pangasiwaan ang mga report/safety issue." },
      { h: "Ano ang nakikita ng iba", p: "Ang iyong alias, area (kung ibinigay), mga detalye ng profile na idinagdag mo, trust score, at mga listing ay nakikita ng ibang user. Huwag mag-post ng sensitibong personal na impormasyon." },
      { h: "Mga larawan", p: "Ang mga larawang ia-upload mo ay iniimbak ng naka-configure na storage provider at ipinapakita sa pamamagitan ng URL. Iwasang mag-upload ng larawang may sensitibong personal na data." },
      { h: "Seguridad", p: "Ang mga password ay naka-hash. Panatilihing pribado ang iyong password at recovery code. Walang sistemang ganap na ligtas." },
      { h: "Pag-delete", p: "Maaari kang humiling ng pag-delete ng account sa Account screen. Ang ilang rekord ay maaaring panatilihin/i-anonymize kung kailangan para sa kaligtasan, paglutas ng hindi pagkakasunduan, o legal na obligasyon." },
      { h: "Kontak", p: "Para sa mga alalahanin sa privacy o kaligtasan, makipag-ugnayan sa administrator ng app sa pamamagitan ng opisyal na channel ng proyekto." },
    ],
  },
  bisaya: {
    header: "Polisiya sa Privacy",
    title: "Polisiya sa Privacy",
    updated: "Kataposang update: 2026-12-24",
    sections: [
      { h: "Unsa ang among kolektahon", p: "Account alias, password hash, opsyonal nga area/siyudad, opsyonal nga bio/avatar, mga listing, booking requests, mga kasabutan, reviews, ug mga report nga imong isumite, lakip ang naka-hash nga device/installation ID alang sa kaluwasan ug anti-abuse nga pagsusi." },
      { h: "Giunsa namo kini paggamit", p: "Aron mapadagan ang app: ipakita ang mga listing, ikonektar ang mga borrower/owner, irekord ang mga kasabutan, kuwentahon ang trust score, ug dumalahon ang mga report/safety isyu." },
      { h: "Unsa ang makita sa uban", p: "Ang imong alias, area (kung gihatag), mga detalye sa profile nga imong gidugang, trust score, ug mga listing makita sa ubang user. Ayaw pag-post og sensitibo nga personal nga impormasyon." },
      { h: "Mga hulagway", p: "Ang mga hulagway nga imong i-upload gisudlan sa naka-configure nga storage provider ug gipakita pinaagi sa URL. Likayi ang pag-upload og hulagway nga adunay sensitibo nga personal nga datos." },
      { h: "Seguridad", p: "Ang mga password naka-hash. Protektahan ang imong password ug recovery code. Walay sistema nga hingpit nga luwas." },
      { h: "Pag-delete", p: "Mahimo kang mangayo nga idelete ang account sa Account screen. Ang pipila ka rekord mahimong tipigan/i-anonymize kung gikinahanglan alang sa kaluwasan, pagsulbad sa panagsumpaki, o legal nga obligasyon." },
      { h: "Kontak", p: "Alang sa mga kabalaka sa privacy o kaluwasan, kontaka ang administrator sa app pinaagi sa opisyal nga channel sa proyekto." },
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
