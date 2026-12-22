import "./env.ts";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.ts";
import { fromInputValue, toInputValue } from "../lib/rules.ts";

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  console.error("Sample content only goes into a local database.");
  process.exit(1);
}

const email = (name: string) => z.email().default(`${name}@example.com`);
const env = z
  .object({
    TEST_SUPER_ADMIN_EMAIL: email("super"),
    TEST_BRANCH_PRESIDENT_EMAIL: email("president"),
    TEST_CONTENT_MANAGER_EMAIL: email("manager"),
    TEST_STUDENT_EMAIL: email("student"),
    TEST_PASSWORD: z.string().min(12, "Use at least 12 characters"),
  })
  .safeParse(process.env);

if (!env.success) {
  console.error(`Set TEST_PASSWORD in .env.local, then run this again.\n${z.prettifyError(env.error)}`);
  process.exit(1);
}

const inDays = (days: number, hours = 0) => new Date(Date.now() + days * 86_400_000 + hours * 3_600_000);
const at = (days: number, time: string) => fromInputValue(`${toInputValue(inDays(days)).slice(0, 11)}${time}`);
const published = (daysAgo: number) => ({ status: "PUBLISHED" as const, publishedAt: inDays(-daysAgo) });
const passwordHash = await bcrypt.hash(env.data.TEST_PASSWORD, 12);

const TECH = "Sample Institute of Technology";
const UNI = "Sample University";
const branches = [
  { slug: "hyderabad", name: "Hyderabad", college: TECH, color: "azure", description: "The first branch. Weekly build nights and the campus hackathon." },
  { slug: "bengaluru", name: "Bengaluru", college: TECH, color: "magenta", description: "Research reading group on Tuesdays, demos once a month." },
  { slug: "chennai", name: "Chennai", college: TECH, color: "orange", description: null },
  { slug: "pune", name: "Pune", college: UNI, color: "indigo", description: "Mostly first and second years, learning Python together." },
  { slug: "mumbai", name: "Mumbai", college: UNI, color: "coral", description: null },
];
for (const data of branches) await prisma.branch.upsert({ where: { slug: data.slug }, update: data, create: data });
const branchIds = Object.fromEntries((await prisma.branch.findMany()).map(({ slug, id }) => [slug, id]));

const people = [
  { email: env.data.TEST_SUPER_ADMIN_EMAIL, name: "Nisha Verma", role: "SUPER_ADMIN", branch: null },
  { email: env.data.TEST_BRANCH_PRESIDENT_EMAIL, name: "Arjun Das", role: "BRANCH_PRESIDENT", branch: "hyderabad" },
  { email: env.data.TEST_CONTENT_MANAGER_EMAIL, name: "Meera Iyer", role: "CONTENT_MANAGER", branch: "hyderabad" },
  { email: "bengaluru-president@example.com", name: "Kabir Shah", role: "BRANCH_PRESIDENT", branch: "bengaluru" },
  { email: "club-manager@example.com", name: "Leena Thomas", role: "CONTENT_MANAGER", branch: null },
  { email: env.data.TEST_STUDENT_EMAIL, name: "Asha Rao", role: "STUDENT", branch: "hyderabad" },
  { email: "vikram@example.com", name: "Vikram Nair", role: "STUDENT", branch: "bengaluru" },
  { email: "sana@example.com", name: "Sana Khan", role: "STUDENT", branch: "chennai" },
  { email: "rohit@example.com", name: "Rohit Patil", role: "STUDENT", branch: "pune" },
  { email: "divya@example.com", name: "Divya Menon", role: "STUDENT", branch: "hyderabad" },
  { email: "farhan@example.com", name: "Farhan Ali", role: "STUDENT", branch: "mumbai" },
  { email: "tara@example.com", name: "Tara Krishnamurthy-Venkataraman", role: "STUDENT", branch: "bengaluru" },
] as const;
for (const { email, name, role, branch } of people) {
  const data = { name, role, passwordHash, branchId: branch && branchIds[branch], suspendedAt: null };
  await prisma.person.upsert({ where: { email }, update: data, create: { ...data, email } });
}
const everyone = await prisma.person.findMany({ select: { id: true, name: true, branchId: true } });
const who = (name: string) => {
  const person = everyone.find((item) => item.name === name)!;
  return { id: person.id, branchId: person.branchId };
};

