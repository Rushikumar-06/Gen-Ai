import "dotenv/config";
import { prisma } from "../lib/prisma.ts";

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  console.error("Sample content only goes into a local database.");
  process.exit(1);
}

const inDays = (days: number, hours = 0) => new Date(Date.now() + days * 86_400_000 + hours * 3_600_000);
const published = (daysAgo: number) => ({ status: "PUBLISHED" as const, publishedAt: inDays(-daysAgo) });

const articles = [
  {
    title: "Build a question-answering bot over your lecture notes",
    slug: "lecture-notes-bot",
    description: "Split the notes, embed the pieces, fetch the closest ones and let a model answer from them.",
    categoryId: "article-ai-ml",
    author: "Sample Author",
    body: "A model can't answer questions about notes it has never seen. Retrieval fixes that: find the relevant passages first, then ask the model to answer **only** from them.\n\n## Split the notes\n\nKeep each piece to a few paragraphs, with a small overlap so sentences aren't cut off.\n\n```python\ndef split(text, size=800, overlap=100):\n    step = size - overlap\n    return [text[i:i + size] for i in range(0, len(text), step)]\n```\n\n## Find the closest pieces\n\n1. Embed every piece once and store the vectors.\n2. Embed the question.\n3. Take the five nearest pieces.\n\n> If the right passage isn't in those five, no prompt will save the answer.\n\n| Piece size | Good for |\n| --- | --- |\n| 300 characters | Definitions |\n| 800 characters | Explanations |\n\n## Check it\n\nWrite ten questions you already know the answers to and run them after every change.",
    ...published(2),
  },
  {
    title: "Stream model replies in a Next.js app",
    slug: "stream-model-replies",
    description: "Show words as they arrive instead of leaving people looking at a spinner.",
    categoryId: "article-web-dev",
    author: "Sample Author",
    body: "Waiting eight seconds for a full reply feels broken. Streaming the same reply feels quick.\n\n## Return a stream\n\nA route handler can return a `ReadableStream` directly.",
    ...published(6),
  },
  {
    title: "Prompt injection, explained with a to-do app",
    slug: "prompt-injection",
    description: "What happens when the text your model reads contains instructions of its own.",
    categoryId: "article-cybersecurity",
    author: "Sample Author",
    body: "A model sees one long piece of text. It has no firm line between your instructions and someone else's.",
    ...published(11),
  },
  {
    title: "What temperature really changes",
    slug: "what-temperature-changes",
    description: "Sampling, from the probabilities up, with numbers you can work out by hand.",
    categoryId: "article-ai-ml",
    author: "Sample Author",
    body: "Temperature rescales the scores before they become probabilities.",
    ...published(15),
  },
  {
    title: "Unfinished draft about agents",
    slug: "unfinished-draft",
    description: "This should never be visible to the public.",
    categoryId: "article-ai-ml",
    author: "Sample Author",
    body: "Draft.",
  },
];

const updates = [
  {
    title: "Sample: national student AI hackathon",
    description: "Teams of two to four build a working prototype over a weekend. Finals are in person.",
    source: "Sample Source",
    externalUrl: "https://example.com/hackathon",
    categoryId: "update-hackathon",
    deadline: inDays(4),
    isFeatured: true,
    ...published(1),
  },
  {
    title: "Sample: image classification challenge",
    description: "Classify crop diseases from phone photos. Open to beginners.",
    source: "Sample Source",
    externalUrl: "https://example.com/challenge",
    categoryId: "update-competition",
    deadline: inDays(19),
    ...published(3),
  },
  {
    title: "Sample: open-source summer programme",
    description: "Paid mentorship for students contributing to open-source machine learning tools.",
    source: "Sample Source",
    externalUrl: "https://example.com/programme",
    categoryId: "update-opportunity",
    deadline: inDays(6),
    ...published(4),
  },
  {
    title: "Sample: a new open-weights model is out",
    description: "Small enough to run on a laptop, with a licence that allows commercial use.",
    source: "Sample Source",
    externalUrl: "https://example.com/model",
    categoryId: "update-genai",
    ...published(5),
  },
  {
    title: "Sample: last month's data sprint",
    description: "Entries have closed. Results are on the organiser's page.",
    source: "Sample Source",
    externalUrl: "https://example.com/sprint",
    categoryId: "update-competition",
    deadline: inDays(-3),
    ...published(20),
  },
];

const events = [
  {
    title: "Build Night: ship a chatbot in three hours",
    slug: "build-night",
    description: "Pick a small problem, pair up and leave with something that runs.\n\nMentors will be around all evening.",
    categoryId: "event-workshop",
    startAt: inDays(9),
    endAt: inDays(9, 3),
    venue: "Sample venue, Lab 2",
    eligibility: "Any student. No experience needed.",
    requirements: "A laptop with Python installed.",
    regMode: "LINK" as const,
    registrationUrl: "https://example.com/register",
    regStatus: "OPEN" as const,
    ...published(2),
  },
  {
    title: "Two-day campus hackathon (running now)",
    slug: "campus-hackathon",
    description: "Teams are building right now. Demos are tomorrow.",
    categoryId: "event-hackathon",
    startAt: inDays(0, -5),
    endAt: inDays(1, 5),
    venue: "Sample venue, main hall",
    regStatus: "CLOSED" as const,
    ...published(12),
  },
  {
    title: "How transformers read a sentence",
    slug: "transformers-seminar",
    description: "A whiteboard talk on attention, with no slides.",
    categoryId: "event-seminar",
    startAt: inDays(-21),
    endAt: inDays(-21, 2),
    venue: "https://example.com/meet",
    regMode: "LINK" as const,
    registrationUrl: "https://example.com/register",
    regStatus: "OPEN" as const,
    ...published(30),
  },
];

const projects = [
  {
    title: "Sample: Mess Menu Bot",
    slug: "sample-mess-menu-bot",
    description: "Ask what's for dinner and get the answer from a photo of the noticeboard.",
    builders: "Sample Builder, Another Builder",
    repoUrl: "https://example.com/mess-menu-bot",
    ...published(8),
  },
  {
    title: "Sample: Lecture Clipper",
    slug: "sample-lecture-clipper",
    description: "Turns a two-hour recording into searchable five-minute clips.",
    builders: "Sample Builder",
    demoUrl: "https://example.com/lecture-clipper",
    ...published(25),
  },
];

const members = ["President", "Events lead", "Technical lead", "Design lead"].map((role, position) => ({
  id: `sample-member-${position}`,
  name: `Sample Member ${position + 1}`,
  role,
  position,
  ...published(30),
}));

await prisma.$transaction([
  ...projects.map((data) => prisma.project.upsert({ where: { slug: data.slug }, update: data, create: data })),
  ...members.map((data) => prisma.member.upsert({ where: { id: data.id }, update: data, create: data })),
  ...articles.map((data) => prisma.article.upsert({ where: { slug: data.slug }, update: data, create: data })),
  ...events.map((data) => prisma.event.upsert({ where: { slug: data.slug }, update: data, create: data })),
  prisma.update.deleteMany({ where: { title: { startsWith: "Sample: " } } }),
  prisma.update.createMany({ data: updates }),
]);
await prisma.$disconnect();
console.log("Added sample content");
