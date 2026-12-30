import { useCallback, useEffect, useState } from "react";
import { Animated, Linking, Platform, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import Constants from "expo-constants";
import { useAuth } from "../../lib/auth";
import { HoverPressable } from "../../components/HoverPressable";
import { TrustScoreText } from "../../components/TrustScoreText";
import { ScrollTopButton, useScrollToTop } from "../../components/ScrollToTop";
import { getPref } from "../../lib/prefs";
import { cardHeroStyle, resolveCardTheme, prefsKey } from "../../lib/cardTheme";
import { setLandingGate } from "../../lib/landingGate";
import { readSavedLangOrNull, saveLang, type Lang } from "../../lib/lang";

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ||
  "http://localhost:4000";
type ToolItem = { id: string; title: string; category: string; listingType?: string; description: string; imageUrl?: string | null; createdAt?: string; availability?: "AVAILABLE" | "BORROWED"; owner?: { name?: string; area?: string | null } };

function timeAgo(dateStr?: string) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

const LANG_LABELS: Record<Lang, string> = { taglish: "Taglish", bisaya: "Bisaya", tagalog: "Tagalog", ilocano: "Ilocano", english: "English" };

const CATEGORY_LABELS: Record<Lang, Record<string, string>> = {
  taglish: { plumbing: "Plumbing", electrical: "Electrical", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Iba pa" },
  tagalog: { plumbing: "Tubero", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Iba pa" },
  bisaya: { plumbing: "Tubero", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Uban pa" },
  ilocano: { plumbing: "Plumbing", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Sabali" },
  english: { plumbing: "Plumbing", electrical: "Electrical", cleaning: "Cleaning", gardening: "Gardening", carpentry: "Carpentry", painting: "Painting", automotive: "Automotive", cooking: "Cooking", events: "Events", electronics: "Electronics", other: "Other" },
};
const CATEGORY_KEYS = ["plumbing","electrical","cleaning","gardening","carpentry","painting","automotive","cooking","events","electronics","other"] as const;
const CATEGORY_ICONS: Record<string, string> = { plumbing: "🔧", electrical: "⚡", cleaning: "🧹", gardening: "🌿", carpentry: "🪚", painting: "🎨", automotive: "🚗", cooking: "🍲", events: "🎉", electronics: "💻", other: "📦" };

const COPY: Record<Lang, {
  eyebrow: string; tagline: string; subtitle: string; browse: string; browseHint: string;
  all: string; noTools: string; borrowCta: string; postCta: string; langLabel: string; agreement: string; agreementText: string;
  signedInAs: string; notSignedIn: string; sameArea: string;
  badgeBorrowed: string; badgeAvailable: string; badgeFree: string;
  landingPill: string; landingTitle: string; landingLead: string; landingKicker: string;
  landingCardTitle: string; landingCardBody: string; downloadApk: string; freeAndroid: string;
  pendingApk: string; continueWebsite: string;
  valuePostTitle: string; valuePostText: string; valueBorrowTitle: string; valueBorrowText: string;
  valueTrustTitle: string; valueTrustText: string; getAndroidApp: string; footerNote: string;
}> = {
  taglish: {
    eyebrow: "Para sa bawat komunidad",
    tagline: "Hiram ng gamit, tulong sa kapitbahay.",
    subtitle: "Share tools anywhere in your community — borrow, lend, or post what you need. May photo, malinaw na usapan, at agreement.",
    browse: "Hanap by gamit",
    browseHint: "Piliin ang usage para lumabas ang tamang tools (hal. Plumbing).",
    all: "Lahat", noTools: "Wala pang item sa category na 'to.", borrowCta: "Gawa ng Hiram Request", postCta: "Post item (Pahiram / Kailangan / Libre)",
    langLabel: "Piliin ang wika",
    agreement: "May kasunduan", agreementText: "Bawat hiram may one-tap agreement + return due date para klaro at fair.",
    signedInAs: "Naka-sign in bilang", notSignedIn: "Hindi pa naka-sign in — gumawa ng account para sa mabilis at ligtas na hiraman.",
    sameArea: "Same area",
    badgeBorrowed: "Hiram pa", badgeAvailable: "Available", badgeFree: "Libre",
    landingPill: "Android app",
    landingTitle: "Hiram ng gamit.\nTulong sa kapitbahay.",
    landingLead: "Mag-borrow, magpahiram, mag-give away, o mag-request ng gamit sa community mo. Alias-first accounts, malinaw na terms, at trust scores.",
    landingKicker: "Best sa mobile",
    landingCardTitle: "Kunin ang Android app",
    landingCardBody: "I-download ang HiramBayan para mas mabilis mag-post, mag-borrow, at makakuha ng updates. Pahiram, kailangan, o libreng items.",
    downloadApk: "Download APK", freeAndroid: "Libre • Android",
    pendingApk: "Lalabas dito ang APK download kapag ready na ang build.",
    continueWebsite: "Continue sa website",
    valuePostTitle: "Post", valuePostText: "Photo + category",
    valueBorrowTitle: "Borrow", valueBorrowText: "Clear due date + area",
    valueTrustTitle: "Trust", valueTrustText: "Alias + trust score",
    getAndroidApp: "Kunin ang Android app",
    footerNote: "Para sa community sharing, the bayanihan way.",
  },
  tagalog: {
    eyebrow: "Para sa bawat komunidad",
    tagline: "Hiram ng gamit, tulong sa kapitbahay.",
    subtitle: "Share ng gamit saan man sa komunidad — humiram, magpahiram, o mag-post ng kailangan. May photo, malinaw na usapan, at kasunduan.",
    browse: "Hanap ayon sa gamit",
    browseHint: "Pumili ng gamit para lumabas ang mga items (hal. Plumbing).",
    all: "Lahat", noTools: "Wala pang item sa category na ito.", borrowCta: "Gumawa ng Hiram Request", postCta: "Mag-post ng item (Pahiram / Kailangan / Libre)",
    langLabel: "Pumili ng wika",
    agreement: "May kasunduan", agreementText: "Bawat hiram may one-tap na kasunduan at due date ng pagbabalik.",
    signedInAs: "Naka-sign in bilang", notSignedIn: "Hindi pa naka-sign in — gumawa ng account para sa mabilis at ligtas na paghiram.",
    sameArea: "Same area",
    badgeBorrowed: "Nahiram pa", badgeAvailable: "Available", badgeFree: "Libre",
    landingPill: "Android app",
    landingTitle: "Hiram ng gamit.\nTulong sa kapitbahay.",
    landingLead: "Mag-borrow, magpahiram, magbigay, o mag-request ng gamit sa komunidad mo. Alias-first accounts, malinaw na terms, at trust scores.",
    landingKicker: "Best sa mobile",
    landingCardTitle: "Kunin ang Android app",
    landingCardBody: "I-download ang HiramBayan para mas mabilis mag-post, mag-borrow, at makakuha ng updates. Pahiram, kailangan, o libreng items.",
    downloadApk: "I-download ang APK", freeAndroid: "Libre • Android",
    pendingApk: "Lalabas dito ang APK download kapag ready na ang build.",
    continueWebsite: "Magpatuloy sa website",
    valuePostTitle: "Post", valuePostText: "Photo + category",
    valueBorrowTitle: "Borrow", valueBorrowText: "Malinaw na due date + area",
    valueTrustTitle: "Trust", valueTrustText: "Alias + trust score",
    getAndroidApp: "Kunin ang Android app",
    footerNote: "Para sa community sharing, sa paraang bayanihan.",
  },
  bisaya: {
    eyebrow: "Para sa matag komunidad",
    tagline: "Hulam og gamit, tabang sa silingan.",
    subtitle: "Share og gamit bisan asa sa imong komunidad — mag-hulam, magpahulam, o mag-post sa imong kailangan. Naay photo, klaro nga sabot, ug kasabutan.",
    browse: "Pangita base sa gamit",
    browseHint: "Pili og gamit para mogawas ang mga items (hal. Plumbing).",
    all: "Tanan", noTools: "Wala pay item ani nga category.", borrowCta: "Himo og Hiram Request", postCta: "Post og item (Pahulam / Kailangan / Libre)",
    langLabel: "Pili og language",
    agreement: "Naay kasabutan", agreementText: "Matag hulam naay one-tap agreement ug due date sa pagbalik para klaro ug patas.",
    signedInAs: "Naka-sign in isip", notSignedIn: "Wala pa naka-sign in — paghimo og account para sa paspas ug safe nga pag-hulam.",
    sameArea: "Same area",
    badgeBorrowed: "Gihulam pa", badgeAvailable: "Available", badgeFree: "Libre",
    landingPill: "Android app",
    landingTitle: "Hulam og gamit.\nTabang sa silingan.",
    landingLead: "Mag-hulam, magpahulam, maghatag, o mag-request og gamit sa imong komunidad. Alias-first accounts, klaro nga terms, ug trust scores.",
    landingKicker: "Pinakamaayo sa mobile",
    landingCardTitle: "Kunin ang Android app",
    landingCardBody: "I-download ang HiramBayan para mas paspas mag-post, mag-hulam, ug makakuha og updates. Pahulam, kailangan, o libre nga items.",
    downloadApk: "I-download ang APK", freeAndroid: "Libre • Android",
    pendingApk: "Mogawas dinhi ang APK download kung ready na ang build.",
    continueWebsite: "Padayon sa website",
    valuePostTitle: "Post", valuePostText: "Photo + category",
    valueBorrowTitle: "Hulam", valueBorrowText: "Klaro nga due date + area",
    valueTrustTitle: "Trust", valueTrustText: "Alias + trust score",
    getAndroidApp: "Kunin ang Android app",
    footerNote: "Para sa community sharing, sa paagi sa bayanihan.",
  },
  ilocano: {
    eyebrow: "Para iti tunggal komunidad",
    tagline: "Agbulod ti gamit, tulong kadagiti karruba.",
    subtitle: "Share ti gamit iti komunidad — agbulod, agpabulod, wenno ag-post ti kailangan. Adda photo, klaro a usapan, ken kasunduan.",
    browse: "Hanapen babaen ti gamit",
    browseHint: "Pilien ti gamit tapno lumgaw dagiti items (hal. Plumbing).",
    all: "Amin", noTools: "Awan pay item iti daytoy a category.", borrowCta: "Agkiddaw ti Bulod", postCta: "Ag-post ti item (Pabulod / Kailangan / Libre)",
    langLabel: "Pilien ti pagsasao",
    agreement: "Adda kasunduan", agreementText: "Tunggal bulod adda one-tap a kasunduan ken due date ti panagsubli para klaro ken patas.",
    signedInAs: "Naka-sign in kas", notSignedIn: "Awan pay naka-sign in — ag-gawa ti account para iti napardas ken natalged a panagbulod.",
    sameArea: "Same area",
    badgeBorrowed: "Nabubulod pay", badgeAvailable: "Available", badgeFree: "Libre",
    landingPill: "Android app",
    landingTitle: "Agbulod ti gamit.\nTulong kadagiti karruba.",
    landingLead: "Agbulod, agpabulod, agbigay, wenno ag-request ti gamit iti komunidad mo. Alias-first accounts, klaro a terms, ken trust scores.",
    landingKicker: "Best iti mobile",
    landingCardTitle: "Alaen ti Android app",
    landingCardBody: "I-download ti HiramBayan para napardas ti panag-post, panagbulod, ken panangala ti updates. Pabulod, kailangan, wenno libre nga items.",
    downloadApk: "I-download ti APK", freeAndroid: "Libre • Android",
    pendingApk: "Lumgaw ditoy ti APK download no ready na ti build.",
    continueWebsite: "Agtuloy iti website",
    valuePostTitle: "Post", valuePostText: "Photo + category",
    valueBorrowTitle: "Bulod", valueBorrowText: "Klaro a due date + area",
    valueTrustTitle: "Trust", valueTrustText: "Alias + trust score",
    getAndroidApp: "Alaen ti Android app",
    footerNote: "Para iti community sharing, iti paraan ti bayanihan.",
  },
  english: {
    eyebrow: "For every community",
    tagline: "Borrow tools, help your neighbor.",
    subtitle: "Share tools in any community — borrow, lend, or post what you need. With photos, clear terms, and an agreement.",
    browse: "Browse by use",
    browseHint: "Pick a use to see matching tools (e.g. Plumbing).",
    all: "All", noTools: "No items in this category yet.", borrowCta: "Create Borrow Request", postCta: "Post item (Lend / Need / Give away)",
    langLabel: "Choose language",
    agreement: "Built-in agreement", agreementText: "Every borrow has a one-tap agreement and return due date for clarity and fairness.",
    signedInAs: "Signed in as", notSignedIn: "Not signed in — create an account for fast, safe hiraman.",
    sameArea: "Same area",
    badgeBorrowed: "Borrowed", badgeAvailable: "Available", badgeFree: "Free",
    landingPill: "Android app",
    landingTitle: "Borrow tools.\nHelp your neighbor.",
    landingLead: "Borrow, lend, give away, or ask for tools in your community. Alias-first accounts, clear terms, and trust scores.",
    landingKicker: "Best on mobile",
    landingCardTitle: "Get the Android app",
    landingCardBody: "Download HiramBayan for faster posting, borrowing, and updates on the go. Lend, need, or give away items.",
    downloadApk: "Download APK", freeAndroid: "Free • Android",
    pendingApk: "APK download will appear here once the build is ready.",
    continueWebsite: "Continue on website",
    valuePostTitle: "Post", valuePostText: "Photo + category",
    valueBorrowTitle: "Borrow", valueBorrowText: "Clear due date + area",
    valueTrustTitle: "Trust", valueTrustText: "Alias + trust score",
    getAndroidApp: "Get the Android app",
    footerNote: "Made for community sharing, the bayanihan way.",
  },
};

const APK_URL = process.env.EXPO_PUBLIC_APK_URL || (Constants.expoConfig?.extra?.apkUrl as string | undefined) || "";

function KapeWelcome() {
  const [steam] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(steam, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(steam, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [steam]);

  const rise = (delay: number) => ({
    opacity: steam.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.7, 0.25, 0] }),
    transform: [{ translateY: steam.interpolate({ inputRange: [0, 1], outputRange: [0, -14 - delay] }) }],
  });

  return (
    <View style={styles.kapeWrap}>
      <View style={styles.kapeSteamRow}>
        <Animated.View style={[styles.kapeSteam, rise(0)]} />
        <Animated.View style={[styles.kapeSteam, styles.kapeSteamMid, rise(4)]} />
        <Animated.View style={[styles.kapeSteam, rise(2)]} />
      </View>
      <View style={styles.kapeCup}>
        <View style={styles.kapeCupInner} />
      </View>
      <View style={styles.kapeSaucer} />
    </View>
  );
}

export default function HomeScreen() {
  const { auth } = useAuth();
  const router = useRouter();
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const userId = auth?.user?.id;
  const [lang, setLang] = useState<Lang>("taglish");
  const [langReady, setLangReady] = useState(false);
  const [needsLang, setNeedsLang] = useState(false);
  const [category, setCategory] = useState<string>("all");
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [loadingTools, setLoadingTools] = useState(false);
  const [showWeb, setShowWeb] = useState(() => {
    if (Platform.OS !== "web") return true;
    try { return (globalThis as any).localStorage?.getItem("hb_show_web") === "1"; } catch { return false; }
  });
  const [cardColor, setCardColor] = useState("green");
  const [customFrom, setCustomFrom] = useState("#1E5B3F");
  const [customTo, setCustomTo] = useState("#C78A2A");
  const t = COPY[lang];
  const heroThemeStyle = cardHeroStyle(resolveCardTheme(cardColor, customFrom, customTo));

  useFocusEffect(useCallback(() => {
    const saved = readSavedLangOrNull();
    if (saved) { setLang(saved); setNeedsLang(false); } else { setNeedsLang(true); }
    setLangReady(true);
  }, []));

  useFocusEffect(useCallback(() => {
    setLandingGate(langReady && needsLang);
    return () => setLandingGate(false);
  }, [langReady, needsLang]));

  useFocusEffect(useCallback(() => {
    let alive = true;
    void (async () => {
      if (!userId) { if (alive) setCardColor("green"); return; }
      try {
        const raw = await getPref(prefsKey(userId));
        if (!alive) return;
        if (raw) {
          const p = JSON.parse(raw) as { cardColor?: string; customFrom?: string; customTo?: string };
          if (p.cardColor) setCardColor(p.cardColor);
          if (typeof p.customFrom === "string") setCustomFrom(p.customFrom);
          if (typeof p.customTo === "string") setCustomTo(p.customTo);
        }
      } catch {}
    })();
    return () => { alive = false; };
  }, [userId]));

  useFocusEffect(useCallback(() => {
    let alive = true;
    void (async () => {
      await Promise.resolve();
      if (!alive) return;
      setLoadingTools(true);
      try {
        const url = category === "all" ? `${API_BASE_URL}/tools` : `${API_BASE_URL}/tools?category=${encodeURIComponent(category)}`;
        const res = await fetch(url);
        const data = (await res.json()) as { tools?: ToolItem[] };
        if (alive) setTools(data.tools ?? []);
      } catch {
        if (alive) setTools([]);
      } finally {
        if (alive) setLoadingTools(false);
      }
    })();
    return () => { alive = false; };
  }, [category]));

  function chooseLang(next: Lang) {
    setLang(next);
    setNeedsLang(false);
    saveLang(next);
  }

  if (langReady && needsLang) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.langPromptWrap}>
          <View style={styles.langPrompt}>
            <Text style={styles.brandMarkDark}>HiramBayan</Text>
            <Text style={styles.brandTaglineDark}>Hiraman ng Bayan</Text>
            <Text style={styles.langPromptTitle}>Choose your language</Text>
            <Text style={styles.muted}>You can change this anytime in Settings.</Text>
            <View style={{ gap: 10, marginTop: 8 }}>
              {(["taglish", "tagalog", "bisaya", "ilocano", "english"] as Lang[]).map((key) => (
                <HoverPressable key={key} style={styles.langOption} onPress={() => chooseLang(key)}>
                  <Text style={styles.langOptionText}>{LANG_LABELS[key]}</Text>
                </HoverPressable>
              ))}
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!showWeb) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.landingContainer}>
          <View style={styles.landingHero}>
            <View style={styles.brandRow}>
              <Text style={styles.brandMark}>HiramBayan</Text>
              <View style={styles.androidPill}><Text style={styles.androidPillText}>{t.landingPill}</Text></View>
            </View>
            <Text style={styles.landingTitle}>{t.landingTitle}</Text>
            <Text style={styles.landingLead}>{t.landingLead}</Text>

            <View style={styles.landingCard}>
              <Text style={styles.landingCardKicker}>{t.landingKicker}</Text>
              <Text style={styles.landingCardTitle}>{t.landingCardTitle}</Text>
              <Text style={styles.landingCardBody}>{t.landingCardBody}</Text>
              {APK_URL ? (
                <HoverPressable style={styles.primaryAction} onPress={() => void Linking.openURL(APK_URL)}>
                  <Text style={styles.primaryActionText}>{t.downloadApk}</Text>
                  <Text style={styles.primaryActionSub}>{t.freeAndroid}</Text>
                </HoverPressable>
              ) : (
                <View style={styles.downloadPending}>
                  <Text style={styles.downloadPendingText}>{t.pendingApk}</Text>
                </View>
              )}
              <HoverPressable style={styles.secondaryAction} onPress={() => { try { (globalThis as any).localStorage?.setItem("hb_show_web","1"); } catch {} setShowWeb(true); router.push("/account"); }}>
                <Text style={styles.secondaryActionText}>{t.continueWebsite}</Text>
              </HoverPressable>
            </View>

            <View style={styles.valueRow}>
              <View style={styles.valueItem}><Text style={styles.valueTitle}>{t.valuePostTitle}</Text><Text style={styles.valueText}>{t.valuePostText}</Text></View>
              <View style={styles.valueItem}><Text style={styles.valueTitle}>{t.valueBorrowTitle}</Text><Text style={styles.valueText}>{t.valueBorrowText}</Text></View>
              <View style={styles.valueItem}><Text style={styles.valueTitle}>{t.valueTrustTitle}</Text><Text style={styles.valueText}>{t.valueTrustText}</Text></View>
            </View>
          </View>
        </ScrollView>
        <ScrollTopButton visible={showTop} onPress={scrollToTop} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.container}>
        <View style={[styles.hero, heroThemeStyle]}>
          <View style={styles.bayanStrip}>
            <View style={[styles.bayanStripSeg, { backgroundColor: "#F3D27A" }]} />
            <View style={[styles.bayanStripSeg, { backgroundColor: "#E7B24A" }]} />
            <View style={[styles.bayanStripSeg, { backgroundColor: "#D97B4A" }]} />
            <View style={[styles.bayanStripSeg, { backgroundColor: "#4FAE7A" }]} />
          </View>
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>{t.eyebrow}</Text>
              <Text style={styles.title}>HiramBayan</Text>
              <Text style={styles.brandTagline}>Hiraman ng Bayan</Text>
            </View>
            <KapeWelcome />
          </View>
          <Text style={styles.tagline}>{t.tagline}</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
          {auth ? <Text style={styles.signedIn}>{t.signedInAs} {auth.user.name} · {t.valueTrustTitle} <TrustScoreText score={auth.user.trustScore ?? 100} /></Text> : <Text style={styles.signedIn}>{t.notSignedIn}</Text>}
          <View style={styles.heroActions}>
            <Link href="/list-item" asChild><HoverPressable style={styles.heroButton}><Text style={styles.heroButtonText}>{t.postCta}</Text></HoverPressable></Link>
          </View>
        </View>



        <View style={styles.card}>
          <Text style={styles.cardLabel}>{t.browse}</Text>
          <Text style={styles.muted}>{t.browseHint}</Text>
          <View style={styles.chipRow}>
            <HoverPressable onPress={() => setCategory("all")} style={[styles.chip, category === "all" && styles.chipActive]}>
              <Text style={[styles.chipText, category === "all" && styles.chipTextActive]}>{t.all}</Text>
            </HoverPressable>
            {CATEGORY_KEYS.map((key) => {
              const label = CATEGORY_LABELS[lang][key] ?? key;
              const icon = CATEGORY_ICONS[key] ?? "📦";
              return (
              <HoverPressable key={key} onPress={() => setCategory(key)} style={[styles.chip, category === key && styles.chipActive]}>
                <Text style={[styles.chipText, category === key && styles.chipTextActive]}>{icon} {label}</Text>
              </HoverPressable>
            ); })}
          </View>
          <View style={{ gap: 8, marginTop: 4 }}>
            {loadingTools ? <Text style={styles.muted}>...</Text> : tools.length === 0 ? <Text style={styles.muted}>{t.noTools}</Text> : tools.map((item) => (
              <View key={item.id} style={styles.toolRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.toolTopRow}>
                    <Text style={styles.toolTitle}>{item.title}</Text>
                    {item.availability === "BORROWED" ? <Text style={styles.badgeBorrowed}>{t.badgeBorrowed}</Text> : item.listingType === "GIVE" ? <Text style={styles.badgeGive}>{t.badgeFree}</Text> : <Text style={styles.badgeAvailable}>{t.badgeAvailable}</Text>}
                  </View>
                  <Text style={styles.toolMeta}>{(() => { const lt = item.listingType ?? "LEND"; const labels = { taglish: {LEND:"Pahiram", NEED:"Kailangan", GIVE:"Libre"}, tagalog: {LEND:"Pahiram", NEED:"Kailangan", GIVE:"Libre"}, bisaya: {LEND:"Pahulam", NEED:"Kailangan", GIVE:"Libre"}, ilocano: {LEND:"Pabulod", NEED:"Kailangan", GIVE:"Libre"}, english: {LEND:"Lend", NEED:"Need", GIVE:"Give away"} } as const; return (labels[lang] as any)[lt] || lt; })()} · {CATEGORY_LABELS[lang][item.category] ?? item.category}{item.createdAt ? ` · ${timeAgo(item.createdAt)}` : ""}</Text>
                  <Text style={styles.muted}>{item.owner?.name ?? "Neighbor"}{item.owner?.area ? ` · ${item.owner.area}` : ""}{auth?.user?.area && item.owner?.area && auth.user.area.trim().toLowerCase() === item.owner.area.trim().toLowerCase() ? ` · ${t.sameArea}` : ""}</Text>
                  <Text style={styles.toolDesc} numberOfLines={2}>{item.description}</Text>
                  {(item.listingType ?? "LEND") === "LEND" && item.availability !== "BORROWED" ? (
                    <Link href={{ pathname: "/borrow", params: { toolId: item.id } }} asChild>
                      <HoverPressable style={styles.borrowBtn}><Text style={styles.borrowBtnText}>{lang === "english" ? "Borrow" : lang === "bisaya" ? "Hulama" : lang === "ilocano" ? "Agbulod" : "Hiramin"}</Text></HoverPressable>
                    </Link>
                  ) : null}
                  {item.availability === "BORROWED" ? <Text style={styles.muted}>{lang === "english" ? "Currently borrowed." : lang === "bisaya" ? "Gihulam na karon." : lang === "ilocano" ? "Nabubulod ita." : "Nakahiram na ngayon."}</Text> : null}
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>{t.agreement}</Text>
          <Text style={styles.body}>{t.agreementText}</Text>
        </View>

        {Platform.OS === "web" ? (
          <HoverPressable style={styles.subtleAppLink} onPress={() => (APK_URL ? void Linking.openURL(APK_URL) : setShowWeb(false))}>
            <Text style={styles.subtleAppLinkText}>{t.getAndroidApp}</Text>
          </HoverPressable>
        ) : null}
        <Text style={styles.footerNote}>{t.footerNote}</Text>
      </ScrollView>
      <ScrollTopButton visible={showTop} onPress={scrollToTop} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 24, gap: 16, paddingBottom: 40 },
  landingContainer: { padding: 20, paddingVertical: 28, flexGrow: 1, justifyContent: "center", backgroundColor: "#F6F1E8" },
  landingHero: { backgroundColor: "#1E5B3F", borderRadius: 28, padding: 28, gap: 18, borderWidth: 1, borderColor: "#2A6A4C" },
  brandRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  brandMark: { color: "#F3D27A", fontSize: 15, fontWeight: "800", letterSpacing: 0.5 },
  androidPill: { backgroundColor: "rgba(255,249,239,0.14)", borderWidth: 1, borderColor: "rgba(255,249,239,0.2)", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  androidPillText: { color: "#FFF9EF", fontSize: 11, fontWeight: "800" },
  landingTitle: { fontSize: 42, lineHeight: 48, fontWeight: "900", color: "#FFF9EF", maxWidth: 560 },
  landingLead: { fontSize: 16, lineHeight: 25, color: "#E6EFE8", maxWidth: 520 },
  landingCard: { backgroundColor: "#FFF9EF", borderRadius: 22, padding: 22, gap: 10, marginTop: 4, borderWidth: 1, borderColor: "#F0E2C8" },
  landingCardKicker: { color: "#1E5B3F", fontSize: 12, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.8 },
  landingCardTitle: { fontSize: 24, fontWeight: "900", color: "#2B241C" },
  landingCardBody: { fontSize: 14, lineHeight: 21, color: "#5E5347" },
  primaryAction: { backgroundColor: "#E7B24A", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, alignItems: "center", marginTop: 6 },
  primaryActionText: { color: "#2F2412", fontWeight: "900", fontSize: 17 },
  primaryActionSub: { color: "#5A4318", fontWeight: "700", fontSize: 12, marginTop: 2 },
  secondaryAction: { paddingVertical: 10, alignItems: "center" },
  secondaryActionText: { color: "#1E5B3F", fontWeight: "800", fontSize: 15 },
  downloadPending: { backgroundColor: "#F4EBDD", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#E6D8BF" },
  downloadPendingText: { color: "#6A4A1E", fontSize: 13, lineHeight: 19 },
  valueRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  valueItem: { flexGrow: 1, flexBasis: 120, backgroundColor: "rgba(255,249,239,0.1)", borderRadius: 14, padding: 12, gap: 2, borderWidth: 1, borderColor: "rgba(255,249,239,0.12)" },
  valueTitle: { color: "#FFF9EF", fontWeight: "800", fontSize: 14 },
  valueText: { color: "#D7E6DB", fontSize: 12 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 24, padding: 24, gap: 10, borderWidth: 1, borderColor: "#2A6A4C" },
  bayanStrip: { flexDirection: "row", gap: 6, marginBottom: 4 },
  bayanStripSeg: { flex: 1, height: 6, borderRadius: 999 },
  heroTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  eyebrow: { fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", color: "#F9D77E" },
  brandTagline: { color: "#F3D27A", fontSize: 14, fontWeight: "800", letterSpacing: 0.4 },
  brandTaglineDark: { color: "#1E5B3F", fontSize: 13, fontWeight: "800", letterSpacing: 0.4 },
  title: { fontSize: 40, lineHeight: 44, fontWeight: "900", color: "#FFFDF7", flexShrink: 1 },
  kapeWrap: { width: 54, alignItems: "center", paddingTop: 4, flexShrink: 0 },
  kapeSteamRow: { flexDirection: "row", gap: 4, height: 18, alignItems: "flex-end", marginBottom: 2 },
  kapeSteam: { width: 4, height: 10, borderRadius: 4, backgroundColor: "#F3E7C8" },
  kapeSteamMid: { height: 14 },
  kapeCup: { width: 34, height: 24, backgroundColor: "#F6EBDD", borderBottomLeftRadius: 8, borderBottomRightRadius: 8, borderTopLeftRadius: 3, borderTopRightRadius: 3, justifyContent: "flex-end", overflow: "hidden" },
  kapeCupInner: { height: 8, backgroundColor: "#8A5A3A", marginHorizontal: 4, marginBottom: 4, borderRadius: 3 },
  kapeSaucer: { width: 44, height: 5, borderRadius: 4, backgroundColor: "#E7D7BE", marginTop: 2 },
  tagline: { fontSize: 18, lineHeight: 26, fontWeight: "700", color: "#FBE7B2" },
  subtitle: { fontSize: 15, lineHeight: 23, color: "#EAF4EC" },
  signedIn: { fontSize: 12, color: "#DCEFE3", marginTop: 2 },
  heroActions: { gap: 10, marginTop: 6 },
  heroButton: { alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  heroButtonText: { color: "#3D2A10", fontWeight: "800" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  cardLabel: { fontSize: 12, fontWeight: "800", textTransform: "uppercase", color: "#7A5A3A" },
  cardValue: { fontSize: 16, fontWeight: "700", color: "#2D241C" },
  muted: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  body: { fontSize: 14, color: "#5A4A3A", lineHeight: 21 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8" },
  chipActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  chipText: { color: "#5B3A1A", fontWeight: "700", fontSize: 13 },
  chipTextActive: { color: "#FFFDF7" },
  toolRow: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  toolTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  toolTitle: { fontSize: 15, fontWeight: "800", color: "#2D241C", flex: 1 },
  badgeAvailable: { fontSize: 11, fontWeight: "800", color: "#1E5B3F", backgroundColor: "#EAF4EC", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  badgeBorrowed: { fontSize: 11, fontWeight: "800", color: "#8A4B1A", backgroundColor: "#FFF1D6", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  badgeGive: { fontSize: 11, fontWeight: "800", color: "#5B3A1A", backgroundColor: "#F7EEDC", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  toolMeta: { fontSize: 12, color: "#1E5B3F", fontWeight: "700" },
  toolDesc: { fontSize: 13, color: "#5A4A3A", lineHeight: 19 },
  borrowBtn: { marginTop: 6, alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  borrowBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  smallButton: { marginTop: 4, alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  smallButtonText: { color: "#3D2A10", fontWeight: "800" },
  subtleAppLink: { alignSelf: "center", paddingVertical: 8, marginTop: 4 },
  subtleAppLinkText: { color: "#8A7A63", fontSize: 12, fontWeight: "700", textDecorationLine: "underline" },
  footerNote: { textAlign: "center", color: "#8A7A63", fontSize: 12, marginBottom: 8 },
  langPromptWrap: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20, backgroundColor: "#F6F1E8" },
  langPrompt: { width: "100%", maxWidth: 420, backgroundColor: "#FFF9EF", borderRadius: 24, padding: 24, gap: 8, borderWidth: 1, borderColor: "#ECDDC2" },
  brandMarkDark: { color: "#1E5B3F", fontSize: 15, fontWeight: "800" },
  langPromptTitle: { fontSize: 30, lineHeight: 36, fontWeight: "900", color: "#2B241C" },
  langOption: { padding: 14, borderRadius: 14, backgroundColor: "#F6F1E8", borderWidth: 1, borderColor: "#E6D6B8" },
  langOptionText: { fontSize: 16, fontWeight: "800", color: "#2B241C" },
});