const profiles = [
  {
    name: "Asha Rao",
    handle: "asha-rao",
    headline: "Second year, building voice apps in Telugu",
    bio: "I like small tools that my grandmother can use. Most of what I build starts with a phone call that went wrong.\n\nLooking for a team for the next hackathon.",
    skills: ["Python", "Speech recognition", "FastAPI", "React", "Prompt design"],
    githubUrl: "https://github.com/example",
    linkedinUrl: "https://www.linkedin.com/in/example",
    websiteUrl: null,
    entries: [
      { kind: "PROJECT", title: "Ration card helpline", detail: "Answers questions about ration cards over a normal phone call.", url: "https://example.com/helpline", when: "November 2026" },
      { kind: "PROJECT", title: "Attendance from a group photo", detail: "Matches faces in a class photo to the roll list.", url: "", when: "July 2026" },
      { kind: "HACKATHON", title: "Two-day campus hackathon", detail: "Second place with a team of three.", url: "", when: "September 2026" },
      { kind: "CERTIFICATION", title: "Introduction to machine learning", detail: "", url: "https://example.com/certificate", when: "May 2026" },
    ],
    isPublic: true,
  },
  {
    name: "Vikram Nair",
    handle: "vikram-nair",
    headline: "Reads papers so you don’t have to",
    bio: "Third year. I write up one paper a week.",
    skills: ["PyTorch", "Transformers", "Evaluation"],
    githubUrl: "https://github.com/example",
    linkedinUrl: null,
    websiteUrl: "https://example.com",
    entries: [{ kind: "ACHIEVEMENT", title: "Paper accepted at a student workshop", detail: "", url: "", when: "October 2026" }],
    isPublic: true,
  },
  { name: "Sana Khan", handle: "sana-khan", headline: "Design and front end", bio: null, skills: ["Figma", "React", "Accessibility"], githubUrl: null, linkedinUrl: null, websiteUrl: null, entries: [], isPublic: true },
  { name: "Rohit Patil", handle: "rohit-patil", headline: "First year, learning Python", bio: null, skills: ["Python"], githubUrl: null, linkedinUrl: null, websiteUrl: null, entries: [], isPublic: true },
  { name: "Tara Krishnamurthy-Venkataraman", handle: "tara-kv", headline: "Runs local models on a six-year-old laptop and writes down every trick that makes it bearable", bio: null, skills: ["Quantization", "llama.cpp", "Rust", "Linux"], githubUrl: null, linkedinUrl: null, websiteUrl: null, entries: [], isPublic: true },
  { name: "Divya Menon", handle: "divya-menon", headline: "Not published yet", bio: null, skills: ["SQL"], githubUrl: null, linkedinUrl: null, websiteUrl: null, entries: [], isPublic: false },
];
for (const { name, ...data } of profiles) {
  const personId = who(name).id;
  await prisma.profile.upsert({ where: { personId }, update: data, create: { ...data, personId } });
}

