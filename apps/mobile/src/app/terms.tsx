import { Stack } from "expo-router";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

type Lang = "taglish" | "bisaya" | "tagalog" | "ilocano" | "english";
const LANG_KEY = "hirambayan_lang";

function readSavedLang(): Lang {
  try {
    const v = (globalThis as any).localStorage?.getItem(LANG_KEY);
    if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "ilocano" || v === "english") return v;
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
      { h: "1. Community platform", p: "Ang HiramBayan ay community platform para sa tool sharing — tumutulong sa mga kapitbahay na mag-post, mag-borrow, mag-lend, at mag-give away ng items. Hindi kasali ang HiramBayan sa transactions between users." },
      { h: "2. Your responsibility", p: "Responsable ka sa tamang info ng listings mo, sa mga usapan, at sa meetups/returns. Meet in safe public places kung possible. Inspect ang item bago mag-borrow/lend." },
      { h: "3. Borrowing agreement", p: "Kapag nag-borrow ka ng item, agree ka na gamitin ito sa tamang purpose, alagaan, at ibalik on or before the due date. Kapag late return, may damage, misuse, o hindi naibalik, puwedeng bumaba ang trust score mo at puwedeng ma-report." },
      { h: "4. Legal and disputes", p: "Kung hindi naibalik, nasira, o overdue ang item, puwedeng mag-file ng legal action ang users under applicable laws. Puwedeng magbigay ang HiramBayan ng records (tulad ng agreement snapshots) para makatulong sa dispute resolution kung required ng law." },
      { h: "5. Prohibited use", p: "Bawal mag-post ng illegal, dangerous, stolen, o misleading items. Bawal mag-harass, mag-scam, o mag-impersonate ng iba. Bawal mag-upload ng unlawful o infringing content." },
      { h: "6. Accounts", p: "Dapat tama ang account info mo at itago nang safe ang password/recovery code mo. Puwede kang mag-request ng account deletion sa Account screen." },
      { h: "7. Changes", p: "Puwede naming i-update ang terms na ito as the product changes. Kapag tuloy ka pa ring gumamit after updates, accept mo na ang bagong terms." },
    ],
  },
  tagalog: {
    header: "Terms of Use",
    title: "Terms of Use",
    updated: "Huling update: 2026-12-24",
    sections: [
      { h: "1. Community platform", p: "Ang HiramBayan ay community platform para sa pagpapahiram ng gamit na tumutulong sa mga kapitbahay na mag-post, humiram, magpahiram, at magbigay ng items. Hindi kasali ang HiramBayan sa transaksyon ng mga user." },
      { h: "2. Responsibilidad mo", p: "Ikaw ang responsable kung tama ang mga listing mo, ang mga usapan mo, at ang meetup/pagbabalik. Magkita sa ligtas na public place kung pwede. Tingnan ang item bago humiram o magpahiram." },
      { h: "3. Kasunduan sa paghiram", p: "Kapag humiram ka ng item, sumasang-ayon ka na gamitin ito sa tamang dahilan, alagaan, at ibalik sa o bago ang due date. Ang late na pagbabalik, pagkasira, maling paggamit, o hindi pagbabalik ay puwedeng magbawas ng trust score mo at puwedeng i-report." },
      { h: "4. Legal at hindi pagkakasunduan", p: "Kung hindi naibalik, nasira, o overdue ang item, puwedeng magsampa ng legal na aksyon ang mga user ayon sa batas. Puwedeng magbigay ang HiramBayan ng records (tulad ng agreement snapshots) para makatulong sa pag-resolve ng hindi pagkakasunduan kung kailangan ng batas." },
      { h: "5. Bawal na paggamit", p: "Bawal mag-post ng ilegal, delikado, ninakaw, o panlolokong item. Bawal mang-harass, mandaya, o magpanggap na iba. Bawal mag-upload ng ilegal o nangongopya na content." },
      { h: "6. Mga account", p: "Dapat tama ang info ng account mo at itago nang safe ang password/recovery code mo. Puwede kang mag-request ng account deletion sa Account screen." },
      { h: "7. Mga pagbabago", p: "Puwede naming i-update ang terms na ito kapag may changes sa app. Kapag nagpatuloy kang gumamit pagkatapos ng update, ibig sabihin okay lang sa iyo ang bagong terms." },
    ],
  },
  bisaya: {
    header: "Terms of Use",
    title: "Terms of Use",
    updated: "Last update: 2026-12-24",
    sections: [
      { h: "1. Community platform", p: "Ang HiramBayan usa ka community platform para sa pagpa-hulam og gamit nga motabang sa mga silingan nga mag-post, mag-hulam, magpahulam, ug maghatag og items. Di apil ang HiramBayan sa transaksyon tali sa mga user." },
      { h: "2. Responsibilidad nimo", p: "Ikaw ang responsable kung tinuod ang info sa imong listings, sa imong mga istorya, ug sa meetups/pagbalik. Magkita sa luwas nga public place kung mahimo. Tan-awa ang item bago mag-hulam o magpahulam." },
      { h: "3. Kasabutan sa pag-hulam", p: "Kung mag-hulam ka og item, mosugot ka nga gamiton kini sa tama nga rason, atimanon, ug ibalik sa o sa dili pa ang due date. Ang ulahi nga pagbalik, pagkaguba, sayop nga paggamit, o wala pagbalik puwedeng makapakuha sa imong trust score ug puwedeng i-report." },
      { h: "4. Legal ug lalis", p: "Kung wala ibalik, naguba, o overdue ang item, puwedeng mag-file og legal nga aksyon ang mga user sumala sa balaod. Puwedeng maghatag ang HiramBayan og records (sama sa agreement snapshots) para makatabang sa pagsulbad sa lalis kung kailangan sa balaod." },
      { h: "5. Bawal nga paggamit", p: "Bawal mag-post og illegal, delikado, gikawat, o makalimbong nga items. Bawal mag-harass, mang-scam, o magpanggap nga lahi nga tawo. Bawal mag-upload og illegal o nangopya nga content." },
      { h: "6. Mga account", p: "Kinahanglan tama ang info sa imong account ug itago nga safe ang password/recovery code. Puwede ka mangayo og account deletion sa Account screen." },
      { h: "7. Mga pagbag-o", p: "Puwede namo i-update kini nga terms kung magbag-o ang app. Kung padayon ka nga mogamit pagkahuman sa update, pasabot nga OK na nimo ang bagong terms." },
    ],
  },
  ilocano: {
    header: "Terms of Use",
    title: "Terms of Use",
    updated: "Last updated: 2026-12-24",
    sections: [
      { h: "1. Community platform", p: "Ti HiramBayan ket community platform para iti panag-pabulod ti gamit — tumulong kadagiti karruba nga ag-post, agbulod, agpabulod, ken agbigay ti items. Saan a kasali ti HiramBayan kadagiti transaksyon dagiti user." },
      { h: "2. Responsibilidad mo", p: "Sikam ti responsable no tama dagiti listing mo, dagiti usapan yo, ken dagiti meetup/panagsubli. Agkikita iti natalged a public place no mabalin. Kitaen ti item bago agbulod wenno agpabulod." },
      { h: "3. Kasunduan ti bulod", p: "No agbulod ka ti item, umayon ka a gamitem daytoy para iti tama a rason, salakniban, ken isublim iti o sakbay ti due date. Ti late a panagsubli, damage, wrong a panaggamit, wenno saan a panagsubli ket mabalin a mangbawas ti trust score mo ken mabalin a ma-report." },
      { h: "4. Legal ken riri", p: "No saan a naisubli, nadadael, wenno overdue ti item, mabalin dagiti user nga ag-file ti legal a aksyon babaen ti batas. Mabalin ti HiramBayan nga mangipatulod kadagiti records (kas dagiti agreement snapshots) tapno tumulong iti panag-resolve ti riri no kailangan ti batas." },
      { h: "5. Bawal a panaggamit", p: "Bawal ti ag-post kadagiti illegal, delikado, naatnat, wenno mangloko nga item. Bawal ti mang-harass, ag-scam, wenno agpanggap a sabali a tao. Bawal ti ag-upload kadagiti illegal wenno kopia a content." },
      { h: "6. Dagiti account", p: "Masapul a tama ti info ti account mo ken salaknibam ti password/recovery code mo. Mabalin ka nga ag-request ti account deletion iti Account screen." },
      { h: "7. Dagiti pagbalbaliwan", p: "Mabalin mi nga i-update dagitoy a terms no agbalbaliw ti app. No agtuloy ka nga agusar kalpasan ti update, kayatna a sawen nga OK kenka dagiti bag-o a terms." },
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
