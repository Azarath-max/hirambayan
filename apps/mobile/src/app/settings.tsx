import { useCallback, useState } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack, useFocusEffect } from "expo-router";
import { HoverPressable } from "../components/HoverPressable";
import { useAuth } from "../lib/auth";
import { readSavedLang, saveLang, type Lang } from "../lib/lang";

const LANGS: { key: Lang; label: string; sample: string }[] = [
  { key: "taglish", label: "Taglish", sample: "Hiram ng gamit, tulong sa kapitbahay." },
  { key: "tagalog", label: "Tagalog", sample: "Hiram ng gamit, tulong sa kapitbahay." },
  { key: "bisaya", label: "Bisaya", sample: "Hulam og gamit, tabang sa silingan." },
  { key: "ilocano", label: "Ilocano", sample: "Agbulod ti gamit, tulong kadagiti karruba." },
  { key: "english", label: "English", sample: "Borrow tools, help your neighbor." },
];

const COPY: Record<Lang, {
  title: string; language: string; languageSub: string; deleteWarn: string; cancel: string; deleteAccount: string;
  confirmTitle: string; confirmSub: string; passwordPh: string; pleaseWait: string; deleteMine: string;
  sureTitle: string; sureSub: string; yesDelete: string; keepAccount: string;
  passwordReqTitle: string; passwordReqMsg: string; deletedTitle: string; deletedMsg: string; couldNotDelete: string;
}> = {
  taglish: {
    title: "Settings", language: "Language", languageSub: "Piliin kung paano magsalita sa iyo ang HiramBayan.",
    deleteWarn: "Permanent ang pag-delete ng account. Itatago ang profile mo, itatago ang active listings, at ilalabas ka.",
    cancel: "Cancel", deleteAccount: "Delete account", confirmTitle: "Kumpirmahin ang pag-delete ng account",
    confirmSub: "Ilagay ang password mo para makumpirma.", passwordPh: "Password", pleaseWait: "Please wait...",
    deleteMine: "Delete account ko",
    sureTitle: "Sigurado ka na ba talaga?",
    sureSub: "Hindi na ito mababawi. Mawawala ang access mo sa account na ito at hindi na ito maibabalik.",
    yesDelete: "Oo, i-delete ang account ko", keepAccount: "Huwag na, itigil",
    passwordReqTitle: "Kailangan ang password", passwordReqMsg: "Ilagay ang password mo para i-delete ang account mo.",
    deletedTitle: "Na-delete ang account", deletedMsg: "Na-anonymize ang account mo at naka-log out ka na.",
    couldNotDelete: "Hindi ma-delete ang account.",
  },
  tagalog: {
    title: "Settings", language: "Language", languageSub: "Piliin kung paano magsalita sa iyo ang HiramBayan.",
    deleteWarn: "Permanent ang pag-delete ng account. Itatago ang profile mo, itatago ang active listings, at ilalabas ka.",
    cancel: "Cancel", deleteAccount: "Delete account", confirmTitle: "Kumpirmahin ang pag-delete ng account",
    confirmSub: "Ilagay ang password mo para makumpirma.", passwordPh: "Password", pleaseWait: "Please wait...",
    deleteMine: "Delete account ko",
    sureTitle: "Sigurado ka na ba talaga?",
    sureSub: "Hindi na ito mababawi. Mawawala ang access mo sa account na ito at hindi na ito maibabalik.",
    yesDelete: "Oo, i-delete ang account ko", keepAccount: "Huwag na, itigil",
    passwordReqTitle: "Kailangan ang password", passwordReqMsg: "Ilagay ang password mo para i-delete ang account mo.",
    deletedTitle: "Na-delete ang account", deletedMsg: "Na-anonymize ang account mo at naka-log out ka na.",
    couldNotDelete: "Hindi ma-delete ang account.",
  },
  bisaya: {
    title: "Settings", language: "Language", languageSub: "Pilia kung unsaon pagsulti sa imo ang HiramBayan.",
    deleteWarn: "Permanent ang pag-delete sa account. Itago ang imong profile, itago ang active listings, ug ma-log out ka.",
    cancel: "Cancel", deleteAccount: "Delete account", confirmTitle: "Kumpirmaha ang pag-delete sa account",
    confirmSub: "Ibutang ang imong password para makumpirma.", passwordPh: "Password", pleaseWait: "Please wait...",
    deleteMine: "Delete akong account",
    sureTitle: "Sigurado ka na ba gyud?",
    sureSub: "Dili na kini mabawi. Mawala ang imong access sa account ug dili na kini mabalik.",
    yesDelete: "Oo, i-delete ang akong account", keepAccount: "Ayaw na, hunonga",
    passwordReqTitle: "Kinahanglan ang password", passwordReqMsg: "Ibutang ang password para ma-delete ang account.",
    deletedTitle: "Na-delete ang account", deletedMsg: "Na-anonymize ang account ug naka-log out ka na.",
    couldNotDelete: "Dili ma-delete ang account.",
  },
  ilocano: {
    title: "Settings", language: "Language", languageSub: "Pilien no kasano ti panagsao ti HiramBayan kenka.",
    deleteWarn: "Permanent ti panag-delete ti account. Ma-anonymize ti profile mo, malekket dagiti active listings, ken ma-log out ka.",
    cancel: "Cancel", deleteAccount: "Delete account", confirmTitle: "Kumpirmam ti panag-delete ti account",
    confirmSub: "Ilagay ti password mo tapno makumpirma.", passwordPh: "Password", pleaseWait: "Please wait...",
    deleteMine: "Delete account ko",
    sureTitle: "Sigurado ka a talaga?",
    sureSub: "Saanen a mabalin a maikkat. Mapukaw ti access mo iti account ket saanen a maipasubli.",
    yesDelete: "Wen, i-delete ti account ko", keepAccount: "Saanen, isardeng",
    passwordReqTitle: "Kailangan ti password", passwordReqMsg: "Ilagay ti password mo tapno ma-delete ti account mo.",
    deletedTitle: "Na-delete ti account", deletedMsg: "Na-anonymize ti account mo ken naka-log out ka.",
    couldNotDelete: "Saan a ma-delete ti account.",
  },
  english: {
    title: "Settings", language: "Language", languageSub: "Choose how HiramBayan speaks to you.",
    deleteWarn: "Deleting your account is permanent. It anonymizes your profile, hides your active listings, and signs you out.",
    cancel: "Cancel", deleteAccount: "Delete account", confirmTitle: "Confirm account deletion",
    confirmSub: "Enter your password to confirm.", passwordPh: "Password", pleaseWait: "Please wait...",
    deleteMine: "Delete my account",
    sureTitle: "Are you sure you really want to delete your account?",
    sureSub: "This cannot be undone. You will lose access to this account and it cannot be recovered.",
    yesDelete: "Yes, delete my account", keepAccount: "Cancel",
    passwordReqTitle: "Password required", passwordReqMsg: "Enter your password to delete your account.",
    deletedTitle: "Account deleted", deletedMsg: "Your account was anonymized and you were signed out.",
    couldNotDelete: "Could not delete account.",
  },
};

