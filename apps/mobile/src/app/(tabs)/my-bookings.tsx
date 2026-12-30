import { useCallback, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { useAuth } from "../../lib/auth";
import { HoverPressable } from "../../components/HoverPressable";
import { TrustScoreText } from "../../components/TrustScoreText";
import { ScrollTopButton, useScrollToTop } from "../../components/ScrollToTop";
import { useLang, type Lang } from "../../lib/lang";

type Booking = {
  id: string; status: string; borrowDays: number; intendedUse: string; startDate: string; returnDueAt: string; trustPenalty?: number;
  handoffMethod?: string; deliveryPlan?: string | null; handoffNote?: string | null;
  tool: { id: string; title: string; category: string; ownerId?: string; owner?: { id: string; name: string; area?: string | null } };
  borrowerId?: string;
  borrower?: { id: string; name: string; trustScore: number; area?: string | null; provenReports?: number };
};

type Steps = {
  bPending: string;
  bApprovedBorrowerCourier: string;
  bApprovedOwnerDelivery: string;
  bApprovedMeetHalfway: string;
  bApprovedPickup: string;
  bApprovedDelivery: string;
  bApprovedMeet: string;
  bInTransit: string;
  bPickedUpBorrowerCourier: (due: string) => string;
  bPickedUpOwnerDelivery: (due: string) => string;
  bPickedUpMeetHalfway: (due: string) => string;
  bPickedUpPickup: (due: string) => string;
  bPickedUpDelivery: (due: string) => string;
  bPickedUpDefault: (due: string) => string;
  bReturning: string;
  bOverdue: string;
  bReturned: string;
  oPending: string;
  oApprovedBorrowerCourier: string;
  oApprovedOwnerDelivery: string;
  oApprovedMeetHalfway: string;
  oApprovedPickup: string;
  oApprovedDelivery: string;
  oApprovedMeet: string;
  oInTransit: string;
  oPickedUp: string;
  oReturning: string;
  oOverdue: string;
  oReturned: string;
};

type Copy = {
  title: string;
  eyebrow: string;
  heroSub: string;
  signInBody: string;
  goAccount: string;
  msgUpdated: string;
  msgActionFailed: string;
  msgNetworkError: string;
  myRequests: string;
  noRequests: string;
  incomingRequests: string;
  noIncoming: string;
  dayUnit: string;
  due: string;
  useLabel: string;
  ownerLabel: string;
  borrowerLabel: string;
  trustLabel: string;
  provenReports: (n: number) => string;
  lowTrust: string;
  nextStep: string;
  returnedPenalty: (penalty: number) => string;
  returnedOkBorrower: string;
  returnedOkOwner: string;
  trustPenalty: (penalty: number) => string;
  messageOwner: string;
  messageBorrower: string;
  cancel: string;
  confirmReceived: string;
  markReturnSent: string;
  markReturnHanded: string;
  report: string;
  approve: string;
  decline: string;
  markHandedToCourier: string;
  markHandedOver: string;
  confirmReturnReceived: string;
  handoff: string;
  plan: string;
  note: string;
  handoffLabels: Record<string, string>;
  deliveryPlanLabels: Record<string, string>;
  statusLabels: Record<string, string>;
  steps: Steps;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    title: "My Bookings",
    eyebrow: "Status ng hiram",
    heroSub: "I-track ang requests mo at i-manage ang incoming hiram. Mabilis na action, malinaw na status.",
    signInBody: "Mag-log in para makita ang hiram requests mo.",
    goAccount: "Pumunta sa Account",
    msgUpdated: "Na-update.",
    msgActionFailed: "Hindi natuloy ang action",
    msgNetworkError: "May network error.",
    myRequests: "My requests (borrower)",
    noRequests: "Wala pang requests.",
    incomingRequests: "Incoming requests (owner)",
    noIncoming: "Wala pang incoming requests.",
    dayUnit: "araw",
    due: "due",
    useLabel: "Gagamitin",
    ownerLabel: "Owner",
    borrowerLabel: "borrower",
    trustLabel: "Trust",
    provenReports: (n) => `Proven reports: ${n} (resolved)`,
    lowTrust: "Mababa ang trust score - tingnan mabuti bago i-approve.",
    nextStep: "Next step",
    returnedPenalty: (p) => `Naibalik. May penalty sa late return (-${p} trust).`,
    returnedOkBorrower: "Naibalik nang maayos. Salamat sa maayos na pagbalik!",
    returnedOkOwner: "Naibalik nang maayos.",
    trustPenalty: (p) => `Trust penalty: -${p}`,
    messageOwner: "I-message ang owner",
    messageBorrower: "I-message ang borrower",
    cancel: "Cancel",
    confirmReceived: "Kumpirmahin natanggap ang item",
    markReturnSent: "Mark as naipadala ang return",
    markReturnHanded: "Mark as naibigay ang return",
    report: "I-report",
    approve: "Approve",
    decline: "Decline",
    markHandedToCourier: "Mark as naibigay sa courier",
    markHandedOver: "Mark as naibigay na",
    confirmReturnReceived: "Kumpirmahin natanggap ang return",
    handoff: "Handoff",
    plan: "Plan",
    note: "Note",
    handoffLabels: {
      MEETUP: "Meet up",
      PICKUP: "Pick up sa owner",
      DELIVERY: "Delivery",
    },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; usap sa fee",
      MEET_HALFWAY: "Meet halfway; sagot ng borrower ang pamasahe",
    },
    statusLabels: {
      PENDING: "Pending",
      APPROVED: "Approved",
      DECLINED: "Declined",
      CANCELLED: "Cancelled",
      IN_TRANSIT: "Padating",
      PICKED_UP: "Nakuha na",
      RETURNING: "Ibinabalik",
      RETURNED: "Naibalik",
      OVERDUE: "Overdue",
    },
    steps: {
      bPending: "Hinihintay ang approval ng owner sa request mo.",
      bApprovedBorrowerCourier: "I-message muna ang owner para makuha ang exact pickup address, sino ang hahanapin ng courier, at pickup time. Tapos mag-book ng Lalamove/J&T at i-confirm dito kapag dumating.",
      bApprovedOwnerDelivery: "Inaayos ng owner ang delivery. Kapag na-mark na niyang naibigay sa courier ang item, i-confirm dito kapag dumating.",
      bApprovedMeetHalfway: "Mag-meet halfway sa owner, tapos i-confirm na natanggap mo ang item.",
      bApprovedPickup: "Kunin ang item sa place ng owner, tapos i-confirm na natanggap mo.",
      bApprovedDelivery: "Pag-usapan ng owner ang handoff ng item, tapos i-confirm na natanggap mo.",
      bApprovedMeet: "Magkita sa napag-usapang lugar, tapos i-confirm na natanggap mo ang item.",
      bInTransit: "Papadating na ang item. I-confirm kapag dumating.",
      bPickedUpBorrowerCourier: (due) => `Ibalik hanggang ${due}: mag-book ng courier para ipadala pabalik, tapos i-mark na naipadala ang return.`,
      bPickedUpOwnerDelivery: (due) => `Ibalik hanggang ${due}: ayusin sa owner ang return handoff, tapos i-mark na naibigay na.`,
      bPickedUpMeetHalfway: (due) => `Ibalik hanggang ${due}: mag-meet halfway sa owner, tapos i-mark na naibigay na ang return.`,
      bPickedUpPickup: (due) => `Ibalik hanggang ${due} sa place ng owner, tapos i-mark na naibigay na ang return.`,
      bPickedUpDelivery: (due) => `Ibalik hanggang ${due} gamit ang napag-usapang return handoff, tapos i-mark na naibigay na.`,
      bPickedUpDefault: (due) => `Ibalik hanggang ${due} sa napag-usapang lugar, tapos i-mark na naibigay na ang return.`,
      bReturning: "Na-mark mo na naipadala/naibigay ang return. Hintayin ang owner na i-confirm na natanggap na niya.",
      bOverdue: "Overdue na ang return. Ibalik agad ang item, tapos i-mark na naipadala/naibigay.",
      bReturned: "Confirmed ang return. Kung may damage o may nangyaring mali, pwede ka pa mag-file ng report sa baba.",
      oPending: "Tingnan ang request. I-approve para magsimula ang handoff.",
      oApprovedBorrowerCourier: "I-message ang borrower para ibigay ang exact pickup address, sino ang hahanapin ng courier, at pickup time. Kapag nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedOwnerDelivery: "I-ayos ang delivery kasama ang borrower. Kapag nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedMeetHalfway: "Mag-meet halfway sa borrower, tapos i-mark na naibigay ang item.",
      oApprovedPickup: "Kukunin ng borrower ang item sa place mo. I-mark na naibigay kapag nakuha na niya.",
      oApprovedDelivery: "I-ayos ang handoff ng item kasama ang borrower, tapos i-mark na naibigay.",
      oApprovedMeet: "Magkita sa napag-usapang lugar, tapos i-mark na naibigay ang item.",
      oInTransit: "Papadating na ang item. Hintayin ang borrower na i-confirm na natanggap na.",
      oPickedUp: "Nasa borrower na ang item. I-confirm ang return kapag naibalik na sa iyo.",
      oReturning: "Na-mark ng borrower na naipadala/naibigay ang return. I-confirm ang return kapag natanggap mo na ang item.",
      oOverdue: "Overdue na ang return. I-follow up ang borrower, tapos i-confirm ang return kapag natanggap mo na ang item.",
      oReturned: "Confirmed ang return. Pwede ka pa mag-report ng damage o ibang problema sa baba.",
    },
  },
  tagalog: {
    title: "Mga Booking Ko",
    eyebrow: "Status ng hiram",
    heroSub: "I-track ang mga request mo at i-manage ang papasok na hiram. Mabilis na aksyon, malinaw na status.",
    signInBody: "Mag-log in para makita ang mga hiram request mo.",
    goAccount: "Pumunta sa Account",
    msgUpdated: "Na-update.",
    msgActionFailed: "Hindi natuloy ang action",
    msgNetworkError: "May network error.",
    myRequests: "Mga request ko (borrower)",
    noRequests: "Wala pang request.",
    incomingRequests: "Papasok na requests (owner)",
    noIncoming: "Wala pang papasok na request.",
    dayUnit: "araw",
    due: "due",
    useLabel: "Gagamitin",
    ownerLabel: "Owner",
    borrowerLabel: "borrower",
    trustLabel: "Trust",
    provenReports: (n) => `Proven reports: ${n} (na-resolve)`,
    lowTrust: "Mababa ang trust score - suriin mabuti bago mag-approve.",
    nextStep: "Susunod na hakbang",
    returnedPenalty: (p) => `Naibalik. May penalty sa late return (-${p} trust).`,
    returnedOkBorrower: "Matagumpay na naibalik. Salamat sa maayos na pagbabalik!",
    returnedOkOwner: "Matagumpay na naibalik.",
    trustPenalty: (p) => `Trust penalty: -${p}`,
    messageOwner: "I-message ang owner",
    messageBorrower: "I-message ang borrower",
    cancel: "Kanselahin",
    confirmReceived: "Kumpirmahing natanggap ang item",
    markReturnSent: "Markahang naipadala ang return",
    markReturnHanded: "Markahang naibigay ang return",
    report: "I-report",
    approve: "I-approve",
    decline: "Tanggihan",
    markHandedToCourier: "Markahang naibigay sa courier",
    markHandedOver: "Markahang naibigay na",
    confirmReturnReceived: "Kumpirmahing natanggap ang return",
    handoff: "Handoff",
    plan: "Plan",
    note: "Note",
    handoffLabels: {
      MEETUP: "Magkita",
      PICKUP: "Pick up sa owner",
      DELIVERY: "Delivery",
    },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at siya ang magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; mag-usap sa fee",
      MEET_HALFWAY: "Magkita sa gitna; sagot ng borrower ang pamasahe",
    },
    statusLabels: {
      PENDING: "Naghihintay",
      APPROVED: "Aprubado",
      DECLINED: "Tinanggihan",
      CANCELLED: "Kinansela",
      IN_TRANSIT: "Padating",
      PICKED_UP: "Nakuha na",
      RETURNING: "Ibinabalik",
      RETURNED: "Naibalik",
      OVERDUE: "Lampas na",
    },
    steps: {
      bPending: "Hinihintay ang pag-apruba ng owner sa request mo.",
      bApprovedBorrowerCourier: "I-message muna ang owner para makuha ang eksaktong pickup address, kung sino ang hahanapin ng courier, at oras ng pickup. Pagkatapos ay mag-book ng Lalamove/J&T at kumpirmahin dito kapag dumating.",
      bApprovedOwnerDelivery: "Inaayos ng owner ang delivery. Kapag na-mark na niyang naibigay sa courier ang item, kumpirmahin dito kapag dumating.",
      bApprovedMeetHalfway: "Magkita sa gitna kasama ang owner, pagkatapos ay kumpirmahing natanggap mo ang item.",
      bApprovedPickup: "Kunin ang item sa lugar ng owner, pagkatapos ay kumpirmahing natanggap mo.",
      bApprovedDelivery: "Pag-usapan ng owner ang pagbibigay ng item, pagkatapos ay kumpirmahing natanggap mo.",
      bApprovedMeet: "Magkita sa napagkasunduang lugar, pagkatapos ay kumpirmahing natanggap mo ang item.",
      bInTransit: "Papdating na ang item. Kumpirmahin kapag dumating.",
      bPickedUpBorrowerCourier: (due) => `Ibalik hanggang ${due}: mag-book ng courier para ipadala pabalik, pagkatapos ay i-mark na naipadala ang return.`,
      bPickedUpOwnerDelivery: (due) => `Ibalik hanggang ${due}: ayusin sa owner ang pagbabalik, pagkatapos ay i-mark na naibigay na.`,
      bPickedUpMeetHalfway: (due) => `Ibalik hanggang ${due}: magkita sa gitna kasama ang owner, pagkatapos ay i-mark na naibigay na ang return.`,
      bPickedUpPickup: (due) => `Ibalik hanggang ${due} sa lugar ng owner, pagkatapos ay i-mark na naibigay na ang return.`,
      bPickedUpDelivery: (due) => `Ibalik hanggang ${due} gamit ang napagkasunduang paraan ng pagbabalik, pagkatapos ay i-mark na naibigay na.`,
      bPickedUpDefault: (due) => `Ibalik hanggang ${due} sa napagkasunduang lugar, pagkatapos ay i-mark na naibigay na ang return.`,
      bReturning: "Na-mark mo na naipadala/naibigay ang return. Hintayin ang owner na kumpirmahing natanggap na niya.",
      bOverdue: "Lampas na ang oras ng pagbabalik. Ibalik agad ang item, pagkatapos ay i-mark na naipadala/naibigay.",
      bReturned: "Kumpirmado na ang pagbabalik. Kung may damage o may nangyaring mali, pwede ka pa ring mag-file ng report sa ibaba.",
      oPending: "Suriin ang request. I-approve para magsimula ang pagbibigay.",
      oApprovedBorrowerCourier: "I-message ang borrower para ibigay ang eksaktong pickup address, kung sino ang hahanapin ng courier, at oras ng pickup. Kapag nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedOwnerDelivery: "I-ayos ang delivery kasama ang borrower. Kapag nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedMeetHalfway: "Magkita sa gitna kasama ang borrower, pagkatapos ay i-mark na naibigay ang item.",
      oApprovedPickup: "Kukunin ng borrower ang item sa lugar mo. I-mark na naibigay kapag nakuha na niya.",
      oApprovedDelivery: "I-ayos ang pagbibigay ng item kasama ang borrower, pagkatapos ay i-mark na naibigay.",
      oApprovedMeet: "Magkita sa napagkasunduang lugar, pagkatapos ay i-mark na naibigay ang item.",
      oInTransit: "Papdating na ang item. Hintayin ang borrower na kumpirmahing natanggap na.",
      oPickedUp: "Nasa borrower na ang item. Kumpirmahin ang pagbabalik kapag naibalik na sa iyo.",
      oReturning: "Na-mark ng borrower na naipadala/naibigay ang return. Kumpirmahin ang pagbabalik kapag natanggap mo na ang item.",
      oOverdue: "Lampas na ang oras ng pagbabalik. I-follow up ang borrower, pagkatapos ay kumpirmahin ang pagbabalik kapag natanggap mo na ang item.",
      oReturned: "Kumpirmado na ang pagbabalik. Pwede ka pa ring mag-report ng damage o ibang problema sa ibaba.",
    },
  },
  bisaya: {
    title: "Akong mga Booking",
    eyebrow: "Status sa hulam",
    heroSub: "I-track ang imong mga request ug i-manage ang moabot nga hulam. Paspas nga aksyon, klaro nga status.",
    signInBody: "Mag-log in para makita ang imong mga hulam request.",
    goAccount: "Adto sa Account",
    msgUpdated: "Na-update.",
    msgActionFailed: "Wala natuloy ang action",
    msgNetworkError: "Naay network error.",
    myRequests: "Akong mga request (borrower)",
    noRequests: "Wala pay request.",
    incomingRequests: "Moabot nga requests (owner)",
    noIncoming: "Wala pay moabot nga request.",
    dayUnit: "adlaw",
    due: "due",
    useLabel: "Gamiton",
    ownerLabel: "Owner",
    borrowerLabel: "borrower",
    trustLabel: "Trust",
    provenReports: (n) => `Proven reports: ${n} (na-resolve)`,
    lowTrust: "Mubo ang trust score - tan-awa maayo bago i-approve.",
    nextStep: "Sunod nga step",
    returnedPenalty: (p) => `Nauli na. Naay penalty sa late return (-${p} trust).`,
    returnedOkBorrower: "Malampuson nga nauli. Salamat sa maayos nga pag-uli!",
    returnedOkOwner: "Malampuson nga nauli.",
    trustPenalty: (p) => `Trust penalty: -${p}`,
    messageOwner: "I-message ang owner",
    messageBorrower: "I-message ang borrower",
    cancel: "Kansela",
    confirmReceived: "Kumpirmaha nga nadawat ang item",
    markReturnSent: "Markahi nga napadala na ang return",
    markReturnHanded: "Markahi nga nahatag na ang return",
    report: "I-report",
    approve: "I-approve",
    decline: "Balibari",
    markHandedToCourier: "Markahi nga nahatag sa courier",
    markHandedOver: "Markahi nga nahatag na",
    confirmReturnReceived: "Kumpirmaha nga nadawat ang return",
    handoff: "Handoff",
    plan: "Plan",
    note: "Note",
    handoffLabels: {
      MEETUP: "Magkita",
      PICKUP: "Pick up sa owner",
      DELIVERY: "Delivery",
    },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book og courier ug siya ang mobayad",
      OWNER_DELIVERY: "Owner ang mo-arrange sa delivery; magsabot sa fee",
      MEET_HALFWAY: "Magkita sa tunga; ang borrower ang mobayad sa plete",
    },
    statusLabels: {
      PENDING: "Nagpaabot",
      APPROVED: "Na-approve",
      DECLINED: "Gibalibaran",
      CANCELLED: "Gikansel",
      IN_TRANSIT: "Padulong",
      PICKED_UP: "Nakuha na",
      RETURNING: "Iuli na",
      RETURNED: "Nauli na",
      OVERDUE: "Lapas na",
    },
    steps: {
      bPending: "Nagpaabot sa approval sa owner sa imong request.",
      bApprovedBorrowerCourier: "I-message una ang owner para makuha ang eksaktong pickup address, kinsa ang pangitaon sa courier, ug oras sa pickup. Dayon mag-book og Lalamove/J&T ug kumpirmaha dinhi kung moabot na.",
      bApprovedOwnerDelivery: "Gi-arrange na sa owner ang delivery. Kung na-mark na niya nga nahatag sa courier ang item, kumpirmaha dinhi kung moabot na.",
      bApprovedMeetHalfway: "Magkita mo sa tunga sa owner, dayon kumpirmaha nga nadawat nimo ang item.",
      bApprovedPickup: "Kuhaa ang item sa balay sa owner, dayon kumpirmaha nga nadawat nimo.",
      bApprovedDelivery: "Sabota ang owner bahin sa paghatag sa item, dayon kumpirmaha nga nadawat nimo.",
      bApprovedMeet: "Magkita sa sabot nga lugar, dayon kumpirmaha nga nadawat nimo ang item.",
      bInTransit: "Padulong na ang item. Kumpirmaha kung moabot na.",
      bPickedUpBorrowerCourier: (due) => `Iuli hangtod ${due}: mag-book og courier para ipadala balik, dayon i-mark nga napadala na ang return.`,
      bPickedUpOwnerDelivery: (due) => `Iuli hangtod ${due}: sabota ang owner para sa pag-uli, dayon i-mark nga nahatag na.`,
      bPickedUpMeetHalfway: (due) => `Iuli hangtod ${due}: magkita mo sa tunga, dayon i-mark nga nahatag na ang return.`,
      bPickedUpPickup: (due) => `Iuli hangtod ${due} sa balay sa owner, dayon i-mark nga nahatag na ang return.`,
      bPickedUpDelivery: (due) => `Iuli hangtod ${due} gamit ang sabot nga paagi sa pag-uli, dayon i-mark nga nahatag na.`,
      bPickedUpDefault: (due) => `Iuli hangtod ${due} sa sabot nga lugar, dayon i-mark nga nahatag na ang return.`,
      bReturning: "Na-mark na nimo nga napadala/nahatag ang return. Huwata ang owner nga mukumpirma nga nadawat na niya.",
      bOverdue: "Lapas na ang oras sa pag-uli. Iuli dayon ang item, dayon i-mark nga napadala/nahatag na.",
      bReturned: "Nakumpirma na ang pag-uli. Kung na-damage ang item o naay laing problema, pwede ka pa mag-file og report sa ubos.",
      oPending: "Tan-awa ang request. I-approve para mosugod ang paghatag.",
      oApprovedBorrowerCourier: "I-message ang borrower para ihatag ang eksaktong pickup address, kinsa ang pangitaon sa courier, ug oras sa pickup. Kung naa na sa courier ang item, i-mark nga nahatag na sa courier.",
      oApprovedOwnerDelivery: "I-arrange ang delivery uban sa borrower. Kung naa na sa courier ang item, i-mark nga nahatag na sa courier.",
      oApprovedMeetHalfway: "Magkita mo sa tunga sa borrower, dayon i-mark nga nahatag na ang item.",
      oApprovedPickup: "Kuhaon sa borrower ang item sa imong balay. I-mark nga nahatag na kung nakuha na niya.",
      oApprovedDelivery: "I-arrange ang paghatag sa item uban sa borrower, dayon i-mark nga nahatag na.",
      oApprovedMeet: "Magkita sa sabot nga lugar, dayon i-mark nga nahatag na ang item.",
      oInTransit: "Padulong na ang item. Huwata ang borrower nga mukumpirma nga nadawat na.",
      oPickedUp: "Naa na sa borrower ang item. Kumpirmaha ang pag-uli kung nauli na nimo.",
      oReturning: "Gi-mark sa borrower nga napadala/nahatag ang return. Kumpirmaha ang pag-uli kung nadawat na nimo ang item.",
      oOverdue: "Lapas na ang oras sa pag-uli. I-follow up ang borrower, dayon kumpirmaha ang pag-uli kung nadawat na nimo ang item.",
      oReturned: "Nakumpirma na ang pag-uli. Pwede ka pa mag-report og damage o laing problema sa ubos.",
    },
  },
  ilocano: {
    title: "Dagiti Booking ko",
    eyebrow: "Status ti bulod",
    heroSub: "I-track dagiti request mo ken i-manage dagiti um-umay a bulod. Napardas nga aksion, klaro a status.",
    signInBody: "Mag-log in tapno makita dagiti bulod request mo.",
    goAccount: "Mapan iti Account",
    msgUpdated: "Na-update.",
    msgActionFailed: "Saan a natuloy ti action",
    msgNetworkError: "Adda network error.",
    myRequests: "Dagiti request ko (borrower)",
    noRequests: "Awan pay request.",
    incomingRequests: "Um-umay a requests (owner)",
    noIncoming: "Awan pay um-umay a request.",
    dayUnit: "aldaw",
    due: "due",
    useLabel: "Usaren",
    ownerLabel: "Owner",
    borrowerLabel: "borrower",
    trustLabel: "Trust",
    provenReports: (n) => `Proven reports: ${n} (na-resolve)`,
    lowTrust: "Nababa ti trust score - kitaen a naimbag bago i-approve.",
    nextStep: "Sumaruno a step",
    returnedPenalty: (p) => `Nasubli. Adda penalty ti late return (-${p} trust).`,
    returnedOkBorrower: "Nasayaat a nasubli. Salamat iti nasayaat a panagsubli!",
    returnedOkOwner: "Nasayaat a nasubli.",
    trustPenalty: (p) => `Penalty iti trust: -${p}`,
    messageOwner: "I-mensahe ti owner",
    messageBorrower: "I-mensahe ti borrower",
    cancel: "I-cancel",
    confirmReceived: "Kumpirmaren a naawat ti item",
    markReturnSent: "Markaan a naipatulod ti return",
    markReturnHanded: "Markaan a naited ti return",
    report: "I-report",
    approve: "I-approve",
    decline: "I-decline",
    markHandedToCourier: "Markaan a naited iti courier",
    markHandedOver: "Markaan a naited",
    confirmReturnReceived: "Kumpirmaren a naawat ti return",
    handoff: "Handoff",
    plan: "Plan",
    note: "Note",
    handoffLabels: {
      MEETUP: "Agkita",
      PICKUP: "Pick up iti owner",
      DELIVERY: "Delivery",
    },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Ti agbulod ti ag-book ti courier ken agbayad",
      OWNER_DELIVERY: "Ti owner ti mangasikaso ti delivery; agkasundua ti fee",
      MEET_HALFWAY: "Agkikita iti tengnga; ti agbulod ti agbayad ti plete",
    },
    statusLabels: {
      PENDING: "Agur-uray",
      APPROVED: "Na-approve",
      DECLINED: "Na-decline",
      CANCELLED: "Na-cancel",
      IN_TRANSIT: "Agpadpadaan",
      PICKED_UP: "Naala na",
      RETURNING: "Agsubli",
      RETURNED: "Nasubli",
      OVERDUE: "Nalabas ti oras",
    },
    steps: {
      bPending: "Agur-uray iti approval ti owner iti request mo.",
      bApprovedBorrowerCourier: "I-mensahe nga umuna ti owner tapno maala ti eksakto a pickup address, no sino ti saludsoden ti courier, ken ti pickup time. Kalpasanna ag-book ti Lalamove/J&T ket kumpirmaren ditoy no dumteng.",
      bApprovedOwnerDelivery: "Ti owner ti mangasikaso ti delivery. Kapag na-markan na a naited iti courier ti item, kumpirmaren ditoy no dumteng.",
      bApprovedMeetHalfway: "Agkikita iti tengnga ken ti owner, sa kumpirmaren a naawat mo ti item.",
      bApprovedPickup: "Alaen ti item iti lugar ti owner, sa kumpirmaren a naawat mo.",
      bApprovedDelivery: "Pagtungtungan ti owner ti handoff ti item, sa kumpirmaren a naawat mo.",
      bApprovedMeet: "Agkikita iti napagkasunduan a lugar, sa kumpirmaren a naawat mo ti item.",
      bInTransit: "Agpadpadaan ti item. Kumpirmaren no dumteng.",
      bPickedUpBorrowerCourier: (due) => `Isubli agingga ${due}: ag-book ti courier a mangipatulod a pabalik, sa markaan a naipatulod ti return.`,
      bPickedUpOwnerDelivery: (due) => `Isubli agingga ${due}: asikasuen ti owner ti panagsubli, sa markaan a naited.`,
      bPickedUpMeetHalfway: (due) => `Isubli agingga ${due}: agkikita iti tengnga, sa markaan a naited ti return.`,
      bPickedUpPickup: (due) => `Isubli agingga ${due} iti lugar ti owner, sa markaan a naited ti return.`,
      bPickedUpDelivery: (due) => `Isubli agingga ${due} babaen ti napagkasunduan a panagsubli, sa markaan a naited.`,
      bPickedUpDefault: (due) => `Isubli agingga ${due} iti napagkasunduan a lugar, sa markaan a naited ti return.`,
      bReturning: "Na-markan mon a naipatulod/naited ti return. Urayem ti owner a mangkumpirma a naawat nan.",
      bOverdue: "Nalabasen ti oras ti panagsubli. Isubli dagus ti item, sa markaan a naipatulod/naited.",
      bReturned: "Nakumpirma ti panagsubli. No nadadael ti item wenno adda rason a mali, mabalin pay ti ag-file ti report iti baba.",
      oPending: "Kitaen ti request. I-approve tapno mangrugi ti handoff.",
      oApprovedBorrowerCourier: "I-mensahe ti borrower tapno maited ti eksakto a pickup address, no sino ti saludsoden ti courier, ken ti pickup time. Kapag addan ti item iti courier, markaan a naited iti courier.",
      oApprovedOwnerDelivery: "Asikasuen ti delivery a kadua ti borrower. Kapag addan ti item iti courier, markaan a naited iti courier.",
      oApprovedMeetHalfway: "Agkikita iti tengnga a kadua ti borrower, sa markaan a naited ti item.",
      oApprovedPickup: "Alaen ti borrower ti item iti lugar mo. Markaan a naited kapag naala nan.",
      oApprovedDelivery: "Asikasuen ti handoff ti item a kadua ti borrower, sa markaan a naited.",
      oApprovedMeet: "Agkikita iti napagkasunduan a lugar, sa markaan a naited ti item.",
      oInTransit: "Agpadpadaan ti item. Urayem ti borrower a mangkumpirma a naawat nan.",
      oPickedUp: "Addan ti item iti borrower. Kumpirmaren ti panagsubli kapag naisubli nan kenka.",
      oReturning: "Na-markan ti borrower a naipatulod/naited ti return. Kumpirmaren ti panagsubli kapag naawat mon ti item.",
      oOverdue: "Nalabasen ti oras ti panagsubli. I-follow up ti borrower, sa kumpirmaren ti panagsubli kapag naawat mon ti item.",
      oReturned: "Nakumpirma ti panagsubli. Mabalin pay ti ag-report ti damage wenno sabali a problema iti baba.",
    },
  },
  english: {
    title: "My Bookings",
    eyebrow: "Hiram status",
    heroSub: "Track your requests and manage incoming hiram. Fast actions, clear status.",
    signInBody: "Log in to see your hiram requests.",
    goAccount: "Go to Account",
    msgUpdated: "Updated.",
    msgActionFailed: "Action failed",
    msgNetworkError: "Network error.",
    myRequests: "My requests (borrower)",
    noRequests: "No requests yet.",
    incomingRequests: "Incoming requests (owner)",
    noIncoming: "No incoming requests.",
    dayUnit: "day(s)",
    due: "due",
    useLabel: "Use",
    ownerLabel: "Owner",
    borrowerLabel: "borrower",
    trustLabel: "Trust",
    provenReports: (n) => `Proven reports: ${n} (resolved)`,
    lowTrust: "Low trust score - review carefully before approving.",
    nextStep: "Next step",
    returnedPenalty: (p) => `Returned. Late return penalty applied (-${p} trust).`,
    returnedOkBorrower: "Returned successfully. Salamat sa maayos na pagbalik!",
    returnedOkOwner: "Returned successfully.",
    trustPenalty: (p) => `Trust penalty: -${p}`,
    messageOwner: "Message owner",
    messageBorrower: "Message borrower",
    cancel: "Cancel",
    confirmReceived: "Confirm item received",
    markReturnSent: "Mark return sent",
    markReturnHanded: "Mark return handed over",
    report: "Report",
    approve: "Approve",
    decline: "Decline",
    markHandedToCourier: "Mark handed to courier",
    markHandedOver: "Mark handed over",
    confirmReturnReceived: "Confirm return received",
    handoff: "Handoff",
    plan: "Plan",
    note: "Note",
    handoffLabels: {
      MEETUP: "Meet up",
      PICKUP: "Pick up at owner",
      DELIVERY: "Delivery",
    },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower books courier and pays",
      OWNER_DELIVERY: "Owner arranges delivery; fee agreed",
      MEET_HALFWAY: "Meet halfway; borrower covers fare",
    },
    statusLabels: {
      PENDING: "Pending",
      APPROVED: "Approved",
      DECLINED: "Declined",
      CANCELLED: "Cancelled",
      IN_TRANSIT: "In transit",
      PICKED_UP: "Picked up",
      RETURNING: "Returning",
      RETURNED: "Returned",
      OVERDUE: "Overdue",
    },
    steps: {
      bPending: "Waiting for the owner to approve your request.",
      bApprovedBorrowerCourier: "Message the owner first to get the exact pickup address, who the courier should ask for, and the pickup time. Then book Lalamove/J&T and confirm receipt here when it arrives.",
      bApprovedOwnerDelivery: "The owner is arranging delivery. Once they mark the item as handed to the courier, confirm receipt here when it arrives.",
      bApprovedMeetHalfway: "Meet the owner halfway, then confirm you received the item.",
      bApprovedPickup: "Pick up the item from the owner's place, then confirm you received it.",
      bApprovedDelivery: "Coordinate the item handoff with the owner, then confirm you received it.",
      bApprovedMeet: "Meet the owner at the agreed place, then confirm you received the item.",
      bInTransit: "The item is on the way. Confirm receipt when it arrives.",
      bPickedUpBorrowerCourier: (due) => `Return it by ${due}: book a courier to send it back, then mark the return as sent.`,
      bPickedUpOwnerDelivery: (due) => `Return it by ${due}: arrange the return handoff with the owner, then mark it as handed over.`,
      bPickedUpMeetHalfway: (due) => `Return it by ${due}: meet the owner halfway, then mark the return as handed over.`,
      bPickedUpPickup: (due) => `Return it by ${due} to the owner's place, then mark the return as handed over.`,
      bPickedUpDelivery: (due) => `Return it by ${due} using the agreed return handoff, then mark it as handed over.`,
      bPickedUpDefault: (due) => `Return it by ${due} at the agreed place, then mark the return as handed over.`,
      bReturning: "You marked the return as sent/handed over. Wait for the owner to confirm they received it.",
      bOverdue: "This return is overdue. Return the item now, then mark it as sent/handed over.",
      bReturned: "Return confirmed. If the item was damaged or something went wrong, you can still file a report below.",
      oPending: "Review the request. Approve it to start the handoff.",
      oApprovedBorrowerCourier: "Message the borrower with the exact pickup address, who the courier should ask for, and the pickup time. Once the courier has the item, mark it as handed to the courier.",
      oApprovedOwnerDelivery: "Arrange the delivery with the borrower. Once the courier has the item, mark it as handed to the courier.",
      oApprovedMeetHalfway: "Meet the borrower halfway, then mark the item as handed over.",
      oApprovedPickup: "The borrower will pick up the item from your place. Mark it as handed over once they have it.",
      oApprovedDelivery: "Arrange the item handoff with the borrower, then mark it as handed over.",
      oApprovedMeet: "Meet the borrower at the agreed place, then mark the item as handed over.",
      oInTransit: "The item is on the way. Wait for the borrower to confirm receipt.",
      oPickedUp: "The borrower has the item. Confirm the return once you receive it back.",
      oReturning: "The borrower marked the return as sent/handed over. Confirm the return once you receive the item.",
      oOverdue: "The return is overdue. Follow up with the borrower, then confirm the return once you receive the item.",
      oReturned: "Return confirmed. You can still report damage or other problems below.",
    },
  },
};

