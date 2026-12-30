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
  handoffDetailsStatus?: string; handoffDetailsChangeNote?: string | null;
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
  handoffFormLabel: string;
  handoffFill: string;
  handoffUpdate: string;
  handoffReview: string;
  handoffView: string;
  changeRequestedNote: string;
  changeSentNote: string;
  handoffStatusLabels: Record<string, string>;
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
    handoffFormLabel: "Handoff details",
    handoffFill: "I-fill ang handoff details",
    handoffUpdate: "I-update ang handoff details",
    handoffReview: "I-review at i-confirm",
    handoffView: "Tingnan ang handoff details",
    changeRequestedNote: "Hininging pagbabago",
    changeSentNote: "Hiningi mong pagbabago",
    handoffStatusLabels: {
      NONE: "Wala pa",
      SENT: "Ipinadala — hintay ang confirm ng borrower",
      CONFIRMED: "Kinumpirma ng borrower",
      CHANGE_REQUESTED: "Humingi ng pagbabago ang borrower",
    },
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
      bApprovedBorrowerCourier: "Tingnan ang handoff details mula sa owner gamit ang Handoff details button, tapos i-confirm kung OK o humingi ng pagbabago. Kapag OK na, mag-book ng Lalamove/J&T gamit ang pickup details, tapos i-confirm dito kapag dumating.",
      bApprovedOwnerDelivery: "Inaayos ng owner ang delivery. Tingnan ang handoff details at i-confirm kung OK (o humingi ng pagbabago). Kapag na-mark na niyang naibigay sa courier ang item, i-confirm dito kapag dumating.",
      bApprovedMeetHalfway: "Tingnan ang handoff details ng owner at i-confirm kung OK o humingi ng pagbabago. Mag-meet halfway sa napag-usapang lugar at oras, tapos i-confirm na natanggap mo ang item.",
      bApprovedPickup: "Tingnan ang handoff details ng owner at i-confirm kung OK o humingi ng pagbabago. Kunin ang item sa pickup address, tapos i-confirm na natanggap mo.",
      bApprovedDelivery: "Tingnan ang handoff details ng owner at i-confirm kung OK o humingi ng pagbabago. Pagkatapos, i-confirm na natanggap mo ang item.",
      bApprovedMeet: "Tingnan ang handoff details ng owner at i-confirm kung OK o humingi ng pagbabago. Magkita sa napag-usapang lugar, tapos i-confirm na natanggap mo ang item.",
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
      oApprovedBorrowerCourier: "I-fill ang handoff details (pickup address, contact person, pickup time) at ipadala sa borrower. Hintayin ang confirm niya o kung may hininging pagbabago. Kapag nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedOwnerDelivery: "I-fill ang handoff details (pickup at drop-off address, fee, oras) at ipadala. Kapag kinumpirma ng borrower at nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedMeetHalfway: "I-fill ang handoff details (meetup place at oras) at ipadala. Kapag kinumpirma ng borrower, mag-meet halfway at i-mark na naibigay ang item.",
      oApprovedPickup: "I-fill ang handoff details (pickup address at oras) at ipadala. Kukunin ng borrower ang item; i-mark na naibigay kapag kinumpirma na niya.",
      oApprovedDelivery: "I-fill ang handoff details (pickup at drop-off address, fee, oras) at ipadala. Hintayin ang confirm ng borrower, tapos i-mark na naibigay.",
      oApprovedMeet: "I-fill ang handoff details (meetup place at oras) at ipadala. Kapag kinumpirma ng borrower, magkita sa napag-usapang lugar at i-mark na naibigay ang item.",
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
    handoffFormLabel: "Detalye ng handoff",
    handoffFill: "Punan ang detalye ng handoff",
    handoffUpdate: "I-update ang detalye ng handoff",
    handoffReview: "Suriin at kumpirmahin",
    handoffView: "Tingnan ang detalye ng handoff",
    changeRequestedNote: "Hiniling na pagbabago",
    changeSentNote: "Hiniling mong pagbabago",
    handoffStatusLabels: {
      NONE: "Wala pa",
      SENT: "Ipinadala — hinihintay ang kumpirmasyon ng nanghiram",
      CONFIRMED: "Kinumpirma ng nanghiram",
      CHANGE_REQUESTED: "Humingi ng pagbabago ang nanghiram",
    },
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
      bApprovedBorrowerCourier: "Tingnan ang mga detalye ng handoff mula sa may-ari gamit ang Handoff details button, saka kumpirmahin kung OK o humingi ng pagbabago. Kapag OK na, mag-book ng Lalamove/J&T gamit ang pickup details, pagkatapos ay kumpirmahin dito kapag dumating.",
      bApprovedOwnerDelivery: "Inaayos ng may-ari ang delivery. Tingnan ang mga detalye ng handoff at kumpirmahin kung OK (o humingi ng pagbabago). Kapag na-mark na niyang naibigay sa courier ang item, kumpirmahin dito kapag dumating.",
      bApprovedMeetHalfway: "Tingnan ang mga detalye ng handoff ng may-ari at kumpirmahin kung OK o humingi ng pagbabago. Magkita sa gitna sa napagkasunduang lugar at oras, pagkatapos ay kumpirmahing natanggap mo ang item.",
      bApprovedPickup: "Tingnan ang mga detalye ng handoff ng may-ari at kumpirmahin kung OK o humingi ng pagbabago. Kunin ang item sa pickup address, pagkatapos ay kumpirmahing natanggap mo.",
      bApprovedDelivery: "Tingnan ang mga detalye ng handoff ng may-ari at kumpirmahin kung OK o humingi ng pagbabago. Pagkatapos ay kumpirmahing natanggap mo ang item.",
      bApprovedMeet: "Tingnan ang mga detalye ng handoff ng may-ari at kumpirmahin kung OK o humingi ng pagbabago. Magkita sa napagkasunduang lugar, pagkatapos ay kumpirmahing natanggap mo ang item.",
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
      oApprovedBorrowerCourier: "Punan ang mga detalye ng handoff (pickup address, contact person, oras ng pickup) at ipadala sa nanghiram. Hintayin ang kanyang kumpirmasyon o kung may hiniling na pagbabago. Kapag nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedOwnerDelivery: "Punan ang mga detalye ng handoff (pickup at drop-off address, fee, oras) at ipadala. Kapag nakumpirma ng nanghiram at nasa courier na ang item, i-mark na naibigay sa courier.",
      oApprovedMeetHalfway: "Punan ang mga detalye ng handoff (lugar at oras ng pagkikita) at ipadala. Kapag nakumpirma ng nanghiram, magkita sa gitna at i-mark na naibigay ang item.",
      oApprovedPickup: "Punan ang mga detalye ng handoff (pickup address at oras) at ipadala. Kukunin ng nanghiram ang item; i-mark na naibigay kapag nakumpirma na niya.",
      oApprovedDelivery: "Punan ang mga detalye ng handoff (pickup at drop-off address, fee, oras) at ipadala. Hintayin ang kumpirmasyon ng nanghiram, pagkatapos ay i-mark na naibigay.",
      oApprovedMeet: "Punan ang mga detalye ng handoff (lugar at oras ng pagkikita) at ipadala. Kapag nakumpirma ng nanghiram, magkita sa napagkasunduang lugar at i-mark na naibigay ang item.",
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
    handoffFormLabel: "Handoff details",
    handoffFill: "Pun-a ang handoff details",
    handoffUpdate: "I-update ang handoff details",
    handoffReview: "Susiha ug kumpirmaha",
    handoffView: "Tan-awa ang handoff details",
    changeRequestedNote: "Gipangayo nga pagbag-o",
    changeSentNote: "Imong gipangayo nga pagbag-o",
    handoffStatusLabels: {
      NONE: "Wala pa",
      SENT: "Gipadala — nagpaabot sa kumpirmasyon sa nanghulam",
      CONFIRMED: "Gikumpirma sa nanghulam",
      CHANGE_REQUESTED: "Nangayo og pagbag-o ang nanghulam",
    },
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
      bApprovedBorrowerCourier: "Tan-awa ang handoff details gikan sa owner pinaagi sa Handoff details button, dayon kumpirmaha kung OK o pangayo og pagbag-o. Kung OK na, mag-book og Lalamove/J&T gamit ang pickup details, dayon kumpirmaha dinhi kung moabot na.",
      bApprovedOwnerDelivery: "Gi-arrange sa owner ang delivery. Tan-awa ang handoff details ug kumpirmaha kung OK (o pangayo og pagbag-o). Kung na-mark na niya nga nahatag sa courier ang item, kumpirmaha dinhi kung moabot na.",
      bApprovedMeetHalfway: "Tan-awa ang handoff details sa owner ug kumpirmaha kung OK o pangayo og pagbag-o. Magkita mo sa tunga sa sabot nga lugar ug oras, dayon kumpirmaha nga nadawat nimo ang item.",
      bApprovedPickup: "Tan-awa ang handoff details sa owner ug kumpirmaha kung OK o pangayo og pagbag-o. Kuhaa ang item sa pickup address, dayon kumpirmaha nga nadawat nimo.",
      bApprovedDelivery: "Tan-awa ang handoff details sa owner ug kumpirmaha kung OK o pangayo og pagbag-o. Pagkahuman, kumpirmaha nga nadawat nimo ang item.",
      bApprovedMeet: "Tan-awa ang handoff details sa owner ug kumpirmaha kung OK o pangayo og pagbag-o. Magkita sa sabot nga lugar, dayon kumpirmaha nga nadawat nimo ang item.",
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
      oApprovedBorrowerCourier: "Pun-a ang handoff details (pickup address, contact person, oras sa pickup) ug ipadala sa borrower. Huwata ang iyang kumpirmasyon o kung naay gipangayo nga pagbag-o. Kung naa na sa courier ang item, i-mark nga nahatag na sa courier.",
      oApprovedOwnerDelivery: "Pun-a ang handoff details (pickup ug drop-off address, fee, oras) ug ipadala. Kung nakumpirma na sa borrower ug naa na sa courier ang item, i-mark nga nahatag na sa courier.",
      oApprovedMeetHalfway: "Pun-a ang handoff details (lugar ug oras sa pagkita) ug ipadala. Kung nakumpirma na sa borrower, magkita mo sa tunga ug i-mark nga nahatag na ang item.",
      oApprovedPickup: "Pun-a ang handoff details (pickup address ug oras) ug ipadala. Kuhaon sa borrower ang item; i-mark nga nahatag na kung nakumpirma na niya.",
      oApprovedDelivery: "Pun-a ang handoff details (pickup ug drop-off address, fee, oras) ug ipadala. Huwata ang kumpirmasyon sa borrower, dayon i-mark nga nahatag na.",
      oApprovedMeet: "Pun-a ang handoff details (lugar ug oras sa pagkita) ug ipadala. Kung nakumpirma na sa borrower, magkita sa sabot nga lugar ug i-mark nga nahatag na ang item.",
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
    handoffFormLabel: "Handoff details",
    handoffFill: "Punoem dagiti handoff details",
    handoffUpdate: "I-update dagiti handoff details",
    handoffReview: "Kitaen ken kumpirmaren",
    handoffView: "Kitaen dagiti handoff details",
    changeRequestedNote: "Nagkiddaw a panagbaliw",
    changeSentNote: "Nagkiddaw mo a panagbaliw",
    handoffStatusLabels: {
      NONE: "Awan pay",
      SENT: "Naipatulod — agur-uray iti kumpirmasion ti agbulbulod",
      CONFIRMED: "Kinumpirma ti agbulbulod",
      CHANGE_REQUESTED: "Nagkiddaw ti panagbaliw ti agbulbulod",
    },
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
      bApprovedBorrowerCourier: "Kitaen dagiti handoff details manipud iti owner babaen ti Handoff details button, sa kumpirmaren no OK wenno agkiddaw ti panagbaliw. No OK, ag-book ti Lalamove/J&T babaen dagiti pickup details, sa kumpirmaren ditoy no dumteng.",
      bApprovedOwnerDelivery: "Ti owner ti mangasikaso ti delivery. Kitaen dagiti handoff details ket kumpirmaren no OK (wenno agkiddaw ti panagbaliw). Kapag na-markan na a naited iti courier ti item, kumpirmaren ditoy no dumteng.",
      bApprovedMeetHalfway: "Kitaen dagiti handoff details ti owner ket kumpirmaren no OK wenno agkiddaw ti panagbaliw. Agkikita iti tengnga iti napagkasunduan a lugar ken oras, sa kumpirmaren a naawat mo ti item.",
      bApprovedPickup: "Kitaen dagiti handoff details ti owner ket kumpirmaren no OK wenno agkiddaw ti panagbaliw. Alaen ti item iti pickup address, sa kumpirmaren a naawat mo.",
      bApprovedDelivery: "Kitaen dagiti handoff details ti owner ket kumpirmaren no OK wenno agkiddaw ti panagbaliw. Kalpasanna kumpirmaren a naawat mo ti item.",
      bApprovedMeet: "Kitaen dagiti handoff details ti owner ket kumpirmaren no OK wenno agkiddaw ti panagbaliw. Agkikita iti napagkasunduan a lugar, sa kumpirmaren a naawat mo ti item.",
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
      oApprovedBorrowerCourier: "Punoem dagiti handoff details (pickup address, contact person, oras ti pickup) ket ipatulod iti agbulbulod. Urayem ti kumpirmasionna wenno no adda nagkiddaw a panagbaliw. Kapag addan ti item iti courier, markaan a naited iti courier.",
      oApprovedOwnerDelivery: "Punoem dagiti handoff details (pickup ken drop-off address, fee, oras) ket ipatulod. Kapag kinumpirma ti agbulbulod ken addan ti item iti courier, markaan a naited iti courier.",
      oApprovedMeetHalfway: "Punoem dagiti handoff details (lugar ken oras ti pagkikita) ket ipatulod. Kapag kinumpirma ti agbulbulod, agkikita iti tengnga ket markaan a naited ti item.",
      oApprovedPickup: "Punoem dagiti handoff details (pickup address ken oras) ket ipatulod. Alaen ti agbulbulod ti item; markaan a naited kapag kinumpirmannan.",
      oApprovedDelivery: "Punoem dagiti handoff details (pickup ken drop-off address, fee, oras) ket ipatulod. Urayem ti kumpirmasion ti agbulbulod, sa markaan a naited.",
      oApprovedMeet: "Punoem dagiti handoff details (lugar ken oras ti pagkikita) ket ipatulod. Kapag kinumpirma ti agbulbulod, agkikita iti napagkasunduan a lugar ket markaan a naited ti item.",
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
    handoffFormLabel: "Handoff details",
    handoffFill: "Fill handoff details",
    handoffUpdate: "Update handoff details",
    handoffReview: "Review & confirm",
    handoffView: "View handoff details",
    changeRequestedNote: "Requested change",
    changeSentNote: "Your change request",
    handoffStatusLabels: {
      NONE: "Not sent yet",
      SENT: "Sent — waiting for borrower to confirm",
      CONFIRMED: "Confirmed by borrower",
      CHANGE_REQUESTED: "Borrower requested a change",
    },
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
      bApprovedBorrowerCourier: "Open Handoff details to check the owner's pickup address, contact person, and pickup time, then confirm if they are OK or request a change. Once OK, book Lalamove/J&T using those details, then confirm receipt here when it arrives.",
      bApprovedOwnerDelivery: "The owner is arranging delivery. Open Handoff details and confirm if they are OK (or request a change). Once the owner marks the item as handed to the courier, confirm receipt here when it arrives.",
      bApprovedMeetHalfway: "Open Handoff details and confirm the meetup place and time, or request a change. Meet halfway at the agreed place and time, then confirm you received the item.",
      bApprovedPickup: "Open Handoff details and confirm the pickup address and time, or request a change. Pick up the item, then confirm you received it.",
      bApprovedDelivery: "Open Handoff details and confirm them, or request a change. Then confirm you received the item.",
      bApprovedMeet: "Open Handoff details and confirm the meetup place and time, or request a change. Meet at the agreed place, then confirm you received the item.",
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
      oApprovedBorrowerCourier: "Fill in the Handoff details form (pickup address, contact person, pickup time) and send it to the borrower. Wait for their confirmation or change request. Once the courier has the item, mark it as handed to the courier.",
      oApprovedOwnerDelivery: "Fill in the Handoff details form (pickup and drop-off address, fee, time) and send it. Once the borrower confirms and the courier has the item, mark it as handed to the courier.",
      oApprovedMeetHalfway: "Fill in the Handoff details form (meetup place and time) and send it. Once the borrower confirms, meet halfway and mark the item as handed over.",
      oApprovedPickup: "Fill in the Handoff details form (pickup address and time) and send it. The borrower will pick up the item; mark it as handed over once they confirm.",
      oApprovedDelivery: "Fill in the Handoff details form (pickup and drop-off address, fee, time) and send it. Wait for the borrower to confirm, then mark it as handed over.",
      oApprovedMeet: "Fill in the Handoff details form (meetup place and time) and send it. Once the borrower confirms, meet at the agreed place and mark the item as handed over.",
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
function isCourierDelivery(b: Booking): boolean {
  return b.handoffMethod === "DELIVERY" && (b.deliveryPlan === "BORROWER_COURIER" || b.deliveryPlan === "OWNER_DELIVERY");
}

