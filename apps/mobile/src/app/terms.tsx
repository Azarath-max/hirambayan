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
    header: "Terms of Use",
    title: "Terms of Use",
    updated: "Last updated: 2026-12-24",
    sections: [
      { h: "1. Community platform", p: "HiramBayan is a community tool-sharing platform that helps neighbors list, borrow, lend, and give away items. HiramBayan is not a party to transactions between users." },
      { h: "2. Your responsibility", p: "You are responsible for the accuracy of your listings, your communications, and your meetups/returns. Meet in safe public places when possible. Inspect items before borrowing/lending." },
      { h: "3. Borrowing agreement", p: "When you borrow an item, you agree to use it for the stated purpose, care for it, and return it on or before the due date. Late return, damage, misuse, or failure to return may reduce your trust score and may be reported." },
      { h: "4. Legal and disputes", p: "If an item is not returned, is damaged, or is overdue, users may pursue legal remedies under applicable laws. HiramBayan may provide records (such as agreement snapshots) to support dispute resolution where required by law." },
      { h: "5. Prohibited use", p: "Do not post illegal, dangerous, stolen, or misleading items. Do not harass, scam, or impersonate others. Do not upload unlawful or infringing content." },
      { h: "6. Accounts", p: "You must provide accurate account information and keep your password/recovery code safe. You may request account deletion from the Account screen." },
      { h: "7. Changes", p: "We may update these terms as the product evolves. Continued use after updates means you accept the updated terms." },
    ],
  },
  taglish: {
    header: "Terms of Use",
    title: "Terms of Use",
    updated: "Last updated: 2026-12-24",
    sections: [
      { h: "1. Community platform", p: "Ang HiramBayan ay isang community tool-sharing platform na tumutulong sa mga kapitbahay na mag-list, mag-borrow, mag-lend, at mag-give away ng items. Hindi party ang HiramBayan sa transactions between users." },
      { h: "2. Your responsibility", p: "Responsable ka sa accuracy ng iyong listings, communications, at meetups/returns. Meet in safe public places kung possible. Inspect ang items bago mag-borrow/lend." },
      { h: "3. Borrowing agreement", p: "Kapag nag-borrow ka ng item, agree ka na gamitin ito sa stated purpose, alagaan ito, at ibalik on or before the due date. Kapag late return, may damage, misuse, o hindi naibalik, puwedeng bumaba ang trust score mo at puwedeng ma-report." },
      { h: "4. Legal and disputes", p: "Kung hindi naibalik ang item, nasira, o overdue na, puwedeng mag-pursue ng legal remedies ang users under applicable laws. Puwedeng magbigay ang HiramBayan ng records (tulad ng agreement snapshots) para makatulong sa dispute resolution kung required ng law." },
      { h: "5. Prohibited use", p: "Huwag mag-post ng illegal, dangerous, stolen, o misleading items. Huwag mag-harass, mag-scam, o mag-impersonate ng iba. Huwag mag-upload ng unlawful o infringing content." },
      { h: "6. Accounts", p: "Dapat accurate ang account info mo at keep safe ang password/recovery code mo. Puwede kang mag-request ng account deletion sa Account screen." },
      { h: "7. Changes", p: "Puwede naming i-update ang terms na ito as the product evolves. Continued use after updates means accept mo na ang updated terms." },
    ],
  },
  tagalog: {
    header: "Mga Tuntunin sa Paggamit",
    title: "Mga Tuntunin sa Paggamit",
    updated: "Huling na-update: 2026-12-24",
    sections: [
      { h: "1. Komunidad na plataporma", p: "Ang HiramBayan ay isang plataporma sa komunidad para sa paghihiraman ng gamit na tumutulong sa mga kapitbahay na maglista, manghiram, magpahiram, at magbigay ng mga bagay. Ang HiramBayan ay hindi kabilang sa mga transaksyon ng mga user." },
      { h: "2. Iyong responsibilidad", p: "Ikaw ang may pananagutan sa katumpakan ng iyong mga listing, komunikasyon, at pagtatagpo/pagbabalik. Makipagkita sa ligtas na pampublikong lugar kung maaari. Suriin ang gamit bago hiramin/pahiramin." },
      { h: "3. Kasunduan sa paghiram", p: "Kapag nanghiram ka ng gamit, sumasang-ayon kang gamitin ito sa nakasaad na layunin, alagaan ito, at ibalik sa o bago ang takdang petsa. Ang pagkahuli ng pagbabalik, pagkasira, maling paggamit, o hindi pagbabalik ay maaaring magbawas ng iyong trust score at maaaring iulat." },
      { h: "4. Legal at hindi pagkakasunduan", p: "Kung ang gamit ay hindi naibalik, nasira, o lumipas na ang takdang petsa, maaaring magsagawa ng legal na hakbang ang mga user ayon sa naaangkop na batas. Maaaring magbigay ang HiramBayan ng mga rekord (tulad ng agreement snapshots) upang makatulong sa paglutas ng hindi pagkakasunduan kung kinakailangan ng batas." },
      { h: "5. Ipinagbabawal na paggamit", p: "Huwag mag-post ng ilegal, mapanganib, ninakaw, o nakalilinlang na gamit. Huwag mangharass, mandaya, o magpanggap na ibang tao. Huwag mag-upload ng labag sa batas o lumalabag sa karapatang-ari na nilalaman." },
      { h: "6. Mga account", p: "Dapat kang magbigay ng tumpak na impormasyon sa account at panatilihing ligtas ang iyong password/recovery code. Maaari kang humiling ng pag-delete ng account sa Account screen." },
      { h: "7. Mga pagbabago", p: "Maaari naming i-update ang mga tuntuning ito sa pag-unlad ng produkto. Ang pagpapatuloy ng paggamit pagkatapos ng pag-update ay nangangahulugang tinatanggap mo ang mga na-update na tuntunin." },
    ],
  },
  bisaya: {
    header: "Mga Lagda sa Paggamit",
    title: "Mga Lagda sa Paggamit",
    updated: "Kataposang update: 2026-12-24",
    sections: [
      { h: "1. Komunidad nga plataporma", p: "Ang HiramBayan usa ka plataporma sa komunidad alang sa paghulam-hulam og gamit nga motabang sa mga silingan nga maglista, mohulam, magpahulam, ug maghatag og mga butang. Ang HiramBayan dili apil sa mga transaksyon tali sa mga user." },
      { h: "2. Imong responsibilidad", p: "Ikaw ang responsable sa katinuod sa imong mga listing, komunikasyon, ug pagtagbo/pagbalik. Magkita sa luwas nga pampublikong lugar kung mahimo. Susiha ang gamit sa dili pa mohulam/magpahulam." },
      { h: "3. Kasabutan sa paghulam", p: "Kung mohulam ka og gamit, mouyon ka nga gamiton kini sa gitakda nga katuyoan, atimanon kini, ug ibalik sa o sa dili pa ang takdang petsa. Ang pagkahulog sa pagbalik, pagkaguba, sayop nga paggamit, o wala pagbalik makapakunhod sa imong trust score ug mahimong ireport." },
      { h: "4. Legal ug mga panagsumpaki", p: "Kung ang gamit wala ibalik, naguba, o milapas na ang takdang petsa, ang mga user mahimong mohatag og legal nga lakang ubos sa angay nga balaod. Ang HiramBayan mahimong mohatag og mga rekord (sama sa agreement snapshots) aron makatabang sa pagsulbad sa panagsumpaki kung gikinahanglan sa balaod." },
      { h: "5. Dili gitugot nga paggamit", p: "Ayaw pag-post og ilegal, delikado, gikawat, o makalimbong nga gamit. Ayaw pagharass, panglimbong, o pagpanggap nga lahi nga tawo. Ayaw pag-upload og ilegal o makalapas sa katungod nga sulod." },
      { h: "6. Mga account", p: "Kinahanglan maghatag ka og tukma nga impormasyon sa account ug protektahan ang imong password/recovery code. Mahimo kang mangayo nga idelete ang account sa Account screen." },
      { h: "7. Mga pagbag-o", p: "Mahimong i-update namo kini nga mga lagda samtang molambo ang produkto. Ang pagpadayon sa paggamit pagkahuman sa pag-update nagpasabot nga gidawat nimo ang na-update nga mga lagda." },
    ],
  },
};

export default function TermsScreen() {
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
