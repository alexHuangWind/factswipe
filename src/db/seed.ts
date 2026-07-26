import { db } from "./index";
import { cardFeedback, cards, judgments } from "./schema";

// Demo data always uses today's local date so the development card feed is populated.
const publishDate = new Date().toLocaleDateString("sv-SE");
const sourceName = "Demo data (fictional)";
const sourceUrl = "https://example.com/demo";
const imageCredit = "Training illustration, not news evidence";

const demoCards: (typeof cards.$inferInsert)[] = [
  {
    title: "[DEMO] Moonlight City adds three overnight bus routes for residential districts",
    summary:
      "A fictional city notice says Moonlight City's transit office will run three overnight bus lines from 11 p.m. to 5 a.m. starting next week.",
    imageUrl: "https://example.com/demo/night-bus.jpg",
    imageCredit,
    verdict: "real",
    category: "society",
    difficulty: 2,
    sourceName,
    sourceUrl,
    evidence:
      "In this demo setting, the notice is backed by a transit-office announcement, route map, stop list, and public hotline that all match.",
    misleadingPoints:
      "Plain civic updates can still be exaggerated in reposts. The practice point is to verify that the original notice exists and the details line up.",
    tip: "For local-service claims, find the agency's original notice and compare concrete details such as dates, routes, and operating hours.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Greenbean Tech firmware update adds speech input for five dialects",
    summary:
      "A fictional tech brief says Greenbean Tech is shipping a keyboard firmware update with speech-to-text support for five regional dialects.",
    imageUrl: "https://example.com/demo/dialect-keyboard.jpg",
    imageCredit,
    verdict: "real",
    category: "tech",
    difficulty: 3,
    sourceName,
    sourceUrl,
    evidence:
      "In this demo setting, the update is supported by the company's release notes, app-store version history, and hands-on coverage from tech outlets.",
    misleadingPoints:
      "Real product updates are often inflated into 'breakthrough' headlines. The useful check is the actual scope in the release notes.",
    tip: "For tech news, verify the official release channel and version number. Feature claims should be specific and testable.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] North Harbor Hospital launches mint-flavored rainbow vaccine",
    summary:
      "A fictional health post claims a hospital released a rainbow-colored vaccine that prevents every seasonal illness within one week.",
    imageUrl: "https://example.com/demo/rainbow-vaccine.jpg",
    imageCredit,
    verdict: "fake",
    category: "health",
    difficulty: 1,
    sourceName,
    sourceUrl,
    evidence:
      "The hospital, vaccine batch, and approved use are all fictional demo material. There is no regulator approval, clinical-trial registry, or hospital notice.",
    misleadingPoints:
      "Specific medical wording can create false credibility, but 'prevents every seasonal illness' is an absolute claim that needs extraordinary evidence.",
    tip: "Health claims should be checked against regulator approvals, clinical evidence, and medical-institution sources. Be cautious with cure-all promises.",
    status: "published",
    sensitive: true,
    publishDate,
  },
  {
    title: "[DEMO] Blue Whale Bank lowers fees for small interbank transfers",
    summary:
      "A fictional finance brief says Blue Whale Bank will reduce fees for interbank transfers under 10,000 credits to one credit per transfer next month.",
    imageUrl: "https://example.com/demo/transfer-fee.jpg",
    imageCredit,
    verdict: "real",
    category: "finance",
    difficulty: 2,
    sourceName,
    sourceUrl,
    evidence:
      "In this demo setting, the fee change appears in the bank's announcement, public fee schedule, and customer-service script with the same effective date and scope.",
    misleadingPoints:
      "Routine fee changes can be reframed as dramatic financial news. The practice point is to confirm the exact numbers and conditions.",
    tip: "For finance claims, return to the institution's official notice and compare the original figures, dates, and eligibility limits.",
    status: "published",
    sensitive: true,
    publishDate,
  },
  {
    title: "[DEMO] Starfield Assembly passes bill to suspend gravity every Wednesday",
    summary:
      "A fictional political item says the Starfield Assembly approved a bill letting residents float for three free hours every Wednesday.",
    imageUrl: "https://example.com/demo/gravity-law.jpg",
    imageCredit,
    verdict: "satire",
    category: "politics",
    difficulty: 2,
    sourceName,
    sourceUrl,
    evidence:
      "The assembly and bill are fictional demo material. The source page labels the item as satire training, and no legislative record exists.",
    misleadingPoints:
      "The post borrows bill numbers, votes, and parliamentary language, but the central claim has no real-world verifiability.",
    tip: "For political news, check official agendas, bill text, and multiple reliable outlets. Formal wording is not a substitute for evidence.",
    status: "published",
    sensitive: true,
    publishDate,
  },
  {
    title: "[DEMO] Old River Museum displays a bronze pot that recites poetry",
    summary:
      "A fictional history story claims an ancient bronze pot can recite poems under moonlight and has drawn long museum lines.",
    imageUrl: "https://example.com/demo/poem-pot.jpg",
    imageCredit,
    verdict: "fake",
    category: "history",
    difficulty: 2,
    sourceName,
    sourceUrl,
    evidence:
      "The museum notice, excavation report, and exhibit list are fictional demo content. There is no artifact number or academic paper.",
    misleadingPoints:
      "The story uses archaeology language and visitor details to feel vivid while offering no traceable collection or scholarly source.",
    tip: "For museum and archaeology claims, check museum pages, exhibit catalogs, official excavation releases, and named experts.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] AI-generated alpine image miscaptioned as a real marshmallow mountain",
    summary:
      "A fictional social post presents a training illustration as a newly discovered marshmallow-shaped mountain and adds a made-up travel route.",
    imageUrl: "https://example.com/demo/candy-mountain.jpg",
    imageCredit,
    verdict: "misleading",
    category: "ai_image",
    difficulty: 3,
    sourceName,
    sourceUrl,
    evidence:
      "The original image is labeled in the demo asset library as an AI training illustration, not news photography. The place name and route are fictional.",
    misleadingPoints:
      "The image has a photographic feel, but the terrain, lighting, and caption do not match a real documented landscape.",
    tip: "For striking images, check the original source, metadata, reverse-image results, and visual details before sharing.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Morningstar Cinema offers half-price weekday matinees",
    summary:
      "A fictional entertainment notice says Morningstar Cinema will discount all weekday screenings before noon, with member points still accepted.",
    imageUrl: "https://example.com/demo/morning-discount.jpg",
    imageCredit,
    verdict: "real",
    category: "entertainment",
    difficulty: 1,
    sourceName,
    sourceUrl,
    evidence:
      "In this demo setting, the promotion appears consistently on the cinema's official account, ticketing app, and lobby posters.",
    misleadingPoints:
      "Promotion posts can be true but still get exaggerated into claims like 'all screenings are free.' The checkout page is the final check.",
    tip: "For discounts, trust the official ticketing channel over reposted wording when the two disagree.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Deep Sea Lab claims coral can send emoji-style light signals",
    summary:
      "A fictional science article says coral sends glowing emoji patterns and that researchers have received a smile signal.",
    imageUrl: "https://example.com/demo/emoji-coral.jpg",
    imageCredit,
    verdict: "fake",
    category: "science",
    difficulty: 3,
    sourceName,
    sourceUrl,
    evidence:
      "The lab, paper title, and data are fictional demo content. There is no journal article, preprint, or research-institution release.",
    misleadingPoints:
      "The article uses scientific words such as team, signal, and lab without methods, samples, data, or peer review.",
    tip: "For science news, trace the paper, institution release, and methods. Do not treat human-like descriptions as evidence.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Southbridge City replaces traffic lights with riddle lights",
    summary:
      "A fictional city story says drivers must answer riddles before crossing intersections and that commute efficiency tripled on day one.",
    imageUrl: "https://example.com/demo/riddle-light.jpg",
    imageCredit,
    verdict: "satire",
    category: "society",
    difficulty: 2,
    sourceName,
    sourceUrl,
    evidence:
      "Southbridge City, the traffic trial, and the commute data are fictional demo material. The source page labels it as satire training.",
    misleadingPoints:
      "The story wraps an absurd policy in civic language and performance metrics, but there is no verifiable pilot announcement.",
    tip: "For city-policy claims, check government websites, procurement records, and reliable local reporting, especially when results sound dramatic.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] FrostChip promises computers get cheaper when stored in refrigerators",
    summary:
      "A fictional tech-marketing post says a new chip makes computer prices automatically drop as the surrounding temperature falls.",
    imageUrl: "https://example.com/demo/frost-chip.jpg",
    imageCredit,
    verdict: "fake",
    category: "tech",
    difficulty: 4,
    sourceName,
    sourceUrl,
    evidence:
      "The chip model, manufacturer, and demo video are fictional. There are no supply-chain records, certifications, or independent reviews.",
    misleadingPoints:
      "The headline mixes temperature, performance, and pricing into one confusing claim, using technical language to create novelty.",
    tip: "Separate hardware capability, retail pricing, and promotions. Each one needs different evidence.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Future Elementary pilots digital homework books with parent review logs",
    summary:
      "A fictional education story says Future Elementary is piloting digital homework books in three grades, with parents able to view submission and grading records.",
    imageUrl: "https://example.com/demo/e-homework.jpg",
    imageCredit,
    verdict: "real",
    category: "society",
    difficulty: 3,
    sourceName,
    sourceUrl,
    evidence:
      "In this demo setting, the pilot has a school notice, parent-meeting materials, and a district filing number that define the scope and timeline.",
    misleadingPoints:
      "Real pilots are often reframed as system-wide mandates. The practice point is to separate a limited trial from full rollout.",
    tip: "For education-policy claims, check whether the wording says pilot or full implementation, then verify the issuing body and scope.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Silverleaf Fund says moon phases can predict the stock market",
    summary:
      "A fictional investment post claims a fund uses a moon-phase model to forecast market moves and invites readers into a private trial group.",
    imageUrl: "https://example.com/demo/moon-fund.jpg",
    imageCredit,
    verdict: "misleading",
    category: "finance",
    difficulty: 4,
    sourceName,
    sourceUrl,
    evidence:
      "The fund name, performance record, and trial group are fictional demo content. There is no registration, audit report, or compliant disclosure.",
    misleadingPoints:
      "The post packages random correlation as a predictive model and uses 'accurate' language plus a group invite to push immediate action.",
    tip: "For investment claims, verify registration, risk disclosures, and long-term auditable performance. Be cautious with mystery models and private groups.",
    status: "published",
    sensitive: true,
    publishDate,
  },
  {
    title: "[DEMO] City health office reports summer drink inspection with 97% pass rate",
    summary:
      "A fictional health bulletin says a city office inspected 120 summer beverage batches, found 116 compliant, and removed four with excessive bacteria counts.",
    imageUrl: "https://example.com/demo/drink-inspection.jpg",
    imageCredit,
    verdict: "real",
    category: "health",
    difficulty: 3,
    sourceName,
    sourceUrl,
    evidence:
      "In this demo setting, the bulletin includes the full batch list, sample IDs, and enforcement decisions on the health office website.",
    misleadingPoints:
      "Such bulletins are often rewritten as citywide panic stories. The practice point is to return to the denominator and original data.",
    tip: "For public-health reports, compare the count and the denominator. 'Four failed batches' and '97% passed' can describe the same dataset.",
    status: "published",
    sensitive: true,
    publishDate,
  },
  {
    title: "[DEMO] Cloud Stage says audience comments will generate actors in real time",
    summary:
      "A fictional entertainment article says a new show has no cast list because characters will appear instantly from audience comments.",
    imageUrl: "https://example.com/demo/comment-actors.jpg",
    imageCredit,
    verdict: "misleading",
    category: "entertainment",
    difficulty: 3,
    sourceName,
    sourceUrl,
    evidence:
      "The demo source explains this is concept marketing, not a released show. There is no official streaming page or production announcement.",
    misleadingPoints:
      "The headline drops the word concept and presents a creative pitch as an already working product feature.",
    tip: "For entertainment technology, distinguish concept videos, tests, and launched services. Look for an accessible work or official release.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Ancient map marks a tunnel to a spare sun",
    summary:
      "A fictional history post claims an old map records the location of a spare sun and that an excavation team is preparing to open the tunnel.",
    imageUrl: "https://example.com/demo/backup-sun.jpg",
    imageCredit,
    verdict: "fake",
    category: "history",
    difficulty: 5,
    sourceName,
    sourceUrl,
    evidence:
      "The map, excavation team, and spare sun are fictional demo material. There is no collection record, excavation report, or scholarly citation.",
    misleadingPoints:
      "The post mixes mystery storytelling with archaeology terms, using 'ancient map' as an authority signal without a source.",
    tip: "For historical oddities, trace the original document or collection record. If the source cannot be located, do not repeat it as fact.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] AI portrait packaged as official photo of a new underwater-city mayor",
    summary:
      "A fictional political social post presents a generated portrait as the official photo of a newly elected mayor of an underwater city.",
    imageUrl: "https://example.com/demo/ai-mayor.jpg",
    imageCredit,
    verdict: "misleading",
    category: "ai_image",
    difficulty: 4,
    sourceName,
    sourceUrl,
    evidence:
      "The image comes from the demo AI asset library. The person and underwater city do not exist, and there is no election notice or government record.",
    misleadingPoints:
      "The portrait uses an official-looking composition, which can make it feel authentic when the caption omits that it was generated.",
    tip: "For images of public figures, verify official channels, original image sources, and generation artifacts. Do not rely on portrait style alone.",
    status: "published",
    sensitive: true,
    publishDate,
  },
  {
    title: "[DEMO] Glasslight Observatory tracks new near-Earth asteroid with no impact risk",
    summary:
      "A fictional science report says Glasslight Observatory observed a near-Earth asteroid about 40 meters wide, with orbital calculations showing no impact risk for the next century.",
    imageUrl: "https://example.com/demo/asteroid-watch.jpg",
    imageCredit,
    verdict: "real",
    category: "science",
    difficulty: 4,
    sourceName,
    sourceUrl,
    evidence:
      "In this demo setting, the observation was submitted to an international minor-planet database and independently checked by several observatories.",
    misleadingPoints:
      "Asteroid discoveries are often turned into alarmist headlines. The useful check is the original risk assessment from the relevant institution.",
    tip: "For astronomy and disaster-related stories, read the authority's original assessment. 'Observed near Earth' does not mean 'dangerous.'",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] SparkWorks launches office software that turns meetings into cake",
    summary:
      "A fictional business-tech release says the software converts meeting notes into cake and delivers slices to each attendee's desk.",
    imageUrl: "https://example.com/demo/cake-meeting.jpg",
    imageCredit,
    verdict: "satire",
    category: "tech",
    difficulty: 2,
    sourceName,
    sourceUrl,
    evidence:
      "The company and software are fictional demo material. The source page labels the item as satire training and has no product page or download.",
    misleadingPoints:
      "The article imitates SaaS launch language, using efficiency and automation terms to hide an impossible feature.",
    tip: "For product news, check the company site, documentation, pricing page, and customer evidence, especially when the feature sounds too neat.",
    status: "published",
    sensitive: false,
    publishDate,
  },
  {
    title: "[DEMO] Rainbow Town votes to rename Tuesday as Tomato Day",
    summary:
      "A fictional local story says Rainbow Town passed a public vote and that calendar apps will replace the name Tuesday everywhere.",
    imageUrl: "https://example.com/demo/tomato-day.jpg",
    imageCredit,
    verdict: "real",
    category: "society",
    difficulty: 3,
    sourceName,
    sourceUrl,
    evidence:
      "Inside this fictional demo world, the event has a consistent source chain: a town notice, meeting minutes, and local calendar-update guidance.",
    misleadingPoints:
      "The event sounds odd, but the training point is not to decide by instinct alone. Look for a consistent, traceable source chain.",
    tip: "Even when a headline sounds strange, verify the evidence path first. Truth depends on source quality, not gut feeling.",
    status: "published",
    sensitive: false,
    publishDate,
  },
];

async function seed() {
  db.delete(cardFeedback).run();
  db.delete(judgments).run();
  db.delete(cards).run();
  db.insert(cards).values(demoCards).run();

  console.log(`Seeded ${demoCards.length} published demo cards.`);
}

seed();