function handoffText(t: Copy, method?: string | null): string {
  return t.handoffLabels[method ?? "MEETUP"] ?? method ?? t.handoffLabels.MEETUP;
}
function handoffDetail(t: Copy, b: Booking): string {
  const plan = b.handoffMethod === "DELIVERY" && b.deliveryPlan ? t.deliveryPlanLabels[b.deliveryPlan] ?? b.deliveryPlan : null;
  return `${t.handoff}: ${handoffText(t, b.handoffMethod)}${plan ? ` · ${t.plan}: ${plan}` : ""}${b.handoffNote ? ` · ${t.note}: ${b.handoffNote}` : ""}`;
}

const REPORTABLE_STATUSES = ["APPROVED", "IN_TRANSIT", "PICKED_UP", "RETURNING", "RETURNED", "OVERDUE"];
function canReport(status: string): boolean {
  return REPORTABLE_STATUSES.includes(status);
}
function canMessage(status: string): boolean {
  return !["CANCELLED", "DECLINED"].includes(status);
}
function isCourierDelivery(b: Booking): boolean {
  return b.handoffMethod === "DELIVERY" && (b.deliveryPlan === "BORROWER_COURIER" || b.deliveryPlan === "OWNER_DELIVERY");
}

function nextStepText(t: Copy, b: Booking, role: "borrower" | "owner"): string | null {
  const due = b.returnDueAt.slice(0, 10);
  const courier = isCourierDelivery(b);
  const s = t.steps;

  if (role === "borrower") {
    switch (b.status) {
      case "PENDING":
        return s.bPending;
      case "APPROVED":
        if (courier) {
          if (b.deliveryPlan === "BORROWER_COURIER") {
            return s.bApprovedBorrowerCourier;
          }
          return s.bApprovedOwnerDelivery;
        }
        if (b.deliveryPlan === "MEET_HALFWAY") return s.bApprovedMeetHalfway;
        if (b.handoffMethod === "PICKUP") return s.bApprovedPickup;
        if (b.handoffMethod === "DELIVERY") return s.bApprovedDelivery;
        return s.bApprovedMeet;
      case "IN_TRANSIT":
        return s.bInTransit;
      case "PICKED_UP":
        if (b.deliveryPlan === "BORROWER_COURIER") return s.bPickedUpBorrowerCourier(due);
        if (b.deliveryPlan === "OWNER_DELIVERY") return s.bPickedUpOwnerDelivery(due);
        if (b.deliveryPlan === "MEET_HALFWAY") return s.bPickedUpMeetHalfway(due);
        if (b.handoffMethod === "PICKUP") return s.bPickedUpPickup(due);
        if (b.handoffMethod === "DELIVERY") return s.bPickedUpDelivery(due);
        return s.bPickedUpDefault(due);
      case "RETURNING":
        return s.bReturning;
      case "OVERDUE":
        return s.bOverdue;
      case "RETURNED":
        return s.bReturned;
      default:
        return null;
    }
  }

  switch (b.status) {
    case "PENDING":
      return s.oPending;
    case "APPROVED":
      if (courier) {
        if (b.deliveryPlan === "BORROWER_COURIER") {
          return s.oApprovedBorrowerCourier;
        }
        return s.oApprovedOwnerDelivery;
      }
      if (b.deliveryPlan === "MEET_HALFWAY") return s.oApprovedMeetHalfway;
      if (b.handoffMethod === "PICKUP") return s.oApprovedPickup;
      if (b.handoffMethod === "DELIVERY") return s.oApprovedDelivery;
      return s.oApprovedMeet;
    case "IN_TRANSIT":
      return s.oInTransit;
    case "PICKED_UP":
      return s.oPickedUp;
    case "RETURNING":
      return s.oReturning;
    case "OVERDUE":
      return s.oOverdue;
    case "RETURNED":
      return s.oReturned;
    default:
      return null;
  }
}

