import { useState } from "react";
import { Alert, Image, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Link, useRouter } from "expo-router";
import { useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";

type Lang = "taglish" | "bisaya" | "tagalog" | "ilocano" | "english";
const LANG_KEY = "hirambayan_lang";
function readLang(): Lang {
  try { const v = (globalThis as any).localStorage?.getItem(LANG_KEY); if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "ilocano" || v === "english") return v; } catch {}
  return "taglish";
}
const CATEGORY_LABELS: Record<Lang, Record<string, string>> = {
  taglish: { plumbing: "Plumbing", electrical: "Electrical", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Iba pa" },
  tagalog: { plumbing: "Tubero", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Iba pa" },
  bisaya: { plumbing: "Tubero", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Uban pa" },
  ilocano: { plumbing: "Plumbing", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Sabali" },
  english: { plumbing: "Plumbing", electrical: "Electrical", cleaning: "Cleaning", gardening: "Gardening", carpentry: "Carpentry", painting: "Painting", automotive: "Automotive", cooking: "Cooking", events: "Events", electronics: "Electronics", other: "Other" },
};
const CATEGORY_HINTS: Record<string, string> = { plumbing: "plunger, pipe wrench", electrical: "drill, tester", cleaning: "vacuum, pressure washer", gardening: "shovel, grass cutter", carpentry: "hammer, saw", painting: "roller, ladder", automotive: "jack, socket set", cooking: "griller, big pot", events: "tent, sound system", electronics: "projector, soldering iron", other: "misc" };
const CATEGORY_KEYS = ["plumbing","electrical","cleaning","gardening","carpentry","painting","automotive","cooking","events","electronics","other"] as const;
const CATEGORY_ICONS: Record<string, string> = { plumbing: "🔧", electrical: "⚡", cleaning: "🧹", gardening: "🌿", carpentry: "🪚", painting: "🎨", automotive: "🚗", cooking: "🍲", events: "🎉", electronics: "💻", other: "📦" };

type ListingType = "LEND" | "NEED" | "GIVE";

export default function ListItemScreen() {
  const { auth, authFetch } = useAuth();
  const router = useRouter();
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const [lang] = useState<Lang>(() => readLang());
  const [listingType, setListingType] = useState<ListingType>("LEND");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("plumbing");
  const [condition, setCondition] = useState("Good");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function pickPhoto(fromCamera: boolean) {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6, base64: true, allowsEditing: true, aspect: [4, 3] };
    try {
      if (fromCamera) {
        // On web, browser handles the camera permission prompt; skip the pre-check which can be unreliable.
        if (Platform.OS !== "web") {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) { Alert.alert("Permission needed", "Please allow camera access to continue."); return; }
        }
        const picked = await ImagePicker.launchCameraAsync(opts);
        if (picked.canceled || !picked.assets[0]) return;
        const asset = picked.assets[0];
        setPhotoUri(asset.uri);
        setPhotoDataUrl(asset.base64 ? `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}` : null);
        return;
      }

      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted && Platform.OS !== "web") { Alert.alert("Permission needed", "Please allow photo access to continue."); return; }
      const picked = await ImagePicker.launchImageLibraryAsync(opts);
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      setPhotoUri(asset.uri);
      setPhotoDataUrl(asset.base64 ? `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}` : null);
    } catch {
      Alert.alert("Photo", "Could not open camera. Please use \"Choose photo\" instead.");
    }
  }

  async function uploadPhoto(): Promise<string | undefined> {
    if (!photoDataUrl) return undefined;
    const res = await authFetch("/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl: photoDataUrl }) });
    const data = (await res.json()) as { url?: string; error?: { message?: string } };
    if (!res.ok || !data.url) throw new Error(data.error?.message ?? "Photo upload failed");
    return data.url; // store relative path; resolve at render time
  }

  async function submit() {
    setResult(null);
    if (!auth) return setResult("Please log in / create an account first.");
    if (!photoDataUrl) return setResult("Photo is required. Please take or choose a photo.");
    if (title.trim().length < 2) return setResult("Title is required.");
    if (description.trim().length < 5) return setResult("Description is required.");
    setBusy(true);
    try {
      const imageUrl = await uploadPhoto();
      const res = await authFetch("/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), description: description.trim(), category, condition: condition.trim() || "Good", listingType, ...(imageUrl ? { imageUrl } : {}) }),
      });
      const data = (await res.json()) as { tool?: { id: string; title: string; category: string; listingType: string }; error?: { message?: string; code?: string } };
      if (!res.ok || !data.tool) { setResult(`Error: ${data.error?.message ?? data.error?.code ?? "Request failed"}`); return; }
      setTitle(""); setDescription(""); setPhotoUri(null); setPhotoDataUrl(null);
      router.replace({
        pathname: "/post-success",
        params: {
          id: data.tool.id,
          title: data.tool.title,
          listingType: data.tool.listingType,
          category: data.tool.category,
        },
      });
    } catch (e) {
      setResult(e instanceof Error ? e.message : "Network error.");
    } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>List / Hanap</Text>
          <Text style={styles.title}>Post an item</Text>
          <Text style={styles.subtitle}>Lend, need, or give away something for free. Add a photo, pick a category, post.</Text>
        </View>

        {!auth ? (
          <View style={styles.card}>
            <Text style={styles.label}>Account needed</Text>
            <Text style={styles.hint}>Log in or create an account (full name required) to post.</Text>
            <Link href="/account" asChild><HoverPressable style={styles.button}><Text style={styles.buttonText}>Go to Account</Text></HoverPressable></Link>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.hint}>Posting as: {auth.user.name}</Text>
            <Text style={styles.label}>Post type</Text>
            <View style={styles.row}>
              {([
                { v: "LEND", label: lang === "english" ? "Lend" : lang === "bisaya" ? "Pahulam" : lang === "ilocano" ? "Pabulod" : "Pahiram" },
                { v: "NEED", label: lang === "english" ? "Need" : "Kailangan" },
                { v: "GIVE", label: lang === "english" ? "Give away" : "Libre" },
              ] as const).map((opt) => (
                <HoverPressable key={opt.v} onPress={() => setListingType(opt.v)} style={[styles.chip, listingType === opt.v && styles.chipActive]}>
                  <Text style={[styles.chipText, listingType === opt.v && styles.chipTextActive]}>{opt.label}</Text>
                </HoverPressable>
              ))}
            </View>

            <Text style={styles.label}>Photo (required)</Text>
            <View style={styles.row}>
              <HoverPressable style={styles.smallBtn} onPress={() => void pickPhoto(true)}><Text style={styles.smallBtnText}>Take photo</Text></HoverPressable>
              <HoverPressable style={styles.smallBtn} onPress={() => void pickPhoto(false)}><Text style={styles.smallBtnText}>Choose photo</Text></HoverPressable>
            </View>
            {photoUri ? <Image source={{ uri: photoUri }} style={styles.photo} /> : <Text style={styles.hint}>No photo yet. A clear photo builds trust.</Text>}

            <Text style={styles.label}>Usage category</Text>
            <View style={styles.row}>
              {CATEGORY_KEYS.map((key) => {
                const label = CATEGORY_LABELS[lang][key] ?? key;
                const icon = CATEGORY_ICONS[key] ?? "📦";
                return (
                <HoverPressable key={key} onPress={() => setCategory(key)} style={[styles.chip, category === key && styles.chipActive]}>
                  <Text style={[styles.chipText, category === key && styles.chipTextActive]}>{icon} {label}</Text>
                </HoverPressable>
              ); })}
            </View>
            <Text style={styles.hint}>Selected: {CATEGORY_LABELS[lang][category] ?? category} — {CATEGORY_HINTS[category] ?? ""}</Text>

            <Text style={styles.label}>Item name</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. Pipe wrench" />
            <Text style={styles.label}>Description / ano ang gamit</Text>
            <TextInput style={[styles.input, styles.multiline]} value={description} onChangeText={setDescription} placeholder="Describe the item" multiline />
            <Text style={styles.label}>Condition</Text>
            <TextInput style={styles.input} value={condition} onChangeText={setCondition} placeholder="Good" />

            <HoverPressable style={[styles.button, busy && styles.buttonDisabled]} onPress={() => void submit()} disabled={busy}>
              <Text style={styles.buttonText}>{busy ? "Saving..." : "Post item"}</Text>
            </HoverPressable>
            {result ? <Text style={styles.result}>{result}</Text> : null}
          </View>
        )}
      </ScrollView>
      <ScrollTopButton visible={showTop} onPress={scrollToTop} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 8, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase" },
  title: { color: "#FFFDF7", fontSize: 30, fontWeight: "900" },
  subtitle: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  label: { fontSize: 13, fontWeight: "700", color: "#5B3A1A", marginTop: 4 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8" },
  chipActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  chipText: { color: "#5B3A1A", fontWeight: "700", fontSize: 12 },
  chipTextActive: { color: "#FFFDF7" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C" },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  photo: { width: "100%", height: 220, borderRadius: 12, backgroundColor: "#F3E8D2" },
  hint: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  smallBtn: { backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  smallBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  button: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 6 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#3D2A10", fontWeight: "800", fontSize: 15 },
  result: { fontSize: 13, lineHeight: 19, color: "#2D241C" },
});