const from = (name: string) => ({ author: name, submittedById: who(name).id, branchId: who(name).branchId, submittedAt: inDays(-12) });
const articles = [
  {
    title: "Build a question-answering bot over your lecture notes",
    slug: "lecture-notes-bot",
    description: "Split the notes, embed the pieces, fetch the closest ones and let a model answer from them.",
    categoryId: "article-ai-ml",
    ...from("Asha Rao"),
    body: "A model can't answer questions about notes it has never seen. Retrieval fixes that: find the relevant passages first, then ask the model to answer **only** from them.\n\n## Split the notes\n\nKeep each piece to a few paragraphs, with a small overlap so sentences aren't cut off.\n\n```python\ndef split(text, size=800, overlap=100):\n    step = size - overlap\n    return [text[i:i + size] for i in range(0, len(text), step)]\n```\n\n## Find the closest pieces\n\n1. Embed every piece once and store the vectors.\n2. Embed the question.\n3. Take the five nearest pieces.\n\n> If the right passage isn't in those five, no prompt will save the answer.\n\n| Piece size | Good for |\n| --- | --- |\n| 300 characters | Definitions |\n| 800 characters | Explanations |\n\n## Check it\n\nWrite ten questions you already know the answers to and run them after every change.",
    ...published(2),
  },
  {
    title: "Stream model replies in a Next.js app",
    slug: "stream-model-replies",
    description: "Show words as they arrive instead of leaving people looking at a spinner.",
    categoryId: "article-web-dev",
    ...from("Sana Khan"),
    body: "Waiting eight seconds for a full reply feels broken. Streaming the same reply feels quick.\n\n## Return a stream\n\nA route handler can return a `ReadableStream` directly.",
    ...published(6),
  },
  {
    title: "Prompt injection, explained with a to-do app",
    slug: "prompt-injection",
    description: "What happens when the text your model reads contains instructions of its own.",
    categoryId: "article-cybersecurity",
    author: "Leena Thomas",
    body: "A model sees one long piece of text. It has no firm line between your instructions and someone else's.",
    ...published(11),
  },
  {
    title: "What temperature really changes",
    slug: "what-temperature-changes",
    description: "Sampling, from the probabilities up, with numbers you can work out by hand.",
    categoryId: "article-research",
    ...from("Vikram Nair"),
    body: "Temperature rescales the scores before they become probabilities.",
    ...published(15),
  },
  {
    title: "Unfinished draft about agents",
    slug: "unfinished-draft",
    description: "This should never be visible to the public.",
    categoryId: "article-ai-ml",
    author: "Meera Iyer",
    branchId: branchIds.hyderabad,
    body: "Draft.",
    status: "DRAFT" as const,
    publishedAt: null,
  },
  {
    title: "Fine-tuning a small model on class group chats",
    slug: "fine-tuning-group-chats",
    description: "What worked, what leaked, and why we threw the first dataset away.",
    categoryId: "article-ai-ml",
    ...from("Asha Rao"),
    body: "We started with nine thousand messages and permission from everyone in the group.\n\n## Cleaning\n\nNames came out first.",
    status: "SUBMITTED" as const,
    submittedAt: inDays(-6),
    publishedAt: null,
  },
  {
    title: "A reading list for attention",
    slug: "reading-list-attention",
    description: "Six papers in the order I wish I had read them.",
    categoryId: "article-research",
    ...from("Divya Menon"),
    body: "Start with the pictures, then the maths.",
    status: "SUBMITTED" as const,
    submittedAt: inDays(-1),
    publishedAt: null,
  },
  {
    title: "Why my chatbot forgot my name",
    slug: "chatbot-forgot-my-name",
    description: "Context windows, explained by losing an argument with a chatbot.",
    categoryId: "article-ai-ml",
    ...from("Asha Rao"),
    body: "It knew my name for eleven messages.",
    status: "CHANGES" as const,
    submittedAt: inDays(-4),
    publishedAt: null,
    reviewNote: "Good story. Please add one example with real token counts, and say which model you used.",
  },
];

const updates = [
  { id: "sample-update-1", title: "Lab access is open until 9 pm this month", description: "Bring your college ID. The last hour is quiet time for people writing up projects.", source: null, externalUrl: null, categoryId: "update-announcement", branchId: branchIds.hyderabad, isFeatured: false, ...published(0) },
  { id: "sample-update-2", title: "Club photo day is on Friday", description: "Every branch takes one photo at 4 pm, and we put them side by side.", source: null, externalUrl: null, categoryId: "update-announcement", branchId: null, isFeatured: false, ...published(2) },
  { id: "sample-update-3", title: "Reading group moves to Tuesdays", description: "Same room, one hour later than before.", source: null, externalUrl: null, categoryId: "update-announcement", branchId: branchIds.bengaluru, isFeatured: false, ...published(3) },
  { id: "sample-update-4", title: "National student AI hackathon", description: "Teams of two to four build a working prototype over a weekend. Finals are in person.", source: "Sample Source", externalUrl: "https://example.com/hackathon", categoryId: "update-hackathon", branchId: null, deadline: at(4, "23:59"), isFeatured: true, ...published(1) },
  { id: "sample-update-5", title: "Image classification challenge", description: "Classify crop diseases from phone photos. Open to beginners.", source: "Sample Source", externalUrl: "https://example.com/challenge", categoryId: "update-competition", branchId: null, deadline: at(19, "23:59"), isFeatured: false, ...published(3) },
  { id: "sample-update-6", title: "Open-source summer programme", description: "Paid mentorship for students contributing to open-source machine learning tools.", source: "Sample Source", externalUrl: "https://example.com/programme", categoryId: "update-opportunity", submittedById: who("Rohit Patil").id, branchId: branchIds.pune, deadline: at(6, "23:59"), isFeatured: false, ...published(4) },
  { id: "sample-update-7", title: "A new open-weights model is out", description: "Small enough to run on a laptop, with a licence that allows commercial use.", source: "Sample Source", externalUrl: "https://example.com/model", categoryId: "update-genai", branchId: null, isFeatured: false, ...published(5) },
  { id: "sample-update-8", title: "Last month’s data sprint", description: "Entries have closed. Results are on the organiser’s page.", source: "Sample Source", externalUrl: "https://example.com/sprint", categoryId: "update-competition", branchId: null, deadline: at(-3, "23:59"), isFeatured: false, ...published(20) },
  { id: "sample-update-9", title: "Summer internship on speech models", description: "Eight weeks, paid, open to second and third years.", source: "Sample Source", externalUrl: "https://example.com/internship", categoryId: "update-opportunity", submittedById: who("Asha Rao").id, branchId: branchIds.hyderabad, deadline: at(12, "23:59"), isFeatured: false, status: "SUBMITTED" as const, submittedAt: inDays(-2) },
];