export default function SettingsScreen() {
  const { auth, authFetch, logout } = useAuth();
  const [lang, setLang] = useState<Lang>(() => readSavedLang());
  const [showDelete, setShowDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = COPY[lang];

  useFocusEffect(useCallback(() => {
    setLang(readSavedLang());
  }, []));

  function choose(next: Lang) {
    setLang(next);
    saveLang(next);
  }

  function toggleDeleteBox() {
    setError(null);
    setConfirmingDelete(false);
    if (showDelete) setDeletePassword("");
    setShowDelete((v) => !v);
  }

  function askFinalConfirmation() {
    if (busy) return;
    if (!deletePassword) { Alert.alert(t.passwordReqTitle, t.passwordReqMsg); return; }
    setError(null);
    setConfirmingDelete(true);
  }

  async function deleteAccount() {
    if (!auth || busy) return;
    if (!deletePassword) { setConfirmingDelete(false); Alert.alert(t.passwordReqTitle, t.passwordReqMsg); return; }
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch("/auth/me", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: deletePassword }) });
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? t.couldNotDelete);
      setShowDelete(false);
      setConfirmingDelete(false);
      setDeletePassword("");
      logout();
      Alert.alert(t.deletedTitle, t.deletedMsg);
    } catch (e) {
      setConfirmingDelete(false);
      setError(e instanceof Error ? e.message : t.couldNotDelete);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ title: t.title }} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>{t.language}</Text>
          <Text style={styles.muted}>{t.languageSub}</Text>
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

          {auth ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.muted}>{t.deleteWarn}</Text>
              <HoverPressable style={[styles.dangerBtn, showDelete && styles.cancelBtn]} onPress={toggleDeleteBox}>
                <Text style={[styles.dangerBtnText, showDelete && styles.cancelBtnText]}>{showDelete ? t.cancel : t.deleteAccount}</Text>
              </HoverPressable>
              {showDelete ? (
                <View style={styles.deleteBox}>
                  <Text style={styles.deleteTitle}>{t.confirmTitle}</Text>
                  <Text style={styles.muted}>{t.confirmSub}</Text>
                  <TextInput
                    style={styles.input}
                    value={deletePassword}
                    onChangeText={(v) => { setDeletePassword(v); if (confirmingDelete) setConfirmingDelete(false); }}
                    placeholder={t.passwordPh}
                    secureTextEntry
                    editable={!busy}
                  />
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                  {confirmingDelete ? (
                    <View style={styles.sureBox}>
                      <Text style={styles.sureTitle}>{t.sureTitle}</Text>
                      <Text style={styles.sureSub}>{t.sureSub}</Text>
                      <View style={styles.sureActions}>
                        <HoverPressable style={styles.keepBtn} onPress={() => setConfirmingDelete(false)} disabled={busy}>
                          <Text style={styles.keepBtnText}>{t.keepAccount}</Text>
                        </HoverPressable>
                        <HoverPressable style={[styles.dangerBtnSolid, styles.sureDeleteBtn]} onPress={() => void deleteAccount()} disabled={busy}>
                          <Text style={styles.dangerBtnSolidText}>{busy ? t.pleaseWait : t.yesDelete}</Text>
                        </HoverPressable>
                      </View>
                    </View>
                  ) : (
                    <HoverPressable style={styles.dangerBtnSolid} onPress={askFinalConfirmation} disabled={busy}>
                      <Text style={styles.dangerBtnSolidText}>{t.deleteMine}</Text>
                    </HoverPressable>
                  )}
                </View>
              ) : null}
            </>
          ) : null}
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
  divider: { height: 1, backgroundColor: "#EFE2CC", marginVertical: 10 },
  dangerBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#D9534F", backgroundColor: "#D9534F", alignSelf: "flex-start" },
  dangerBtnText: { color: "#FFF9EF", fontWeight: "800", fontSize: 13 },
  cancelBtn: { borderColor: "#E6D6B8", backgroundColor: "#FFFCF7" },
  cancelBtnText: { color: "#6A5A45" },
  dangerBtnSolid: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#D9534F", alignItems: "center" },
  dangerBtnSolidText: { color: "#FFF9EF", fontWeight: "800" },
  deleteBox: { backgroundColor: "#FFF7F7", borderWidth: 1, borderColor: "#F0D4D4", borderRadius: 12, padding: 12, gap: 8 },
  deleteTitle: { fontSize: 14, fontWeight: "800", color: "#8B2E2E" },
  sureBox: { backgroundColor: "#FDECEC", borderWidth: 1, borderColor: "#E8B4B4", borderRadius: 12, padding: 12, gap: 6 },
  sureTitle: { fontSize: 15, fontWeight: "900", color: "#7A1F1F", lineHeight: 21 },
  sureSub: { fontSize: 13, color: "#6E3A3A", lineHeight: 19 },
  sureActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4 },
  keepBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#D9BDBD", backgroundColor: "#FFFFFF" },
  keepBtnText: { color: "#6A4A45", fontWeight: "800", fontSize: 13 },
  sureDeleteBtn: { flexGrow: 1 },
  input: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: "#2D241C" },
  errorText: { color: "#B33A2B", fontSize: 12 },
});
