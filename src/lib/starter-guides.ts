import type { InfoCategorySlug } from '@/lib/info-categories';

// Ready guides for the Info Hub. An admin adds them with one button; each one then waits for checking and is not public.
// Facts come only from the official page named in each guide, read on GUIDES_CHECKED. Correct a published guide in the admin panel, not here.
export const GUIDES_CHECKED = '2026-12-25';
type Guide = { slug: string; category: InfoCategorySlug; title: string; summary: string; sourceName: string; sourceUrl: string; content: string };

export const STARTER_GUIDES: Guide[] = [
  {
    slug: 'emirates-id-renew-or-replace', category: 'residency', title: 'Emirates ID: renew it, or replace a lost card',
    summary: 'When to renew, what to do when the card is lost, and what a new card costs.',
    sourceName: 'UAE Government portal (u.ae)', sourceUrl: 'https://u.ae/information-and-services/visa-and-emirates-id/emirates-id',
    content: `Every resident needs an Emirates ID and must carry it.

## Renew
- You have 30 days after the card expires. After that, there are late fines.
- Residents can renew the card only when the residence visa is renewed. Often your employer or sponsor does both together. Ask them early.

## Lost, stolen or damaged
1. Tell an ICP Customer Happiness Centre at once. They stop the old card, so nobody can use it.
2. Apply for a new card there, or in the ICP app.
3. If the card is damaged, bring it with you.

The new card costs AED 300. The application costs AED 40 more in the ICP app or AED 70 more at a typing centre. A fast card costs AED 150 more.

## Where to apply
The ICP website, the ICP app, an approved typing centre, or an ICP Customer Happiness Centre. Sometimes you must go there to give your fingerprints.`,
  },
  {
    slug: 'indian-passport-renewal-abu-dhabi', category: 'consular', title: 'Renew an Indian passport in Abu Dhabi',
    summary: 'Passport work is now done at the Embassy with an appointment. No agent is needed.',
    sourceName: 'Embassy of India, Abu Dhabi', sourceUrl: 'https://www.indembassyuae.gov.in/content/Formatted_Press_Release_5_July_2026_260705_164939_1.pdf',
    content: `Since 1 July 2026, BLS no longer takes passport applications in the UAE. You go to the Embassy itself, with an appointment. The Embassy may choose a new company later, so check its website before you go.

## Steps
1. Fill in the form on [mportal.passportindia.gov.in/mission](https://mportal.passportindia.gov.in/mission/).
2. Book a time on [book.passportindiauae.com](https://book.passportindiauae.com). Booking is free. Do not pay anyone for an appointment.
3. Go to the main gate of the Embassy on Al Safarat Street. You can enter 15 minutes before your time.
4. Bring the printed form, your documents, and the fee in cash. Bring the exact amount.

Only the person who applies can go in. For a child, both parents must come.

## Emergency
A few people without an appointment are accepted from 9:00 to 11:00. Newborn babies and Emergency Certificates come first.

## Questions
- Free call: 800 46342
- WhatsApp: +971 54 309 0571
- Email: pbsk.dubai@mea.gov.in`,
  },
  {
    slug: 'tenancy-contract-tawtheeq', category: 'housing', title: 'Renting a home: Tawtheeq and rent increases',
    summary: 'Why your contract must be registered, what to bring, and how much the rent can go up.',
    sourceName: 'Abu Dhabi Real Estate Centre (ADREC)', sourceUrl: 'https://adrec.gov.ae/en/news/press-release-26---rental-freeze-update',
    content: `## Tawtheeq
Tawtheeq is the Abu Dhabi register of rental contracts. The landlord must register your contract. Ask for the registered contract before you pay the full rent.

The tenant usually needs:
- a passport copy
- a valid residence visa
- Emirates ID
- cheques for the rent, as agreed

## Rent increase
On 3 June 2026, Abu Dhabi set the yearly rent increase to 0% for a short time, until further notice. This is for contract renewals of homes, shops and industrial units. New contracts also use the rent in the last registered Tawtheeq contract. Before that, the limit was 5% a year. Check the ADREC website for the rule today.

## Take care
- Do not pay for a room or bed space before you see it.
- Ask who the landlord is, and whether the unit is registered.
- Overcrowded homes are against the law in Abu Dhabi.`,
  },
  {
    slug: 'driving-licence-abu-dhabi', category: 'transport', title: 'Get a driving licence in Abu Dhabi',
    summary: 'The steps for a new driver, and how to check if your licence from another country can be exchanged.',
    sourceName: 'TAMM, Abu Dhabi Government', sourceUrl: 'https://www.tamm.abudhabi/en/life-events/individual/DriveTransport',
    content: `## New driver
1. Do an eye test at an approved centre.
2. Open a traffic file on TAMM with UAE PASS.
3. Take the theory and driving lessons at a driving school.
4. Pass the tests.
5. Ask for the licence on TAMM.

For the traffic file you need a passport copy, Emirates ID, two photos and the eye test report. Some people also need a letter from the sponsor.

## Licence from another country
Only licences from some countries can be exchanged without lessons. Choose "Replace a Vehicle Driving Licence Issued by Another Country" on TAMM to see if yours is accepted. If it is not, follow the steps for a new driver.

The exchange costs AED 600. Bring your Emirates ID and the original licence.`,
  },
  {
    slug: 'darb-road-toll', category: 'transport', title: 'Darb: the Abu Dhabi road toll',
    summary: 'How much it costs, at what times, and the fines when a car is not registered.',
    sourceName: 'Abu Dhabi Mobility', sourceUrl: 'https://admobility.gov.ae/en/darb',
    content: `Darb cameras read your number plate. You do not need a sticker, but the car must have a Darb account with money in it.

## Cost and times
- AED 4 each time you pass a gate.
- The city gates charge from 7:00 to 9:00 and from 15:00 to 19:00, not on Sundays and public holidays.
- The two gates added on 4 May 2026 charge all day, every day.
- There is no daily or monthly limit any more.

## Register
Open an account on the [Darb website](https://darb.itc.gov.ae/RucWeb/login) or on TAMM. Cars from Dubai and other emirates must register too.

## Fines
If the car is not registered, you have 10 working days after you pass a gate. Then the fine is AED 100 the first time, AED 200 the second time and AED 400 after that.

Questions: call 800 850.`,
  },
  {
    slug: 'private-school-admission', category: 'education', title: 'School admission: what parents need to know',
    summary: 'The documents for a private school, and the rules a school must follow.',
    sourceName: 'Department of Education and Knowledge (ADEK)', sourceUrl: 'https://adek.gov.ae/Education-System/Private-Schools/Enrolment-requirements',
    content: `Indian schools in Abu Dhabi are private schools. ADEK sets the rules for them.

## Documents
- the school's registration form
- the child's Emirates ID
- vaccination card or medical record
- school reports of earlier years, when the child changes school

The school can ask for more. If your child comes from Kerala, ask the school early which certificates must be attested.

## Your rights
- A school cannot refuse a child because of race, nationality group or gender.
- KG1 and KG2: the school may not test or interview the child.
- Grade 1 to 12: a test may be used to plan support, not to refuse the child.
- Children with an illness such as asthma or diabetes must be accepted and helped.
- You can visit the school before you register.

ADEK decides the age for each grade. Ask the school or ADEK before you apply.`,
  },
  {
    slug: 'health-insurance-family', category: 'health', title: 'Health insurance for you and your family',
    summary: 'Who must pay for insurance in Abu Dhabi, for the worker, the wife and the children.',
    sourceName: 'UAE Government portal (u.ae)', sourceUrl: 'https://u.ae/en/information-and-services/health-and-fitness/healthcare-access-and-insurance/getting-a-health-insurance',
    content: `In Abu Dhabi, everyone must have health insurance.

## Who pays
- Your employer must give insurance to you, one spouse and up to three children under 18.
- If you sponsor other people, for example a fourth child or your parents, you must insure them yourself.

## Good to do
- Ask for the insurance card or number in your first days at work.
- Check which hospitals and clinics your plan covers before you go.
- Ask how much you pay yourself for a doctor visit and for medicine.
- Keep the insurance valid when you change jobs.

If your employer does not give you insurance, contact the Department of Health, Abu Dhabi.`,
  },
  {
    slug: 'medicines-to-uae', category: 'health', title: 'Bringing medicines from India to the UAE',
    summary: 'Some medicines that are normal in India are controlled in the UAE. Check before you pack.',
    sourceName: 'Emirates Drug Establishment (EDE)', sourceUrl: 'https://www.ede.gov.ae/en/w/issue-of-permit-to-import-medicines-for-personal-use',
    content: `## Before you travel
- Bring only what you need yourself, for no more than three months.
- Keep the medicine in its original box.
- Carry the doctor's prescription or a medical report.

## Controlled medicines
Some medicines for strong pain, sleep, anxiety and other conditions are controlled in the UAE. Some are not allowed at all. For these:
- the prescription or report must be from the last three months, with the stamp of the hospital or clinic
- the prescription must show your full name, the medicine, the dose and how long you take it
- you can ask for approval online before you travel. If you do not have approval, tell customs when you arrive

The EDE website has the list of controlled medicines. If you are not sure, ask your doctor or EDE before you travel. Do not carry medicine for another person.`,
  },
  {
    slug: 'salary-late-or-work-problem', category: 'jobs', title: 'Salary late, or a problem at work',
    summary: 'How to complain to the Ministry (MOHRE), and which numbers to call.',
    sourceName: 'Ministry of Human Resources and Emiratisation (MOHRE)', sourceUrl: 'https://mohre.gov.ae/en/our-services/my-salary-complaint-private-sector-employees-2022.aspx',
    content: `This is for people who work in a private company under MOHRE. Free zones and domestic workers can have other rules.

## Salary not paid
MOHRE has a service called "My Salary Complaint". Use the MOHRE website or app. You need your Emirates ID and your labour card number.

## Other problems
You can also complain about your contract, overtime, leave, end-of-service money, or an employer who keeps your passport.

## Contacts
- Labour claims and advice: 800 84
- MOHRE by phone and WhatsApp: 600 590000
- Help from the Indian Embassy, free, day and night: 800 46342

## Before you complain
Keep copies of your contract, bank statements, messages and attendance. Do not sign a paper that you do not understand. Do not stop going to work before you ask MOHRE what to do.`,
  },
  {
    slug: 'cash-and-gold-when-you-travel', category: 'banking', title: 'Travelling with cash and gold',
    summary: 'When you must tell UAE customs, and how much jewellery you can take to India without duty.',
    sourceName: 'Ministry of Finance, India (PIB)', sourceUrl: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2222384',
    content: `## Leaving or entering the UAE
If you carry more than AED 60,000 in cash, gold, jewellery or other valuables, you must declare it. Each person over 18 has this limit. Use the Afseh app or [declare.customs.ae](https://declare.customs.ae). Declaring is free, and there is no tax on it.

## Arriving in India
Since February 2026, India has new baggage rules:
- Goods up to Rs 75,000 are free of duty for residents and visitors of Indian origin.
- One laptop is free for each person over 18.
- If you lived abroad for more than one year, you can bring jewellery without duty: up to 40 grams for a woman and 20 grams for other passengers.

Coins and bars are not jewellery. If you carry more than the limit, go to the red channel and declare it. If you do not, customs can take it and fine you.

Rules and duty change often. Check with Indian Customs before you buy.`,
  },
];