const events = [
  { title: "Build Night: ship a chatbot in three hours", slug: "build-night", description: "Pick a small problem, pair up and leave with something that runs.\n\nMentors will be around all evening.", categoryId: "event-workshop", branchId: branchIds.hyderabad, startAt: at(3, "17:00"), endAt: at(3, "20:00"), venue: "Lab 2, main block", eligibility: "Any student. No experience needed.", requirements: "A laptop with Python installed.", regMode: "SITE" as const, regStatus: "OPEN" as const, capacity: 40, waitlist: true, ...published(2) },
  { title: "Two-day campus hackathon", slug: "campus-hackathon", description: "Teams are building right now. Demos are tomorrow.", categoryId: "event-hackathon", branchId: branchIds.bengaluru, startAt: inDays(0, -5), endAt: inDays(1, 5), venue: "Main hall", regMode: "SITE" as const, regStatus: "CLOSED" as const, ...published(12) },
  { title: "Paper night: small models that beat big ones", slug: "paper-night", description: "Read one paper before you come. We’ll take it apart together.", categoryId: "event-seminar", branchId: branchIds.bengaluru, startAt: at(8, "18:00"), endAt: at(8, "19:30"), venue: "Library, second floor", regMode: "NONE" as const, regStatus: "OPEN" as const, ...published(4) },
  { title: "Inter-branch demo day", slug: "demo-day", description: "Every branch shows its two best projects, five minutes each.", categoryId: "event-seminar", branchId: null, startAt: at(21, "14:00"), endAt: at(21, "18:00"), venue: "https://example.com/meet", regMode: "SITE" as const, regStatus: "OPEN" as const, ...published(5) },
  { title: "Python from zero", slug: "python-from-zero", description: "Four evenings for first years. Start here if you have never written code.", categoryId: "event-workshop", branchId: branchIds.pune, startAt: at(34, "17:30"), endAt: at(37, "19:30"), venue: "Seminar room 4", regMode: "SITE" as const, regStatus: "OPEN" as const, capacity: 60, waitlist: true, ...published(6) },
  { title: "How transformers read a sentence", slug: "transformers-seminar", description: "A whiteboard talk on attention, with no slides.", categoryId: "event-seminar", branchId: branchIds.hyderabad, startAt: at(-21, "16:00"), endAt: at(-21, "18:00"), venue: "Lab 2, main block", regMode: "SITE" as const, regStatus: "OPEN" as const, ...published(30) },
];

const projects = [
  { title: "Mess Menu Bot", slug: "sample-mess-menu-bot", description: "Ask what’s for dinner and get the answer from a photo of the noticeboard.", builders: "Asha Rao, Divya Menon", branchId: branchIds.hyderabad, repoUrl: "https://example.com/mess-menu-bot", ...published(8) },
  { title: "Lecture Clipper", slug: "sample-lecture-clipper", description: "Turns a two-hour recording into searchable five-minute clips.", builders: "Vikram Nair", branchId: branchIds.bengaluru, demoUrl: "https://example.com/lecture-clipper", ...published(25) },
  { title: "Bus Late", slug: "sample-bus-late", description: "Learns when the college bus really arrives, from everyone’s phones.", builders: "Sana Khan, Farhan Ali", branchId: branchIds.chennai, ...published(31) },
];

const members = [
  ["Nisha Verma", "Club president", null],
  ["Arjun Das", "Branch president", "hyderabad"],
  ["Kabir Shah", "Branch president", "bengaluru"],
  ["Leena Thomas", "Editor", null],
].map(([name, role, branch], position) => ({
  id: `sample-member-${position}`,
  name: name!,
  role: role!,
  branchId: branch ? branchIds[branch] : null,
  position,
  ...published(30),
}));

const mine = { id: { startsWith: "sample-" } };
await prisma.$transaction([
  prisma.thread.deleteMany({ where: mine }),
  prisma.update.deleteMany({ where: mine }),
  prisma.registration.deleteMany({ where: mine }),
  ...projects.map((data) => prisma.project.upsert({ where: { slug: data.slug }, update: data, create: data })),
  ...members.map((data) => prisma.member.upsert({ where: { id: data.id }, update: data, create: data })),
  ...articles.map((data) => prisma.article.upsert({ where: { slug: data.slug }, update: data, create: data })),
  ...events.map((data) => prisma.event.upsert({ where: { slug: data.slug }, update: data, create: data })),
  prisma.update.createMany({ data: updates }),
]);

