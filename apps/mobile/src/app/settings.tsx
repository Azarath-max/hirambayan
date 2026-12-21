import { useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { HoverPressable } from "../components/HoverPressable";

type Lang = "taglish" | "bisaya" | "tagalog" | "english";
const LANGS: { key: Lang; label: string; sample: string }[] = [
  { key: "taglish", label: "Taglish", sample: "Hiram ng gamit, tulong sa kapitbahay." },
  { key: "tagalog", label: "Tagalog", sample: "Hiram ng gamit, tulong sa kapwa." },
  { key: "bisaya", label: "Bisaya", sample: "Hiram og gamit, tabang sa silingan." },
  { key: "english", label: "English", sample: "Borrow tools, help your neighbor." },
];
const KEY = "hirambayan_lang";

function readLang(): Lang {
  try { const v = (globalThis as any).localStorage?.getItem(KEY); if (v && LANGS.some(l => l.key === v)) return v as Lang; } catch {}
  return "taglish";
}

export default function SettingsScreen() {
  const [lang, setLang] = useState<Lang>(() => readLang());
  function choose(next: Lang) {
    setLang(next);
    try { (globalThis as any).localStorage?.setItem(KEY, next); } catch {}
  }
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Language</Text>
          <Text style={styles.muted}>Choose how HiramBayan speaks to you.</Text>
          <View style={{ gap: 10, marginTop: 6 }}>
            {LANGS.map((l) => {
              const active = l.key === lang;
              return (
                <HoverPressable key={l.key} onPress={() => choose(l.key)} style={[styles.option, active && styles.optionActive]}>
                  <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{l.label}</Text>
                  <Text style={[styles.optionSample, active && styles.optionLabelActive]}>{l.sample}</Text>
                </HoverPressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 8, borderWidth: 1, borderColor: "#ECDDC2" },
  title: { fontSize: 20, fontWeight: "800", color: "#2D241C" },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  option: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: "#E6D6B8", backgroundColor: "#FFFCF7", gap: 4 },
  optionActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  optionLabel: { fontSize: 15, fontWeight: "800", color: "#2D241C" },
  optionSample: { fontSize: 12, color: "#6A5A45" },
  optionLabelActive: { color: "#FFFDF7" },
});
