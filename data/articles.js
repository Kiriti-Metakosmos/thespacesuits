'use strict';
module.exports = [
  {
    slug: 'how-much-does-a-spacesuit-weigh',
    title: 'How Much Does a Spacesuit Weigh?',
    dek: 'Spacesuit weight runs from 22 lb for Mercury to 309 lb for the NASA suit on the ISS. Every documented suit compared, in pounds and kilograms, and on the Moon.',
    publishDate: '2027-01-01',
    lastModified: '2027-01-01',
    author: 'Metakosmos Group',
    relatedSuits: ['mercury-iva', 'apollo-a7l', 'apollo-a7lb', 'enhanced-emu'],
    relatedFailures: [],
    showWeightTable: true,
    body: `
<p class="edit-body">The spacesuit NASA astronauts wear on spacewalks outside the ISS, the <a href="/suits/enhanced-emu">Enhanced EMU</a>, weighs about 309 lb (140 kg) on Earth with its life-support backpack. The <a href="/suits/apollo-a7l">Apollo A7L</a> worn for the first Moon landing weighed about 201 lb (91 kg). A suit worn only inside the spacecraft is far lighter: the <a href="/suits/mercury-iva">Mercury suit</a> was 22 lb (10 kg).</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Most of the weight is the backpack</h2>
<p class="edit-body">The A7L pressure garment was 76 lb. The other 125 lb was the portable life-support system and related equipment: oxygen, cooling water, power, radio and carbon dioxide removal. The EMU splits the same way, with 122 lb of suit in a 309 lb system. Suits that take oxygen and cooling from the vehicle avoid that load.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">What a spacesuit weighs on the Moon and in orbit</h2>
<p class="edit-body">Lunar gravity is about one sixth of Earth’s, so the 212 lb <a href="/suits/apollo-a7lb">A7LB</a> used on Apollo 15 to 17 weighed about 35 lb on the surface. In orbit a suit has no apparent weight, but its mass is unchanged. An astronaut still has to start, stop and turn all of it, which is one reason spacewalks are tiring.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Why newer suits are not lighter</h2>
<p class="edit-body">Later suits traded mass for longer spacewalks, more safety equipment and easier maintenance. The Shuttle EMU was 254 lb as a system; the enhanced version used on the ISS is 309 lb. Mass can also end a programme: this archive records <a href="/suits/xemu">xEMU</a>, NASA’s in-house Artemis suit, as cancelled in 2022 after a mass overrun.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Spacesuit weight comparison</h2>
`,
    bodyAfter: `
<p class="edit-body" style="margin-top:1.5rem">Figures include life support where the source gives a system mass. Other sources quote slightly different totals for the same suit, because the count depends on which tools, consumables and safety units are included. Sources: Thomas &amp; McMann, <em>U.S. Spacesuits</em>; Abramov &amp; Skoog, <em>Russian Spacesuits</em>. See <a href="/about#sources">all sources</a>.</p>
`
  },
  {
    slug: 'how-much-does-a-spacesuit-cost',
    title: 'How Much Does a Spacesuit Cost?',
    dek: 'What NASA has spent developing, sustaining and now renting spacesuits, from the OIG audit record: $200 million in R&D and up to $3.1 billion in contracts.',
    publishDate: '2026-12-28',
    lastModified: '2026-12-28',
    author: 'Metakosmos Group',
    relatedSuits: ['enhanced-emu', 'xemu', 'axemu', 'orion-ocss'],
    relatedFailures: ['FAIL-007'],
    body: `
<p class="edit-body">There is no price tag on a spacesuit, because nobody buys one off the shelf. What the public record does show is what governments have spent developing, sustaining and now renting them — and those numbers explain why suits are among the most expensive single pieces of human-rated hardware ever made.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Development: hundreds of millions before a suit flies</h2>
<p class="edit-body">NASA's own auditor, the Office of Inspector General (OIG), reported in 2017 that the agency had spent nearly $200 million on next-generation spacesuit technologies and was still years away from a flight-ready suit able to replace the <a href="/suits/enhanced-emu" style="color:var(--cyan);text-decoration:none">EMU</a>. A further OIG audit in 2021 reviewed the <a href="/suits/xemu" style="color:var(--cyan);text-decoration:none">xEMU</a> project that followed — NASA's in-house attempt at an Artemis suit.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Today: up to $3.1 billion in service contracts</h2>
<p class="edit-body">In 2022 NASA changed approach. It awarded Exploration Extravehicular Activity Services (xEVAS) contracts to Axiom Space and Collins Aerospace, worth up to $3.1 billion. Under these contracts NASA does not own the suits: after a demonstration, it buys spacewalking services — in effect renting the suits from the companies. Collins withdrew from its task orders in 2024 after NASA had spent $37 million on its work, leaving Axiom's <a href="/suits/axemu" style="color:var(--cyan);text-decoration:none">AxEMU</a> as the agency's route to both lunar and station suits.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Sustainment: the cost of keeping old suits flying</h2>
<p class="edit-body">The EMUs still used on the ISS were designed in the 1970s and have far exceeded their intended 15-year design life. The OIG has documented helmet water accumulation that twice suspended ISS spacewalks — including the <a href="/failures" style="color:var(--cyan);text-decoration:none">EVA-23 incident</a> — alongside rising maintenance costs and schedule delays from the sole support contractor.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Why suits cost so much</h2>
<p class="edit-body">A suit is a one-person spacecraft built in tiny numbers. Every unit is human-rated, tested to failure-intolerant standards and maintained as part of a fleet, and the development cost is spread across only a handful of flight articles. Launch-and-entry suits such as the <a href="/suits/spacex-iva" style="color:var(--cyan);text-decoration:none">SpaceX IVA suit</a> and NASA's <a href="/suits/orion-ocss" style="color:var(--cyan);text-decoration:none">Orion Crew Survival System</a> are simpler than EVA suits because the vehicle supplies their life support; EVA suits carry their own.</p>
<p class="edit-body">Commonly repeated single-suit prices — such as "$12 million per suit" — do not trace back to a published primary source, so this archive does not use them.</p>
<h2 class="sh" style="font-size:1.6rem;margin:2rem 0 1rem">Sources</h2>
<p class="edit-body"><a href="https://oig.nasa.gov/docs/IG-17-018.pdf" target="_blank" rel="noopener" style="color:var(--cyan);text-decoration:none">NASA OIG — NASA’s Management and Development of Spacesuits (IG-17-018, 2017)</a><br><a href="https://oig.nasa.gov/docs/IG-21-025.pdf" target="_blank" rel="noopener" style="color:var(--cyan);text-decoration:none">NASA OIG — NASA’s Development of Next-Generation Spacesuits (IG-21-025, 2021)</a><br><a href="https://oig.nasa.gov/news/spacesuit-development-delays-could-impact-artemis-timeline-and-iss-operations/" target="_blank" rel="noopener" style="color:var(--cyan);text-decoration:none">NASA OIG — Spacesuit Development Delays Could Impact Artemis Timeline and ISS Operations</a><br><a href="https://oig.nasa.gov/news/managing-the-growing-safety-risks-of-nasas-50-year-old-spacesuit-design/" target="_blank" rel="noopener" style="color:var(--cyan);text-decoration:none">NASA OIG — Managing the Growing Safety Risks of NASA’s 50-Year-Old Spacesuit Design</a></p>
`
  },
  {
    slug: 'glove-failures',
    title: 'Why Gloves Kept Failing Every Mission',
    dek: 'Seventy years and three space programs. The same subsystem remained the single most persistent mission limiter: the glove.',
    publishDate: '2026-08-29',
    lastModified: '2026-08-29',
    author: 'Metakosmos Group',
    relatedSuits: ['gemini-g4c', 'apollo-a7l', 'apollo-a7lb', 'shuttle-emu', 'enhanced-emu', 'berkut'],
    relatedFailures: ['FAIL-002', 'FAIL-005', 'FAIL-006'],
    body: `
<p class="edit-body">Every space program that has put humans outside a vehicle has produced the same finding: the glove is the hardest problem in the suit. Not the life support system, not the helmet, not the pressure bladder. The glove.</p>

<p class="edit-body">The reason is physics. A pressurised glove opposes every finger movement. At 4.3 psi — the standard US EVA pressure — an open hand requires roughly 30 Newton-metres of torque to close into a fist. Over a six-hour EVA, that cumulative load is the mechanical equivalent of several hundred hand-grip repetitions at maximum effort. Blisters, nail avulsion, and hand fatigue were documented from Gemini onward and have never been fully eliminated.</p>

<h2 class="sh" style="font-size:1.4rem;margin:2rem 0 1rem">Gemini: The First Documentation</h2>

<p class="edit-body">Ed White's Gemini IV EVA in June 1965 was the first US spacewalk. The mission report flagged glove performance as a limiting factor within minutes of egress. White's gloves provided inadequate thermal insulation at the finger tips and the pressure-induced stiffness reduced grip dexterity faster than predicted. FAIL-002 documents the full engineering finding: root cause was insufficient thermal insulation at finger joints combined with pressure stiffness uncharacterised at mission duration.</p>

<p class="edit-body">The corrective action was to increase insulation layering in the A5L and A7L glove families — which introduced a new problem. Each additional layer reduced tactile feedback. By Apollo, astronauts reported difficulty distinguishing between switch positions by touch alone during EVA. The engineering community had traded one failure mode for another.</p>

<h2 class="sh" style="font-size:1.4rem;margin:2rem 0 1rem">Soviet parallel: BERKUT and Leonov</h2>

<p class="edit-body">Alexei Leonov's Voskhod 2 EVA in March 1965 produced the Soviet programme's first documented glove failure (FAIL-005). The BERKUT suit's gloves were soft-construction with double rubber bladders. During the twelve-minute EVA, suit over-pressurisation caused the gloves to balloon rigidly. Leonov could not actuate the airlock hatch with his hands in that state and had to partially deflate the suit to regain mobility — a decision that brought him to the edge of hypoxia.</p>

<p class="edit-body">The Soviet response was architectural rather than incremental: all subsequent EVA suits in the Orlan family use a rear-entry hard upper torso with integrated gloves on rotating wrist disconnects, reducing the pressure differential the glove assembly must sustain. This is still the Orlan design today. The US programme took a different path — modular gloves with standardised wrist disconnects — which created a supply chain dependency that persists into the Enhanced EMU era.</p>

<h2 class="sh" style="font-size:1.4rem;margin:2rem 0 1rem">EMU Pre-Phase VI: The Nail Avulsion Problem</h2>

<p class="edit-body">FAIL-006 — EMU Pre-Phase VI glove injuries — represents the most extensively documented glove failure series in the archive. Between 1998 and 2012, multiple ISS EVA crewmembers experienced fingernail delamination (nail avulsion) caused by repetitive contact between the fingertip and the glove's inner pressure bladder. The injury is not catastrophic but is mission-limiting: severe enough cases result in early EVA termination.</p>

<p class="edit-body">The Phase VI glove, introduced in 2009, redesigned the fingertip geometry to eliminate the contact point. Incident frequency dropped significantly post-introduction. The lesson — that fingertip fit is as critical as bulk glove pressure performance — had been visible in the data from Gemini onward but required four decades of operational evidence before it drove a redesign.</p>

<h2 class="sh" style="font-size:1.4rem;margin:2rem 0 1rem">The unsolved problem</h2>

<p class="edit-body">The torque-thermal paradox at the finger joint level has not been resolved. Thinner materials reduce resistance torque but reduce thermal insulation and abrasion resistance. Thicker materials solve thermal and durability problems but reintroduce the pressure-stiffness that limited Gemini. No material combination deployed in operational suits has broken this trade-off.</p>

<p class="edit-body">AxEMU and the xEMU before it both identified glove performance as a primary design driver. Neither programme has published a solution that differs fundamentally from the Phase VI approach. For the lunar south pole — which simultaneously presents cold-shadow temperatures below -170°C and direct sun temperatures above +120°C — the existing thermal range of any operational glove design is insufficient.</p>

<p class="edit-body">Seventy years of documented failures, three sovereign programmes, twelve distinct glove development lines in the archive. The glove remains open.</p>
<p class="edit-body">For how suit systems, gloves included, are tested before human trials, see <a href="https://www.metakosmos.co/blog/human-systems-test-rigs-how-advanced-suits-are-validated-before-field-deployment" target="_blank" rel="noopener" style="color:var(--cyan);text-decoration:none">How advanced suits are validated before field deployment</a> on Metakosmos.</p>
`
  }
];