const idOf = async (slug: string) => (await prisma.event.findUniqueOrThrow({ where: { slug } })).id;
const [buildNight, demoDay, seminar] = await Promise.all(["build-night", "demo-day", "transformers-seminar"].map(idOf));
const article = await prisma.article.findUniqueOrThrow({ where: { slug: "lecture-notes-bot" } });

const places = [
  ["Asha Rao", buildNight, "CONFIRMED", null],
  ["Divya Menon", buildNight, "CONFIRMED", null],
  ["Vikram Nair", buildNight, "CONFIRMED", null],
  ["Asha Rao", demoDay, "CONFIRMED", null],
  ["Asha Rao", seminar, "CONFIRMED", inDays(-21)],
  ["Vikram Nair", seminar, "CONFIRMED", inDays(-21)],
] as const;
const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
await prisma.registration.createMany({
  data: places.map(([name, eventId, status, attendedAt], i) => ({
    id: `sample-registration-${i}`,
    code: `SAMPLE22222${letters[i]}22`.replace("L", "K"),
    name,
    email: `${name.split(" ")[0].toLowerCase()}@example.com`,
    eventId,
    status,
    attendedAt,
    personId: who(name).id,
    branchId: who(name).branchId,
  })),
});

const by = (name: string) => ({ authorId: who(name).id, branchId: who(name).branchId });
const threads = [
  {
    id: "sample-thread-1",
    title: "Do I need a GPU for the Build Night project?",
    body: "My laptop has 8 GB of RAM and no graphics card. Can I still run something useful, or should I pair up?",
    eventId: buildNight,
    ...by("Rohit Patil"),
    createdAt: inDays(-2),
    lastPostAt: inDays(0, -3),
    replies: [
      ["Divya Menon", "You’ll be fine. Most teams last time called a hosted model and only ran the front end locally.", -1.6],
      ["Arjun Das", "We’ll also have **four lab machines** with GPUs. First come, first served.\n\n- Lab 2, by the window\n- Ask me for the login", -1.2],
      ["Tara Krishnamurthy-Venkataraman", "8 GB runs a 3B model with `llama.cpp` if you close the browser. I can show you.", -0.125],
    ],
  },
  {
    id: "sample-thread-2",
    title: "Looking for one more person for the national hackathon",
    body: "We’re two people from Chennai. We have a designer and someone who can train models. We need a back-end person.",
    updateId: "sample-update-4",
    ...by("Sana Khan"),
    createdAt: inDays(-1),
    lastPostAt: inDays(0, -8),
    replies: [["Farhan Ali", "I can do the back end. Is it a problem that I’m in Mumbai?", -0.4]],
  },
  {
    id: "sample-thread-3",
    title: "How big should the overlap be for code instead of prose?",
    body: "The article uses 100 characters. My notes are half code, and functions keep getting cut in two.",
    articleId: article.id,
    ...by("Vikram Nair"),
    createdAt: inDays(-1.5),
    lastPostAt: inDays(-1),
    replies: [["Asha Rao", "Split on function boundaries first, then by size. I’ll add that to the article.", -1]],
  },
  {
    id: "sample-thread-4",
    title: "What should each branch bring to demo day?",
    body: "Five minutes is short. Slides or live demo?",
    eventId: demoDay,
    ...by("Kabir Shah"),
    createdAt: inDays(-4),
    lastPostAt: inDays(-4),
    lockedAt: inDays(-3),
    replies: [],
  },
] as const;
for (const { replies, ...thread } of threads) {
  await prisma.thread.create({
    data: {
      ...thread,
      replies: {
        create: replies.map(([name, body, days], i) => ({
          id: `sample-reply-${thread.id.at(-1)}-${i}`,
          body,
          ...by(name),
          createdAt: inDays(days),
        })),
      },
    },
  });
}
await prisma.reply.create({
  data: { id: "sample-reply-spam", threadId: "sample-thread-2", body: "Cheap certificates, message me now!!", ...by("Farhan Ali"), createdAt: inDays(-0.3) },
});
await prisma.report.createMany({
  data: ["Asha Rao", "Vikram Nair"].map((name) => ({ replyId: "sample-reply-spam", reporterId: who(name).id, reason: "SPAM" })),
});

await prisma.$disconnect();
console.log(`Added sample content. Sign in as ${people.slice(0, 3).map(({ email }) => email).join(", ")} or ${env.data.TEST_STUDENT_EMAIL} with TEST_PASSWORD.`);
