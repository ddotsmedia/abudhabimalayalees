import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { v2FontVars } from '@/components/v2/fonts';
import { Actions, CallLink, InfoCard, OfficialLink } from '@/components/community/official-parts';

export const metadata = pageMetadata({
  title: 'NORKA and Kerala Services Help',
  description: 'നോർക്ക പ്രവാസി ഐഡി കാർഡ്, ഇൻഷുറൻസ്, പ്രവാസി ക്ഷേമനിധി, സൗജന്യ നിയമസഹായം. NORKA services for Malayalees in Abu Dhabi, with official links.',
  path: '/norka',
});

// Facts come only from the official pages linked below, read on this date. Fees are left out because they change.
const CHECKED = '2026 ഡിസംബർ 24';

export default function NorkaPage() {
  return (
    <div lang="ml" className={`${v2FontVars} contents`}>
      <StaticPage title="നോർക്ക, കേരള സർക്കാർ സേവനങ്ങൾ" intro="അബുദാബിയിലെ മലയാളികൾക്ക് ഉപകാരപ്പെടുന്ന സേവനങ്ങളും ഔദ്യോഗിക ലിങ്കുകളും ഒരിടത്ത്.">
        <p className="rounded-xl border border-[#f2c14e] bg-[#fff8e1] p-4 text-sm text-[#4a3500]">
          അബുദാബി മലയാളീസ് നോർക്കയുടെയോ സർക്കാരിന്റെയോ സ്ഥാപനമല്ല. ഫീസും നിബന്ധനകളും മാറാം. അപേക്ഷിക്കും മുമ്പ് ഔദ്യോഗിക സൈറ്റിൽ ഉറപ്പാക്കുക. അവസാനം പരിശോധിച്ചത്: {CHECKED}.
        </p>

        <InfoCard title="അടിയന്തര സഹായം">
          <p>പ്രവാസി ഭാരതീയ സഹായതാ കേന്ദ്ര (PBSK): 24 മണിക്കൂറും പ്രവർത്തിക്കുന്ന ഇന്ത്യൻ സർക്കാർ ഹെൽപ്‌ലൈൻ. യുഎഇയിൽ നിന്ന് സൗജന്യമായി വിളിക്കാം. നിയമോപദേശം, ജോലി ഓഫർ പരിശോധന, പാസ്‌പോർട്ട് അപേക്ഷയുടെ വിവരം എന്നിവയ്ക്ക് സഹായം ലഭിക്കും.</p>
          <Actions>
            <CallLink number="800 46342" label="PBSK" />
            <CallLink number="+971 50 899 5583" label="ഇന്ത്യൻ എംബസി (അടിയന്തരം)" />
            <OfficialLink href="https://www.indembassyuae.gov.in/page/hotlines-24x7/">എംബസി ഹെൽപ്‌ലൈനുകൾ</OfficialLink>
          </Actions>
        </InfoCard>

        <InfoCard title="പ്രവാസി ഐഡി കാർഡ്">
          <p>വിദേശത്ത് ജോലി ചെയ്യുന്ന അല്ലെങ്കിൽ താമസിക്കുന്ന മലയാളികൾക്കുള്ള നോർക്ക തിരിച്ചറിയൽ കാർഡ്. അപകട ഇൻഷുറൻസ് പരിരക്ഷയും ഇതോടൊപ്പമുണ്ട്. കാർഡിന്റെ കാലാവധി മൂന്ന് വർഷമാണ്.</p>
          <p>സാധാരണ വേണ്ട രേഖകൾ: പാസ്‌പോർട്ട്, വിസ അല്ലെങ്കിൽ റെസിഡൻസ് പെർമിറ്റ്, ഫോട്ടോ, ഒപ്പ്.</p>
          <Actions>
            <OfficialLink href="https://id.norkaroots.kerala.gov.in/">കാർഡിന് അപേക്ഷിക്കുക</OfficialLink>
            <OfficialLink href="https://sso.norkaroots.kerala.gov.in/login">കാർഡ് പുതുക്കുക</OfficialLink>
          </Actions>
        </InfoCard>

        <InfoCard title="നോർക്ക ഇൻഷുറൻസ്">
          <p>നോർക്ക കെയർ: നോർക്ക ഐഡി കാർഡ് ഉള്ളവർക്കും കുടുംബത്തിനുമുള്ള ആരോഗ്യ, അപകട ഇൻഷുറൻസ്. പ്രവാസി രക്ഷ (NPRI): ഗുരുതര രോഗങ്ങൾക്കുള്ള ഇൻഷുറൻസ്.</p>
          <p>നോർക്ക കെയറിൽ ചേരാൻ നിശ്ചിത സമയമുണ്ട്. ഇപ്പോൾ ചേരാനാകുമോ എന്ന് ഔദ്യോഗിക സൈറ്റിൽ നോക്കുക.</p>
          <Actions>
            <OfficialLink href="https://id.norkaroots.kerala.gov.in/">ഇൻഷുറൻസ് വിവരങ്ങൾ</OfficialLink>
          </Actions>
        </InfoCard>

        <InfoCard title="പ്രവാസി ക്ഷേമനിധി (പെൻഷൻ)">
          <p>18 മുതൽ 60 വയസ്സ് വരെയുള്ള പ്രവാസി മലയാളികൾക്ക് കേരള പ്രവാസി ക്ഷേമ ബോർഡിൽ അംഗമാകാം. മാസംതോറും അംശദായം അടയ്ക്കണം. പെൻഷൻ, കുടുംബ പെൻഷൻ, ചികിത്സാ സഹായം, വിവാഹ സഹായം, വിദ്യാഭ്യാസ സഹായം തുടങ്ങിയ പദ്ധതികളുണ്ട്.</p>
          <Actions>
            <OfficialLink href="https://register.pravasikerala.org/public/index.php/online/part1_registration">അംഗമാകുക</OfficialLink>
            <OfficialLink href="https://www.pravasikerala.org/eng">ക്ഷേമ ബോർഡ് സൈറ്റ്</OfficialLink>
            <CallLink number="+91 471 278 5500" label="ക്ഷേമ ബോർഡ്" />
          </Actions>
        </InfoCard>

        <InfoCard title="സൗജന്യ നിയമസഹായം (PLAC)">
          <p>വിദേശത്ത് നിയമപ്രശ്നം നേരിടുന്ന മലയാളികൾക്കുള്ള നോർക്കയുടെ പ്രവാസി ലീഗൽ എയ്ഡ് സെൽ. നിയമോപദേശം, നഷ്ടപരിഹാര അപേക്ഷ, പരിഭാഷ എന്നിവയ്ക്ക് സഹായം ലഭിക്കും. എല്ലാ കേസുകളും ഇതിൽ ഉൾപ്പെടണമെന്നില്ല.</p>
          <Actions>
            <OfficialLink href="https://norkaroots.org/web/guest/plac">നിയമസഹായത്തിന് അപേക്ഷിക്കുക</OfficialLink>
          </Actions>
        </InfoCard>

        <InfoCard title="മറ്റ് സേവനങ്ങൾ">
          <ul className="list-disc space-y-1 pl-5">
            <li>സർട്ടിഫിക്കറ്റ് അറ്റസ്റ്റേഷൻ</li>
            <li>സാന്ത്വന: നാട്ടിലേക്ക് മടങ്ങിയ പ്രവാസികൾക്കുള്ള സഹായ പദ്ധതി</li>
            <li>NDPREM: മടങ്ങിയെത്തിയവർക്ക് സ്വന്തം സംരംഭം തുടങ്ങാനുള്ള പദ്ധതി</li>
          </ul>
          <Actions>
            <OfficialLink href="https://norkaroots.org/login?pg=attestation">അറ്റസ്റ്റേഷൻ</OfficialLink>
            <OfficialLink href="https://norkaroots.org/santhwana">സാന്ത്വന</OfficialLink>
            <OfficialLink href="https://norkaroots.org/ndprem">NDPREM</OfficialLink>
          </Actions>
        </InfoCard>

        <InfoCard title="നോർക്കയെ ബന്ധപ്പെടാൻ">
          <Actions>
            <CallLink number="+91 88020 12345" label="നോർക്ക" />
            <OfficialLink href="https://norkaroots.org/">നോർക്ക റൂട്ട്സ് സൈറ്റ്</OfficialLink>
          </Actions>
        </InfoCard>
      </StaticPage>
    </div>
  );
}
