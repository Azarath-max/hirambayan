import { useState } from "react";
import { Alert, Image, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { REPORT_REASONS, type ReportReason } from "../lib/reports";

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default function ReportScreen() {
  const { auth, authFetch } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ bookingId?: string; item?: string; status?: string; due?: string }>();
  const bookingId = param(params.bookingId);
  const itemTitle = param(params.item).trim() || "this item";
  const bookingStatus = param(params.status);
  const due = param(params.due);

  const [reason, setReason] = useState<ReportReason>("DAMAGED_ITEM");
  const [details, setDetails] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function pickPhoto(fromCamera: boolean) {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6, base64: true, allowsEditing: true, aspect: [4, 3] };
    try {
      if (fromCamera) {
        if (Platform.OS !== "web") {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) { Alert.alert("Permission needed", "Please allow camera access to continue."); return; }
        }
        const picked = await ImagePicker.launchCameraAsync(opts);
        if (picked.canceled || !picked.assets[0]) return;
        const asset = picked.assets[0];
        setPhotoUri(asset.uri);
        setPhotoDataUrl(asset.base64 ? `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}` : null);
        if (!asset.base64) setMsg("Could not read the selected image. Please choose another photo.");
        return;
      }

      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted && Platform.OS !== "web") { Alert.alert("Permission needed", "Please allow photo access to continue."); return; }
      const picked = await ImagePicker.launchImageLibraryAsync(opts);
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      setPhotoUri(asset.uri);
      setPhotoDataUrl(asset.base64 ? `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}` : null);
      if (!asset.base64) setMsg("Could not read the selected image. Please choose another photo.");
    } catch {
      Alert.alert("Photo", "Could not open the photo picker. Please try again.");
    }
  }

  async function submit() {
    if (busy) return;
    if (!bookingId) { setMsg("Missing booking. Open My Bookings and try again."); return; }
    if (!photoDataUrl) { setMsg("Please add a photo as evidence. This is required."); return; }
    if (reason === "OTHER" && details.trim().length < 3) { setMsg("Please specify what happened for Other."); return; }

    setBusy(true);
    setMsg(null);
    try {
      const upRes = await authFetch("/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: photoDataUrl }),
      });
      const upData = (await upRes.json()) as { url?: string; error?: { message?: string } };
      if (!upRes.ok || !upData.url) { setMsg(upData.error?.message ?? "Photo upload failed."); return; }

      const res = await authFetch("/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, reason, details: details.trim() || undefined, evidenceUrl: upData.url }),
      });
      const data = (await res.json()) as { error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } } };
      if (!res.ok) {
        const fieldErrors = data.error?.details?.fieldErrors;
        const firstField = fieldErrors ? Object.values(fieldErrors).flat()[0] : undefined;
        setMsg(firstField || data.error?.message || "Report failed.");
        return;
      }
      Alert.alert("Report submitted", "Thank you. An admin will review your report and evidence.");
      router.replace("/my-bookings");
    } catch {
      setMsg("Network error.");
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    if (router.canGoBack()) router.back();
    else router.replace("/my-bookings");
  }

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Report an issue</Text>
            <Text style={styles.muted}>Log in to report a problem with a booking.</Text>
            <Link href="/account" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>Go to Account</Text></HoverPressable>
            </Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!bookingId) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Report an issue</Text>
            <Text style={styles.muted}>This report link is missing a booking. Open My Bookings and tap Report again.</Text>
            <Link href="/my-bookings" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>Back to My Bookings</Text></HoverPressable>
            </Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Report issue</Text>
          <Text style={styles.heroTitle}>Report an item issue</Text>
          <Text style={styles.heroSub}>Send details and a required photo as evidence. Reports stay available even after the item is returned.</Text>
        </View>

        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.label}>Booking</Text>
          <Text style={styles.itemTitle}>{itemTitle}</Text>
          {bookingStatus || due ? (
            <Text style={styles.muted}>{[bookingStatus, due ? `due ${due}` : ""].filter(Boolean).join(" · ")}</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>What is the issue?</Text>
          <View style={styles.actions}>
            {REPORT_REASONS.map((r) => (
              <HoverPressable
                key={r.value}
                onPress={() => { setReason(r.value); setMsg(null); }}
                style={[styles.reasonBtn, reason === r.value && styles.reasonBtnActive]}
              >
                <Text style={[styles.reasonBtnText, reason === r.value && styles.reasonBtnTextActive]}>{r.label}</Text>
              </HoverPressable>
            ))}
          </View>

          <Text style={styles.label}>{reason === "OTHER" ? "Specify what happened (required)" : "Details (optional)"}</Text>
          <TextInput
            style={styles.input}
            value={details}
            onChangeText={setDetails}
            placeholder={reason === "OTHER" ? "Describe the issue..." : "Add any helpful details..."}
            multiline
          />

          <Text style={styles.label}>Evidence photo (required)</Text>
          <View style={styles.actions}>
            <HoverPressable style={styles.secondaryButton} onPress={() => void pickPhoto(true)} disabled={busy}>
              <Text style={styles.secondaryButtonText}>Take photo</Text>
            </HoverPressable>
            <HoverPressable style={styles.secondaryButton} onPress={() => void pickPhoto(false)} disabled={busy}>
              <Text style={styles.secondaryButtonText}>Choose photo</Text>
            </HoverPressable>
          </View>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="cover" />
          ) : (
            <Text style={styles.hint}>Add a clear photo of the item, damage, or missing part before submitting.</Text>
          )}
        </View>

        <HoverPressable style={styles.primaryButton} onPress={() => void submit()} disabled={busy}>
          <Text style={styles.primaryButtonText}>{busy ? "Submitting..." : "Submit report"}</Text>
        </HoverPressable>
        <HoverPressable style={styles.cancelButton} onPress={cancel} disabled={busy}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </HoverPressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 8, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6 },
  heroTitle: { color: "#FFFDF7", fontSize: 30, lineHeight: 36, fontWeight: "900" },
  heroSub: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C" },
  label: { fontSize: 12, fontWeight: "800", color: "#7A5A3A", textTransform: "uppercase", letterSpacing: 0.4, marginTop: 4 },
  itemTitle: { fontSize: 20, lineHeight: 26, fontWeight: "900", color: "#2D241C" },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  hint: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  msg: { fontSize: 13, color: "#B33A2B", fontWeight: "700", paddingHorizontal: 4 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reasonBtn: { backgroundColor: "#FFF1D6", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8" },
  reasonBtnActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  reasonBtnText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
  reasonBtnTextActive: { color: "#FFFDF7" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C", minHeight: 84, textAlignVertical: "top" },
  photo: { width: "100%", height: 220, borderRadius: 12, backgroundColor: "#EFE7DA" },
  primaryButton: { backgroundColor: "#F2B94B", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, alignItems: "center" },
  primaryButtonText: { color: "#3D2A10", fontWeight: "900", fontSize: 15 },
  secondaryButton: { backgroundColor: "#FFF1D6", paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8" },
  secondaryButtonText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
  cancelButton: { paddingVertical: 12, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: "#1E5B3F", backgroundColor: "#FFFFFF" },
  cancelButtonText: { color: "#1E5B3F", fontWeight: "800", fontSize: 14 },
});