type HandoffAction = "fill" | "update" | "review" | "view";

function handoffActionFor(b: Booking, role: "borrower" | "owner"): HandoffAction | null {
  if (["CANCELLED", "DECLINED"].includes(b.status)) return null;
  const detailsStatus = b.handoffDetailsStatus ?? "NONE";
  const active = b.status === "APPROVED" || b.status === "IN_TRANSIT";
  if (role === "owner" && active) {
    if (detailsStatus === "NONE") return "fill";
    return "update";
  }
  if (role === "borrower" && active && detailsStatus === "SENT") return "review";
  return "view";
}

function handoffActionLabel(t: Copy, action: HandoffAction): string {
  switch (action) {
    case "fill":
      return t.handoffFill;
    case "update":
      return t.handoffUpdate;
    case "review":
      return t.handoffReview;
    default:
      return t.handoffView;
  }
}

function HandoffStatusRow({ t, b, role }: { t: Copy; b: Booking; role: "borrower" | "owner" }) {
  const detailsStatus = b.handoffDetailsStatus ?? "NONE";
  if (detailsStatus === "NONE") return null;
  const tone = detailsStatus === "CONFIRMED" ? styles.handoffStatusOk : styles.handoffStatusWarn;
  return (
    <>
      <Text style={[styles.handoffStatus, tone]}>
        {t.handoffFormLabel}: {t.handoffStatusLabels[detailsStatus] ?? detailsStatus}
      </Text>
      {detailsStatus === "CHANGE_REQUESTED" && b.handoffDetailsChangeNote ? (
        <Text style={styles.warnText}>
          {role === "owner" ? t.changeRequestedNote : t.changeSentNote}: {b.handoffDetailsChangeNote}
        </Text>
      ) : null}
    </>
  );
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

  function openHandoff(b: Booking) {
    router.push({ pathname: "/handoff", params: { bookingId: b.id } });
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
            const handoffAction = handoffActionFor(b, "borrower");
            return (
              <View key={b.id} style={styles.row}>
                <Text style={styles.itemTitle}>{b.tool.title}</Text>
                <Text style={styles.meta}>{t.statusLabels[b.status] ?? b.status} · {b.borrowDays} {t.dayUnit} · {t.due} {fmt(b.returnDueAt)}</Text>
                <Text style={styles.muted}>{t.useLabel}: {b.intendedUse}</Text>
                <Text style={styles.muted}>{t.ownerLabel}: {b.tool.owner?.name ?? t.ownerLabel}{b.tool.owner?.area ? ` · ${b.tool.owner.area}` : ""}</Text>
                <Text style={styles.muted}>{handoffDetail(t, b)}</Text>
                <HandoffStatusRow t={t} b={b} role="borrower" />
                {step ? (
                  <View style={styles.nextStepBox}>
                    <Text style={styles.nextStepLabel}>{t.nextStep}</Text>
                    <Text style={styles.nextStepText}>{step}</Text>
                  </View>
                ) : null}
                {b.status === "RETURNED" ? <Text style={styles.successText}>{b.trustPenalty ? t.returnedPenalty(b.trustPenalty) : t.returnedOkBorrower}</Text> : null}
                {b.trustPenalty ? <Text style={styles.penalty}>{t.trustPenalty(b.trustPenalty)}</Text> : null}
                <View style={styles.actions}>
                  {handoffAction && <HoverPressable style={[styles.smallBtnAlt, handoffAction === "review" && styles.smallBtn]} disabled={busyId===b.id} onPress={() => openHandoff(b)}><Text style={handoffAction === "review" ? styles.smallBtnText : styles.smallBtnAltText}>{handoffActionLabel(t, handoffAction)}</Text></HoverPressable>}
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
            const handoffAction = handoffActionFor(b, "owner");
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
                <HandoffStatusRow t={t} b={b} role="owner" />
                {step ? (
                  <View style={styles.nextStepBox}>
                    <Text style={styles.nextStepLabel}>{t.nextStep}</Text>
                    <Text style={styles.nextStepText}>{step}</Text>
                  </View>
                ) : null}
                {b.status === "RETURNED" ? <Text style={styles.successText}>{b.trustPenalty ? t.returnedPenalty(b.trustPenalty) : t.returnedOkOwner}</Text> : null}
                <View style={styles.actions}>
                  {handoffAction && <HoverPressable style={[styles.smallBtnAlt, (handoffAction === "fill" || handoffAction === "update") && styles.smallBtn]} disabled={busyId===b.id} onPress={() => openHandoff(b)}><Text style={handoffAction === "fill" || handoffAction === "update" ? styles.smallBtnText : styles.smallBtnAltText}>{handoffActionLabel(t, handoffAction)}</Text></HoverPressable>}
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
  handoffStatus: { fontSize: 12, fontWeight: "700", lineHeight: 18 },
  handoffStatusOk: { color: "#1E7A45" },
  handoffStatusWarn: { color: "#A14A1A" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  btn: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 6 },
  btnText: { color: "#3D2A10", fontWeight: "800" },
  smallBtn: { backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  smallBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  smallBtnAlt: { backgroundColor: "#FFF1D6", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8" },
  smallBtnAltText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
});
