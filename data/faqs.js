'use strict';
// Single source of truth for FAQ blocks. Rendered as visible copy AND FAQPage JSON-LD,
// so the two can never disagree. Answers may contain internal links.
const suits = require('./suits');
const makers = (cat) => [...new Set(suits.filter(s => s.category === cat && /^Active/.test(s.status) && !/prototype/i.test(s.status)).map(s => `${s.name} (${s.manufacturer})`))].join('; ');

module.exports = {
  iva: [
    { q: 'What is an IVA suit?', a: 'An IVA (intravehicular activity) suit is a pressure suit worn inside a spacecraft during launch, docking and re-entry. If the cabin loses pressure, the suit inflates and keeps the crew alive until they can land or repressurise. It is normally fed with oxygen and cooling by the vehicle rather than by a backpack.' },
    { q: 'What is the difference between an IVA suit and an EVA suit?', a: 'An IVA suit is a light emergency garment for use inside the vehicle. An <a href="/database/eva">EVA suit</a> is built for work outside it, so it adds thermal and micrometeoroid protection, mobility joints that work under pressure and, in most designs, a self-contained life-support backpack. A modern EVA suit can weigh around 300 lb; the Mercury IVA suit weighed 22 lb.' },
    { q: 'Can you do a spacewalk in an IVA suit?', a: 'Not in a standard one. Some suits are designed for both roles and are called IEVA suits: the <a href="/suits/gemini-g4c">Gemini G4C</a> used for the first US spacewalk is one. The <a href="/suits/spacex-eva">SpaceX EVA suit</a> flown on Polaris Dawn in 2024 was evolved from the Crew Dragon IVA suit and stayed connected to the vehicle by an umbilical.' },
    { q: 'Which IVA suits are in service today?', a: `IVA suits listed as active in this archive: ${makers('IVA')}.` },
  ],
  eva: [
    { q: 'What is an EVA suit?', a: 'An EVA (extravehicular activity) suit is a spacesuit for working outside a spacecraft, in open space or on the Moon. It holds pressure, supplies oxygen, removes carbon dioxide and heat, and shields the wearer from temperature extremes and micrometeoroids.' },
    { q: 'What does EVA stand for?', a: 'Extravehicular activity: any work an astronaut does outside the vehicle, usually called a spacewalk or, on the lunar surface, a moonwalk. Its counterpart is IVA, intravehicular activity; see <a href="/database/iva">IVA suits</a>.' },
    { q: 'How long can an astronaut stay outside in an EVA suit?', a: 'Backpack-equipped suits in this archive are rated for 6 to 8 hours: 6 hours for the <a href="/suits/apollo-a7l">Apollo A7L</a>, 7 hours for the <a href="/suits/apollo-a7lb">A7LB</a> and <a href="/suits/orlan-m">Orlan-M</a>, and 8 hours for the <a href="/suits/enhanced-emu">Enhanced EMU</a>.' },
    { q: 'What pressure does an EVA suit run at?', a: 'It varies by design. Apollo suits ran at 3.7 psi, the EMU at 4.3 psi, and Russian Orlan suits at 5.8 psi. NASA designed the cancelled <a href="/suits/xemu">xEMU</a> for up to 8.2 psi. Lower pressure makes the suit easier to move in but requires a longer oxygen pre-breathe to avoid decompression sickness.' },
    { q: 'What is an IEVA suit?', a: 'A suit designed for use both inside and outside the spacecraft. The <a href="/suits/gemini-g4c">Gemini G4C</a> and the Apollo A7L family are classed as IEVA here: crews wore the same pressure garment for launch and for spacewalks, adding life-support equipment to go outside.' },
  ],
  market: [
    { q: 'How big is the spacesuit market?', a: 'There is no agreed figure. Published estimates for 2026 range from about $0.49 billion (MarkWide Research, Future Market Insights) to $3.5 billion (Coherent Market Insights), with several near $1 billion. The gap reflects different definitions rather than different data: only a handful of suits are built each year, and most of the money is in government development and service contracts.' },
    { q: 'What is the US spacesuit market?', a: 'The US market is dominated by one customer, NASA, and its xEVAS contracts, which the NASA Inspector General values at up to $3.1 billion. Since Collins Aerospace left its task orders in 2024, Axiom Space has been the only active xEVAS provider. SpaceX, and Boeing with David Clark Company, supply launch-and-entry suits for their own crew vehicles, and David Clark builds the Orion suit.' },
    { q: 'How much does a spacesuit cost?', a: 'This archive has not found a unit price for any US suit that traces to a primary source, and that includes the widely repeated $12 million figure. What is on record is programme spending; see <a href="/articles/how-much-does-a-spacesuit-cost">how much a spacesuit costs</a>.' },
    { q: 'Who manufactures spacesuits?', a: 'Axiom Space (AxEMU), SpaceX (Dragon IVA and EVA suits), David Clark Company (Starliner and Orion suits), NPP Zvezda (Sokol and Orlan) and CASC (Feitian and Wangyu). The EMU was built by ILC Dover with Hamilton Standard, whose successor Collins Aerospace maintains it for NASA.' },
    { q: 'What is the next generation US spacesuit?', a: 'The <a href="/suits/axemu">AxEMU</a>, built by Axiom Space. It closed its critical design review in November 2026 and still has to pass qualification and NASA certification. NASA plans the first crewed lunar landing, Artemis IV, for 2028; Artemis III is now a 2027 test flight in Earth orbit.' },
    { q: 'What were Soviet spacesuits made of?', a: 'The early suits, <a href="/suits/sk-1">SK-1</a> and <a href="/suits/berkut">Berkut</a>, were soft garments with rubberised pressure bladders under a fabric restraint layer. The Orlan EVA family moved to a semi-rigid design: a hard upper torso entered through a rear hatch, with soft arms and legs.' },
  ],
  soviet: [
    { q: 'What was the first Soviet space suit?', a: 'The <a href="/suits/sk-1">SK-1</a>, made by Zvezda and worn by Yuri Gagarin on Vostok 1 in April 1961. A modified version, the SK-2, was made for Valentina Tereshkova.' },
    { q: 'Did the Soviet Union build a Moon suit?', a: 'Yes. The <a href="/suits/krechet">Krechet</a> was a semi-rigid suit entered through a rear hatch, so a lone cosmonaut could put it on without help. It never flew because the lunar programme was cancelled, but the rear-entry design carried into the Orlan family.' },
    { q: 'What space suits do Russian cosmonauts wear today?', a: 'The <a href="/suits/sokol-kv2">Sokol KV-2</a> inside Soyuz for launch and re-entry, and the <a href="/suits/orlan-mks">Orlan-MKS</a> for spacewalks from the ISS, in use since 2017.' },
  ],
};
