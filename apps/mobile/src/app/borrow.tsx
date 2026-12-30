import { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { API_BASE_URL, useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";
import { TrustScoreText } from "../components/TrustScoreText";

type BookingResponse = {
  booking?: { id: string; status: string; returnDueAt: string; borrowDays: number; intendedUse: string; handoffMethod?: string; deliveryPlan?: string | null; handoffNote?: string | null };
  error?: { message?: string; code?: string; details?: unknown };
};
type Lang = "taglish" | "bisaya" | "tagalog" | "english";
type HandoffMethod = "MEETUP" | "PICKUP" | "DELIVERY";
type DeliveryPlan = "BORROWER_COURIER" | "OWNER_DELIVERY" | "MEET_HALFWAY";
const HANDOFF_METHODS: HandoffMethod[] = ["MEETUP", "PICKUP", "DELIVERY"];
const DELIVERY_PLANS: DeliveryPlan[] = ["BORROWER_COURIER", "OWNER_DELIVERY", "MEET_HALFWAY"];
const HANDOFF_COPY: Record<Lang, {
  title: string;
  noteLabel: string;
  deliveryPlanLabel: string;
  deliveryPlans: Record<DeliveryPlan, string>;
  deliveryFrom: string;
  deliveryAskFor: string;
  deliveryPrompt: string;
  deliveryMessageHint: string;
  deliveryHelp: Record<DeliveryPlan, string>;
  notePh: Record<HandoffMethod, string>;
  options: Record<HandoffMethod, { label: string; hint: string }>;
}> = {
  taglish: {
    title: "Paano mo kukunin ang item?",
    noteLabel: "Handoff note (required)",
    deliveryPlanLabel: "Delivery plan (required)",
    deliveryPlans: {
      BORROWER_COURIER: "Borrower mag-book ng courier at magbabayad (Lalamove/J&T)",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; magkasundo sa fee",
      MEET_HALFWAY: "Meet halfway; sagot ng borrower ang pamasahe",
    },
    deliveryFrom: "Item mula kay",
    deliveryAskFor: "Hingin kay",
    deliveryPrompt: "Pumili ng delivery plan para makita kung paano i-book ang courier.",
    deliveryMessageHint: "Pagkatapos ipadala ang request, buksan ang My Bookings → Message owner para itanong ang eksaktong pickup address, contact person, at pickup time.",
    deliveryHelp: {
      BORROWER_COURIER: "Huwag mag-book agad ng courier. Ipadala muna ang request, i-message ang owner para sa eksaktong pickup address, contact person, at oras, tapos i-book ang Lalamove/J&T at ilagay ang details sa handoff note.",
      OWNER_DELIVERY: "Ang owner ang mag-aayos ng courier. I-message ang owner pagkatapos ng approval para sa fee, drop-off address, at oras.",
      MEET_HALFWAY: "Magkita sa ligtas na public place. I-message ang owner pagkatapos ng approval para magkasundo sa tagpuan at oras.",
    },
    notePh: {
      MEETUP: "e.g. Barangay hall, 5pm",
      PICKUP: "e.g. Sabado 10am sa gate ng owner",
      DELIVERY: "Delivery address, landmark, at preferred time",
    },
    options: {
      MEETUP: { label: "Meet up", hint: "Magkita sa ligtas at public na lugar." },
      PICKUP: { label: "Pick up", hint: "Kunin ang item sa lugar ng owner." },
      DELIVERY: { label: "Delivery", hint: "Piliin ang delivery plan, tapos ilagay ang address/landmark at oras sa note." },
    },
  },
  tagalog: {
    title: "Paano mo kukunin ang item?",
    noteLabel: "Note sa pag-abot (kailangan)",
    deliveryPlanLabel: "Plano sa delivery (kailangan)",
    deliveryPlans: {
      BORROWER_COURIER: "Mag-book ang nanghiram ng courier at siya ang magbabayad (Lalamove/J&T)",
      OWNER_DELIVERY: "May-ari ang mag-aayos ng delivery; magkasundo sa fee",
      MEET_HALFWAY: "Magkita sa gitna; sagot ng nanghiram ang pamasahe",
    },
    deliveryFrom: "Item mula kay",
    deliveryAskFor: "Hingin kay",
    deliveryPrompt: "Pumili ng plano sa delivery para makita kung paano mag-book ng courier.",
    deliveryMessageHint: "Pagkatapos ipadala ang request, buksan ang My Bookings → Message owner para itanong ang eksaktong pickup address, contact person, at oras ng pickup.",
    deliveryHelp: {
      BORROWER_COURIER: "Huwag munang mag-book ng courier. Ipadala muna ang request, i-message ang may-ari para sa eksaktong pickup address, contact person, at oras, saka mag-book ng Lalamove/J&T at ilagay ang detalye sa handoff note.",
      OWNER_DELIVERY: "May-ari ang mag-aayos ng courier. I-message ang may-ari pagkatapos ng approval para sa fee, drop-off address, at oras.",
      MEET_HALFWAY: "Magkita sa ligtas na pampublikong lugar. I-message ang may-ari pagkatapos ng approval para magkasundo sa tagpuan at oras.",
    },
    notePh: {
      MEETUP: "hal. Barangay hall, 5pm",
      PICKUP: "hal. Sabado 10am sa gate ng may-ari",
      DELIVERY: "Address ng delivery, landmark, at oras",
    },
    options: {
      MEETUP: { label: "Magkita", hint: "Magkita sa ligtas at pampublikong lugar." },
      PICKUP: { label: "Pick up", hint: "Kunin ang item sa lugar ng may-ari." },
      DELIVERY: { label: "Delivery", hint: "Pumili ng plano sa delivery, tapos ilagay ang address/landmark at oras sa note." },
    },
  },
  bisaya: {
    title: "Unsaon nimo pagkuha ang item?",
    noteLabel: "Note sa pag-abot (kinahanglan)",
    deliveryPlanLabel: "Plano sa delivery (kinahanglan)",
    deliveryPlans: {
      BORROWER_COURIER: "Mag-book ang nanghulam og courier ug siya ang mobayad (Lalamove/J&T)",
      OWNER_DELIVERY: "Tag-iya ang mo-arrange sa delivery; magsabot sa fee",
      MEET_HALFWAY: "Magkita sa tunga; bayad sa nanghulam ang plete",
    },
    deliveryFrom: "Item gikan kang",
    deliveryAskFor: "Pangitaa si",
    deliveryPrompt: "Pili og plano sa delivery para makita kung unsaon pag-book og courier.",
    deliveryMessageHint: "Human maipadala ang request, ablihi ang My Bookings → Message owner para mangutana sa eksaktong pickup address, contact person, ug pickup time.",
    deliveryHelp: {
      BORROWER_COURIER: "Ayaw pag-book dayon og courier. Ipadala una ang request, i-message ang tag-iya para sa eksaktong pickup address, contact person, ug oras, unya i-book ang Lalamove/J&T ug ibutang ang detalye sa handoff note.",
      OWNER_DELIVERY: "Ang tag-iya ang mo-arrange sa courier. I-message ang tag-iya human sa approval para sa fee, drop-off address, ug oras.",
      MEET_HALFWAY: "Magkita sa luwas ug pampublikong lugar. I-message ang tag-iya human sa approval para magsabot sa meeting spot ug oras.",
    },
    notePh: {
      MEETUP: "e.g. Barangay hall, 5pm",
      PICKUP: "e.g. Sabado 10am sa gate sa tag-iya",
      DELIVERY: "Address sa delivery, landmark, ug oras",
    },
    options: {
      MEETUP: { label: "Magkita", hint: "Magkita sa luwas ug pampublikong lugar." },
      PICKUP: { label: "Pick up", hint: "Kuhaon ang item sa lugar sa tag-iya." },
      DELIVERY: { label: "Delivery", hint: "Pili og plano sa delivery, unya ibutang ang address/landmark ug oras sa note." },
    },
  },
  english: {
    title: "How will you get the item?",
    noteLabel: "Handoff note (required)",
    deliveryPlanLabel: "Delivery plan (required)",
    deliveryPlans: {
      BORROWER_COURIER: "Borrower books courier and pays (Lalamove/J&T)",
      OWNER_DELIVERY: "Owner arranges delivery; fee agreed in advance",
      MEET_HALFWAY: "Meet halfway; borrower covers fare",
    },
    deliveryFrom: "Item from",
    deliveryAskFor: "Ask for",
    deliveryPrompt: "Choose a delivery plan to see how to book the courier.",
    deliveryMessageHint: "After sending the request, open My Bookings → Message owner to ask for the exact pickup address, contact person, and pickup time.",
    deliveryHelp: {
      BORROWER_COURIER: "Don't book the courier yet. Send the request, message the owner for the exact pickup address, contact person, and pickup time, then book Lalamove/J&T and put the courier details in the handoff note.",
      OWNER_DELIVERY: "The owner arranges the courier. Message the owner after approval to confirm the fee, drop-off address, and time.",
      MEET_HALFWAY: "Meet at a safe public place halfway. Message the owner after approval to agree on the meeting spot and time.",
    },
    notePh: {
      MEETUP: "e.g. Barangay hall, 5pm",
      PICKUP: "e.g. Saturday 10am at owner's gate",
      DELIVERY: "Delivery address, landmark, and preferred time",
    },
    options: {
      MEETUP: { label: "Meet up", hint: "Meet in a safe public place." },
      PICKUP: { label: "Pick up", hint: "Collect the item from the owner's place." },
      DELIVERY: { label: "Delivery", hint: "Choose a delivery plan, then add the address/landmark and time in the note." },
    },
  },
};
const LANG_KEY = "hirambayan_lang";
function readSavedLang(): Lang {
  try { const v = (globalThis as any).localStorage?.getItem(LANG_KEY); if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "english") return v; } catch {}
  return "taglish";
}
const COPY: Record<Lang, any> = {
  taglish: {
    eyebrow: "Hiram request", title: "Borrow with clear usapan", subtitle: "Quick form: how long, what for, return date. One-tap agreement keeps it fair.",
    needAcct: "Account needed", needAcctHint: "Log in or create an account (alias/nickname) to borrow.", goAcct: "Go to Account",
    borrowingAs: "Borrowing as", owner: "Owner", areaNotSet: "area not set", diffArea: "Different area from yours. Agree on a safe public meetup/return plan before borrowing.",
    ownerNoArea: "Owner area not set. Confirm meetup/return details before borrowing.",
    toolId: "Tool ID", toolLocked: "This item is locked from the listing. The Tool ID can't be changed.", toolMissing: "Open an item from the home feed and tap Borrow to start a request.", pickFromFeed: "Browse items", start: "Start date (YYYY-MM-DD)", days: "How long? (days)", use: "What will you use it for?", usePh: "e.g. Pagkakabit ng shelf sa bahay",
    dueTitle: "Return due date", dueInvalid: "Enter valid start date + days", rule: "Rule: late return = -5 trust score/day (max -50).", handoffResult: "Handoff",
    agreeTitle: "I agree to the HiramBayan Borrowing Agreement",
    agreeText: "I will use it for the stated purpose, care for it, and return it on or before the due date. Late return or misuse may deduct trust score and be recorded. If the item is not returned or is overdue, the user may be subjected to legal matters.",
    submit: "Submit hiram request", sending: "Sending...",
    errLogin: "Please log in / create an account first.", errTool: "Tool ID is required.", errDays: "Borrow days must be 1 to 30.", errUse: "Please enter what you'll use the tool for.", errHandoff: "Please add a handoff note (place/time or delivery details).", errDeliveryPlan: "Please choose a delivery plan.", errStart: "Start date must be YYYY-MM-DD.", errDue: "Return due date could not be computed.", errAgree: "Please agree to the borrowing agreement before submitting.",
    sent: "Hiram request sent", netErr: "Network error. Check API and try again.",
  },
  tagalog: {
    eyebrow: "Hiling na hiramin", title: "Humiram nang malinaw ang usapan", subtitle: "Mabilis na form: gaano katagal, para saan, at kailan ibabalik. One-tap agreement para patas.",
    needAcct: "Kailangan ng account", needAcctHint: "Mag-log in o gumawa ng account (alias/palayaw) para makahirám.", goAcct: "Pumunta sa Account",
    borrowingAs: "Humihiram bilang", owner: "May-ari", areaNotSet: "walang nakatakdang lugar", diffArea: "Iba ang lugar ninyo. Mag-usap muna ng ligtas na public meetup/return plan bago humiram.",
    ownerNoArea: "Walang nakatakdang lugar ang may-ari. Kumpirmahin ang meetup/return details bago humiram.",
    toolId: "Tool ID", toolLocked: "Naka-lock ang item na ito mula sa listing. Hindi mababago ang Tool ID.", toolMissing: "Buksan ang item sa home feed at i-tap ang Hiramin para makapagsimula ng request.", pickFromFeed: "Tingnan ang mga item", start: "Petsa ng simula (YYYY-MM-DD)", days: "Gaano katagal? (araw)", use: "Para saan mo gagamitin?", usePh: "hal. Pagkakabit ng shelf sa bahay",
    dueTitle: "Takdang petsa ng pagsasauli", dueInvalid: "Ilagay ang tamang start date + araw", rule: "Tuntunin: late return = -5 trust score/araw (max -50).", handoffResult: "Paraan ng pag-abot",
    agreeTitle: "Sumasang-ayon ako sa HiramBayan Borrowing Agreement",
    agreeText: "Gagamitin ko ito para sa nakasaad na layunin, iingatan, at ibabalik sa o bago ang takdang petsa. Ang late na pagsasauli o maling paggamit ay maaaring magbawas ng trust score at maitala. Kapag hindi naibalik o overdue ang gamit, maaaring maharap ang user sa mga legal na usapin.",
    submit: "Ipadala ang hiling na hiramin", sending: "Ipinapadala...",
    errLogin: "Mag-log in o gumawa muna ng account.", errTool: "Kailangan ang Tool ID.", errDays: "Ang araw ng hiram ay 1 hanggang 30.", errUse: "Pakilagay kung para saan mo gagamitin ang gamit.", errHandoff: "Pakilagay ang note sa pag-abot (lugar/oryas o detalye ng delivery).", errDeliveryPlan: "Pumili ng plano sa delivery.", errStart: "Ang start date ay dapat YYYY-MM-DD.", errDue: "Hindi makuha ang return due date.", errAgree: "Pumayag muna sa borrowing agreement bago ipadala.",
    sent: "Naipadala ang hiling na hiramin", netErr: "Network error. Suriin ang API at subukan ulit.",
  },
  bisaya: {
    eyebrow: "Hiram request", title: "Hulam nga klaro ang sabot", subtitle: "Dali nga form: pila ka adlaw, para asa, ug kanus-a ibalik. One-tap agreement para patas.",
    needAcct: "Kinahanglan og account", needAcctHint: "Pag-log in o paghimo og account (alias/angga) para makapanghulam.", goAcct: "Adto sa Account",
    borrowingAs: "Nanghulam isip", owner: "Tag-iya", areaNotSet: "walay lugar", diffArea: "Lahi ang inyong lugar. Sabot una og luwas nga public meetup/return plan sa dili pa manghulam.",
    ownerNoArea: "Walay lugar ang tag-iya. Kumpirmaha ang meetup/return details sa dili pa manghulam.",
    toolId: "Tool ID", toolLocked: "Naka-lock kini nga item gikan sa listing. Dili mabag-o ang Tool ID.", toolMissing: "Ablihi ang item sa home feed ug i-tap ang Hiramin para makasugod og request.", pickFromFeed: "Tan-awa ang mga item", start: "Petsa sa pagsugod (YYYY-MM-DD)", days: "Pila ka adlaw?", use: "Para asa nimo gamiton?", usePh: "pananglitan Pagtaod og shelf sa balay",
    dueTitle: "Takdang petsa sa pagbalik", dueInvalid: "Ibutang ang sakto nga start date + adlaw", rule: "Lagda: late return = -5 trust score/adlaw (max -50).", handoffResult: "Paagi sa pag-abot",
    agreeTitle: "Mouyon ko sa HiramBayan Borrowing Agreement",
    agreeText: "Gamiton nako kini para sa giingon nga tuyo, atimanon, ug ibalik sa o sa dili pa ang takdang petsa. Ang ulahi nga pagbalik o sayop nga paggamit mahimong makapakunhod sa trust score ug ma-record. Kon dili mabalik o overdue ang gamit, mahimong atubangon sa user ang legal nga mga butang.",
    submit: "Ipadala ang hiram request", sending: "Gipadala...",
    errLogin: "Pag-log in o paghimo una og account.", errTool: "Kinahanglan ang Tool ID.", errDays: "Ang adlaw sa hulam kinahanglan 1 hangtod 30.", errUse: "Palihog isuwat kung para asa nimo gamiton ang gamit.", errHandoff: "Palihog ibutang ang note sa pag-abot (lugar/oryas o detalye sa delivery).", errDeliveryPlan: "Pili og plano sa delivery.", errStart: "Ang start date kinahanglan YYYY-MM-DD.", errDue: "Dili makuha ang return due date.", errAgree: "Mouyon una sa borrowing agreement sa dili pa ipadala.",
    sent: "Naipadala ang hiram request", netErr: "Network error. Susiha ang API ug sulayi pag-usab.",
  },
  english: {
    eyebrow: "Hiram request", title: "Borrow with clear terms", subtitle: "Quick form: how long, what for, return date. One-tap agreement keeps it fair.",
    needAcct: "Account needed", needAcctHint: "Log in or create an account (alias/nickname) to borrow.", goAcct: "Go to Account",
    borrowingAs: "Borrowing as", owner: "Owner", areaNotSet: "area not set", diffArea: "Different area from yours. Agree on a safe public meetup/return plan before borrowing.",
    ownerNoArea: "Owner area not set. Confirm meetup/return details before borrowing.",
    toolId: "Tool ID", toolLocked: "This item is locked from the listing. The Tool ID can't be changed.", toolMissing: "Open an item from the home feed and tap Borrow to start a request.", pickFromFeed: "Browse items", start: "Start date (YYYY-MM-DD)", days: "How long? (days)", use: "What will you use it for?", usePh: "e.g. Installing a shelf at home",
    dueTitle: "Return due date", dueInvalid: "Enter valid start date + days", rule: "Rule: late return = -5 trust score/day (max -50).", handoffResult: "Handoff",
    agreeTitle: "I agree to the HiramBayan Borrowing Agreement",
    agreeText: "I will use it for the stated purpose, care for it, and return it on or before the due date. Late return or misuse may deduct trust score and be recorded. If the item is not returned or is overdue, the user may be subjected to legal matters.",
    submit: "Submit borrow request", sending: "Sending...",
    errLogin: "Please log in / create an account first.", errTool: "Tool ID is required.", errDays: "Borrow days must be 1 to 30.", errUse: "Please enter what you'll use the tool for.", errHandoff: "Please add a handoff note (place/time or delivery details).", errDeliveryPlan: "Please choose a delivery plan.", errStart: "Start date must be YYYY-MM-DD.", errDue: "Return due date could not be computed.", errAgree: "Please agree to the borrowing agreement before submitting.",
    sent: "Borrow request sent", netErr: "Network error. Check API and try again.",
  },
};

function toIsoDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function addDays(dateStr: string, days: number): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

export default function BorrowScreen() {
  const { auth, authFetch } = useAuth();
  const router = useRouter();
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const params = useLocalSearchParams<{ toolId?: string }>();
  const lockedToolId = typeof params.toolId === "string" ? params.toolId.trim() : "";
  const [lang] = useState<Lang>(() => readSavedLang());
  const t = COPY[lang];
  const handoffCopy = HANDOFF_COPY[lang];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [startDate, setStartDate] = useState(toIsoDateInput(tomorrow));
  const [borrowDays, setBorrowDays] = useState("3");
  const [intendedUse, setIntendedUse] = useState("");
  const [handoffMethod, setHandoffMethod] = useState<HandoffMethod>("MEETUP");
  const [deliveryPlan, setDeliveryPlan] = useState<DeliveryPlan | null>(null);
  const [handoffNote, setHandoffNote] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [toolInfo, setToolInfo] = useState<{ title?: string; owner?: { name?: string; area?: string | null } } | null>(null);

  useEffect(() => {
    const id = lockedToolId;
    let alive = true;
    void (async () => {
      await Promise.resolve();
      if (!alive) return;
      if (!id) { setToolInfo(null); return; }
      try {
        const res = await fetch(`${API_BASE_URL}/tools/${encodeURIComponent(id)}`);
        const data = (await res.json()) as { tool?: { title?: string; owner?: { name?: string; area?: string | null } } };
        if (alive) setToolInfo(res.ok ? (data.tool ?? null) : null);
      } catch { if (alive) setToolInfo(null); }
    })();
    return () => { alive = false; };
  }, [lockedToolId]);

  const daysNum = Number.parseInt(borrowDays, 10);
  const returnDue = useMemo(() => {
    if (!Number.isFinite(daysNum) || daysNum < 1) return null;
    return addDays(startDate, daysNum);
  }, [startDate, daysNum]);

  function chooseHandoffMethod(method: HandoffMethod) {
    if (method !== "DELIVERY") setDeliveryPlan(null);
    setHandoffMethod(method);
  }

  async function submit() {
    setResult(null);
    if (!auth) return setResult(t.errLogin);
    if (!lockedToolId) return setResult(t.errTool);
    if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 30) return setResult(t.errDays);
    if (intendedUse.trim().length < 3) return setResult(t.errUse);
    const cleanHandoffNote = handoffNote.trim();
    if (cleanHandoffNote.length < 3) return setResult(t.errHandoff);
    if (handoffMethod === "DELIVERY" && !deliveryPlan) return setResult(t.errDeliveryPlan);
    const start = addDays(startDate, 0);
    if (!start) return setResult(t.errStart);
    if (!returnDue) return setResult(t.errDue);
    if (!agreed) return setResult(t.errAgree);

    setSubmitting(true);
    try {
      const res = await authFetch("/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolId: lockedToolId,
          startDate: start.toISOString(),
          borrowDays: daysNum,
          intendedUse: intendedUse.trim(),
          handoffMethod,
          ...(handoffMethod === "DELIVERY" && deliveryPlan ? { deliveryPlan } : {}),
          handoffNote: cleanHandoffNote,
          agreementAccepted: true,
          agreementVersion: "v1",
          language: lang,
        }),
      });
      const data = (await res.json()) as BookingResponse;
      if (!res.ok || !data.booking) {
        setResult(`Error: ${data.error?.message ?? data.error?.code ?? "Request failed"}`);
        return;
      }
      const due = new Date(data.booking.returnDueAt).toISOString().slice(0, 10);
      router.replace({
        pathname: "/borrow-success",
        params: {
          id: data.booking.id,
          status: data.booking.status,
          due,
          item: toolInfo?.title ?? "",
          handoff: handoffCopy.options[handoffMethod].label,
          ...(handoffMethod === "DELIVERY" && deliveryPlan ? { deliveryPlan: handoffCopy.deliveryPlans[deliveryPlan] } : {}),
        },
      });
    } catch {
      setResult(t.netErr);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t.eyebrow}</Text>
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
        </View>

        {!auth ? (
          <View style={styles.card}>
            <Text style={styles.label}>{t.needAcct}</Text>
            <Text style={styles.hint}>{t.needAcctHint}</Text>
            <Link href="/account" asChild><HoverPressable style={styles.button}><Text style={styles.buttonText}>{t.goAcct}</Text></HoverPressable></Link>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.hint}>{t.borrowingAs}: {auth.user.name} (Trust: <TrustScoreText score={auth.user.trustScore ?? 100} />)</Text>
            {toolInfo ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>{toolInfo.title ?? "Item"}</Text>
                <Text style={styles.noteText}>{t.owner}: {toolInfo.owner?.name ?? "Neighbor"}{toolInfo.owner?.area ? ` • ${toolInfo.owner.area}` : ` • ${t.areaNotSet}`}</Text>
                {auth?.user?.area && toolInfo.owner?.area && auth.user.area.trim().toLowerCase() !== toolInfo.owner.area.trim().toLowerCase() ? (
                  <Text style={styles.warnText}>{t.diffArea}</Text>
                ) : null}
                {!toolInfo.owner?.area ? <Text style={styles.warnText}>{t.ownerNoArea}</Text> : null}
              </View>
            ) : null}
            <Text style={styles.label}>{t.toolId}</Text>
            {lockedToolId ? (
              <>
                <View style={styles.readonlyBox}>
                  <Text style={styles.readonlyValue} selectable>{lockedToolId}</Text>
                </View>
                <Text style={styles.hint}>{t.toolLocked}</Text>
              </>
            ) : (
              <View style={styles.noteBox}>
                <Text style={styles.noteText}>{t.toolMissing}</Text>
                <Link href="/" asChild><HoverPressable style={styles.pickBtn}><Text style={styles.pickBtnText}>{t.pickFromFeed}</Text></HoverPressable></Link>
              </View>
            )}
            <Text style={styles.label}>{t.start}</Text>
            <TextInput style={styles.input} value={startDate} onChangeText={setStartDate} placeholder="2026-12-22" autoCapitalize="none" />
            <Text style={styles.label}>{t.days}</Text>
            <TextInput style={styles.input} value={borrowDays} onChangeText={setBorrowDays} placeholder="3" keyboardType="number-pad" />
            <Text style={styles.label}>{t.use}</Text>
            <TextInput style={[styles.input, styles.multiline]} value={intendedUse} onChangeText={setIntendedUse} placeholder={t.usePh} multiline />

            <Text style={styles.label}>{handoffCopy.title}</Text>
            <View style={styles.handoffRow}>
              {HANDOFF_METHODS.map((method) => (
                <HoverPressable
                  key={method}
                  onPress={() => chooseHandoffMethod(method)}
                  style={[styles.handoffChip, handoffMethod === method && styles.handoffChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: handoffMethod === method }}
                >
                  <Text style={[styles.handoffChipText, handoffMethod === method && styles.handoffChipTextActive]}>{handoffCopy.options[method].label}</Text>
                </HoverPressable>
              ))}
            </View>
            <Text style={styles.hint}>{handoffCopy.options[handoffMethod].hint}</Text>
            {handoffMethod === "DELIVERY" ? (
              <>
                <Text style={styles.label}>{handoffCopy.deliveryPlanLabel}</Text>
                <View style={styles.handoffRow}>
                  {DELIVERY_PLANS.map((plan) => (
                    <HoverPressable
                      key={plan}
                      onPress={() => setDeliveryPlan(plan)}
                      style={[styles.quickChip, deliveryPlan === plan && styles.quickChipActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: deliveryPlan === plan }}
                    >
                      <Text style={[styles.quickChipText, deliveryPlan === plan && styles.quickChipTextActive]}>{handoffCopy.deliveryPlans[plan]}</Text>
                    </HoverPressable>
                  ))}
                </View>
                <View style={styles.deliveryBox}>
                  <Text style={styles.noteTitle}>{toolInfo?.title ?? "Item"}</Text>
                  <Text style={styles.noteText}>
                    {handoffCopy.deliveryFrom}: {toolInfo?.owner?.name ?? "Owner"}{toolInfo?.owner?.area ? ` · ${toolInfo.owner.area}` : ` · ${t.areaNotSet}`}
                  </Text>
                  <Text style={styles.noteText}>{handoffCopy.deliveryAskFor}: {toolInfo?.owner?.name ?? "the owner"}</Text>
                  <Text style={styles.deliveryHelp}>
                    {deliveryPlan ? handoffCopy.deliveryHelp[deliveryPlan] : handoffCopy.deliveryPrompt}
                  </Text>
                  <Text style={styles.hint}>{handoffCopy.deliveryMessageHint}</Text>
                </View>
              </>
            ) : null}
            <Text style={styles.label}>{handoffCopy.noteLabel}</Text>
            <TextInput style={styles.input} value={handoffNote} onChangeText={setHandoffNote} placeholder={handoffCopy.notePh[handoffMethod]} maxLength={200} />

            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>{t.dueTitle}</Text>
              <Text style={styles.summaryValue}>{returnDue ? returnDue.toISOString().slice(0, 10) : t.dueInvalid}</Text>
              <Text style={styles.summaryHint}>{t.rule}</Text>
            </View>

            <HoverPressable style={styles.agreeRow} onPress={() => setAgreed((v) => !v)}>
              <View style={[styles.checkbox, agreed && styles.checkboxChecked]}><Text style={styles.checkboxMark}>{agreed ? "✓" : ""}</Text></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.agreeTitle}>{t.agreeTitle}</Text>
                <Text style={styles.agreeText}>{t.agreeText}</Text>
              </View>
            </HoverPressable>

            <HoverPressable style={[styles.button, (submitting || !agreed) && styles.buttonDisabled]} onPress={() => void submit()} disabled={submitting}>
              <Text style={styles.buttonText}>{submitting ? t.sending : t.submit}</Text>
            </HoverPressable>
            {result ? <Text style={styles.result}>{result}</Text> : null}
          </View>
        )}
        <Text style={styles.footerHint}>API: {API_BASE_URL}</Text>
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
  title: { color: "#FFFDF7", fontSize: 30, fontWeight: "900", lineHeight: 36 },
  subtitle: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  label: { fontSize: 13, fontWeight: "700", color: "#5B3A1A" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C" },
  readonlyBox: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#F4EBDD" },
  readonlyValue: { fontSize: 13, color: "#5A4A3A", fontWeight: "700" },
  pickBtn: { alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginTop: 2 },
  pickBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  handoffRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  handoffChip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8" },
  handoffChipActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  handoffChipText: { color: "#5B3A1A", fontWeight: "700", fontSize: 12 },
  handoffChipTextActive: { color: "#FFFDF7" },
  quickChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8", maxWidth: "100%" },
  quickChipActive: { backgroundColor: "#E7F2EA", borderColor: "#1E5B3F" },
  quickChipText: { color: "#5B3A1A", fontWeight: "600", fontSize: 12, lineHeight: 17 },
  quickChipTextActive: { color: "#1E5B3F", fontWeight: "800" },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  summary: { backgroundColor: "#FFF1D6", borderRadius: 12, padding: 12, gap: 4 },
  summaryTitle: { fontSize: 12, fontWeight: "800", color: "#6A4A1E", textTransform: "uppercase" },
  summaryValue: { fontSize: 18, fontWeight: "800", color: "#2D241C" },
  summaryHint: { fontSize: 12, lineHeight: 18, color: "#6A5A45" },
  agreeRow: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 6 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: "#1E5B3F", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFDF7" },
  checkboxChecked: { backgroundColor: "#1E5B3F" },
  checkboxMark: { color: "#FFFDF7", fontWeight: "900" },
  agreeTitle: { fontSize: 13, fontWeight: "800", color: "#2D241C" },
  agreeText: { fontSize: 12, lineHeight: 18, color: "#5A4A3A" },
  button: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#3D2A10", fontWeight: "800", fontSize: 15 },
  result: { fontSize: 13, lineHeight: 19, color: "#2D241C" },
  hint: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  noteBox: { backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#ECDDC2", borderRadius: 12, padding: 12, gap: 4 },
  deliveryBox: { backgroundColor: "#F4F8F4", borderWidth: 1, borderColor: "#CFE3D6", borderRadius: 12, padding: 12, gap: 4 },
  deliveryHelp: { fontSize: 12, color: "#2D3A2F", lineHeight: 18, fontWeight: "700" },
  noteTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  noteText: { fontSize: 12, color: "#5A4A3A" },
  warnText: { fontSize: 12, color: "#A14A1A", lineHeight: 18, fontWeight: "700" },
  footerHint: { fontSize: 11, color: "#8A7A6A", textAlign: "center" },
});