type BookingAction = "approve" | "decline" | "picked_up" | "in_transit" | "returning" | "returned" | "cancel";
const STATUS_BY_ACTION: Record<Exclude<BookingAction, "returned">, string> = {
  approve: "APPROVED",
  decline: "DECLINED",
  picked_up: "PICKED_UP",
  in_transit: "IN_TRANSIT",
  returning: "RETURNING",
  cancel: "CANCELLED",
};

export default function MyBookingsScreen() {
  const { auth, authFetch } = useAuth();
  const router = useRouter();
  const lang = useLang();
  const t = COPY[lang];
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const [mine, setMine] = useState<Booking[]>([]);
  const [incoming, setIncoming] = useState<Booking[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!auth) return;
    const [a, b] = await Promise.all([authFetch("/bookings/mine"), authFetch("/bookings/incoming")]);
    const da = (await a.json()) as { bookings?: Booking[] };
    const db = (await b.json()) as { bookings?: Booking[] };
    setMine(da.bookings ?? []);
    setIncoming(db.bookings ?? []);
  }, [auth, authFetch]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function act(id: string, action: BookingAction) {
    setMsg(null); setBusyId(id);
    try {
      const path = action === "returned" ? `/bookings/${id}/return` : `/bookings/${id}/status`;
      const body = action === "returned" ? {} : { status: STATUS_BY_ACTION[action] };
      const res = await authFetch(path, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json()) as { error?: { message?: string }; violation?: { message?: string } };
      if (!res.ok) { setMsg(data.error?.message ?? t.msgActionFailed); }
      else { setMsg(data.violation?.message ?? t.msgUpdated); await load(); }
    } catch { setMsg(t.msgNetworkError); } finally { setBusyId(null); }
  }

  function openReport(b: Booking) {
    router.push({
      pathname: "/report",
      params: { bookingId: b.id, item: b.tool.title, status: b.status, due: b.returnDueAt.slice(0, 10) },
    });
  }

  function openMessages(b: Booking, role: "borrower" | "owner") {
    const other = role === "borrower" ? b.tool.owner : b.borrower;
    router.push({
      pathname: "/messages-thread",
      params: {
        bookingId: b.id,
        item: b.tool.title,
        other: other?.name ?? "",
        role,
      },
    });
  }

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}><Text style={styles.title}>{t.title}</Text><Text style={styles.muted}>{t.signInBody}</Text>
          <Link href="/account" asChild><HoverPressable style={styles.btn}><Text style={styles.btnText}>{t.goAccount}</Text></HoverPressable></Link>
        </View>
      </ScrollView></SafeAreaView>
    );
  }

  const fmt = (d: string) => d.slice(0, 10);
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.container}>
        <View style={styles.hero}><Text style={styles.eyebrow}>{t.eyebrow}</Text><Text style={styles.heroTitle}>{t.title}</Text><Text style={styles.heroSub}>{t.heroSub}</Text></View>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t.myRequests}</Text>
          {mine.length === 0 ? <Text style={styles.muted}>{t.noRequests}</Text> : mine.map((b) => {
            const step = nextStepText(t, b, "borrower");
            return (
              <View key={b.id} style={styles.row}>
                <Text style={styles.itemTitle}>{b.tool.title}</Text>
                <Text style={styles.meta}>{t.statusLabels[b.status] ?? b.status} · {b.borrowDays} {t.dayUnit} · {t.due} {fmt(b.returnDueAt)}</Text>
                <Text style={styles.muted}>{t.useLabel}: {b.intendedUse}</Text>
                <Text style={styles.muted}>{t.ownerLabel}: {b.tool.owner?.name ?? t.ownerLabel}{b.tool.owner?.area ? ` · ${b.tool.owner.area}` : ""}</Text>
                <Text style={styles.muted}>{handoffDetail(t, b)}</Text>
                {step ? (
                  <View style={styles.nextStepBox}>
                    <Text style={styles.nextStepLabel}>{t.nextStep}</Text>
                    <Text style={styles.nextStepText}>{step}</Text>
                  </View>
                ) : null}
                {b.status === "RETURNED" ? <Text style={styles.successText}>{b.trustPenalty ? t.returnedPenalty(b.trustPenalty) : t.returnedOkBorrower}</Text> : null}
                {b.trustPenalty ? <Text style={styles.penalty}>{t.trustPenalty(b.trustPenalty)}</Text> : null}
                <View style={styles.actions}>
                  {canMessage(b.status) && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => openMessages(b, "borrower")}><Text style={styles.smallBtnAltText}>{t.messageOwner}</Text></HoverPressable>}
                  {["PENDING", "APPROVED"].includes(b.status) && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => void act(b.id, "cancel")}><Text style={styles.smallBtnAltText}>{t.cancel}</Text></HoverPressable>}
                  {((isCourierDelivery(b) && b.status === "IN_TRANSIT") || (!isCourierDelivery(b) && b.status === "APPROVED")) && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "picked_up")}><Text style={styles.smallBtnText}>{t.confirmReceived}</Text></HoverPressable>}
                  {["PICKED_UP", "OVERDUE"].includes(b.status) && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "returning")}><Text style={styles.smallBtnText}>{b.deliveryPlan === "BORROWER_COURIER" ? t.markReturnSent : t.markReturnHanded}</Text></HoverPressable>}
                  {canReport(b.status) && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => openReport(b)}><Text style={styles.smallBtnAltText}>{t.report}</Text></HoverPressable>}
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t.incomingRequests}</Text>
          {incoming.length === 0 ? <Text style={styles.muted}>{t.noIncoming}</Text> : incoming.map((b) => {
            const step = nextStepText(t, b, "owner");
            return (
              <View key={b.id} style={styles.row}>
                <Text style={styles.itemTitle}>{b.tool.title}</Text>
                <Text style={styles.meta}>
                  {t.statusLabels[b.status] ?? b.status} • {t.borrowerLabel}: {b.borrower?.name ?? "?"} ({t.trustLabel} <TrustScoreText score={b.borrower?.trustScore ?? 100} />)
                </Text>
                {typeof b.borrower?.provenReports === "number" && b.borrower.provenReports > 0 ? <Text style={styles.warnText}>{t.provenReports(b.borrower.provenReports)}</Text> : null}
                {typeof b.borrower?.trustScore === "number" && b.borrower.trustScore < 70 ? <Text style={styles.warnText}>{t.lowTrust}</Text> : null}
                <Text style={styles.muted}>{t.useLabel}: {b.intendedUse} · {b.borrowDays} {t.dayUnit} · {t.due} {fmt(b.returnDueAt)}</Text>
                <Text style={styles.muted}>{handoffDetail(t, b)}</Text>
                {step ? (
                  <View style={styles.nextStepBox}>
                    <Text style={styles.nextStepLabel}>{t.nextStep}</Text>
                    <Text style={styles.nextStepText}>{step}</Text>
                  </View>
                ) : null}
                {b.status === "RETURNED" ? <Text style={styles.successText}>{b.trustPenalty ? t.returnedPenalty(b.trustPenalty) : t.returnedOkOwner}</Text> : null}
                <View style={styles.actions}>
                  {canMessage(b.status) && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => openMessages(b, "owner")}><Text style={styles.smallBtnAltText}>{t.messageBorrower}</Text></HoverPressable>}
                  {b.status === "PENDING" && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "approve")}><Text style={styles.smallBtnText}>{t.approve}</Text></HoverPressable>}
                  {b.status === "PENDING" && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => void act(b.id, "decline")}><Text style={styles.smallBtnAltText}>{t.decline}</Text></HoverPressable>}
                  {b.status === "APPROVED" && isCourierDelivery(b) && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "in_transit")}><Text style={styles.smallBtnText}>{t.markHandedToCourier}</Text></HoverPressable>}
                  {b.status === "APPROVED" && !isCourierDelivery(b) && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "picked_up")}><Text style={styles.smallBtnText}>{t.markHandedOver}</Text></HoverPressable>}
                  {["PICKED_UP", "OVERDUE", "RETURNING"].includes(b.status) && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "returned")}><Text style={styles.smallBtnText}>{t.confirmReturnReceived}</Text></HoverPressable>}
                  {canReport(b.status) && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => openReport(b)}><Text style={styles.smallBtnAltText}>{t.report}</Text></HoverPressable>}
                </View>
              </View>
            );
          })}
        </View>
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
  heroTitle: { color: "#FFFDF7", fontSize: 30, fontWeight: "900" },
  heroSub: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C" },
  title: { fontSize: 22, fontWeight: "800", color: "#2D241C" },
  row: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#F0E6D2", gap: 4 },
  itemTitle: { fontSize: 15, fontWeight: "800", color: "#2D241C" },
  meta: { fontSize: 12, color: "#1E5B3F", fontWeight: "700" },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  nextStepBox: { backgroundColor: "#F4F8F4", borderLeftWidth: 3, borderLeftColor: "#1E5B3F", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginTop: 4, gap: 2 },
  nextStepLabel: { fontSize: 11, fontWeight: "800", color: "#1E5B3F", textTransform: "uppercase", letterSpacing: 0.4 },
  nextStepText: { fontSize: 13, color: "#2D3A2F", lineHeight: 19 },
  penalty: { fontSize: 12, color: "#B33A2B", fontWeight: "700" },
  warnText: { fontSize: 12, color: "#A14A1A", fontWeight: "700", marginTop: 2 },
  successText: { fontSize: 12, color: "#1E7A45", fontWeight: "700", marginTop: 2 },
  msg: { fontSize: 13, color: "#5B3A1A", paddingHorizontal: 4 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  btn: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 6 },
  btnText: { color: "#3D2A10", fontWeight: "800" },
  smallBtn: { backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  smallBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  smallBtnAlt: { backgroundColor: "#FFF1D6", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8" },
  smallBtnAltText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
});
