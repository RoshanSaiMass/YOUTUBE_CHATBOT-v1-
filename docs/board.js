const sections = {
  overview: { title: "Overview", icon: "⌂", group: "Workspace" },
  skills: { title: "Skills", icon: "∷", description: "Languages, tools and areas of practice." },
  projects: { title: "Projects", icon: "▤", description: "Selected builds and competition prototypes." },
  research: { title: "Research", icon: "◇", group: "Research", description: "Publications and research contributions." },
  interests: { title: "Research interests", icon: "◎", description: "Ideas I’m interested in exploring." },
  ongoing: { title: "Ongoing research", icon: "◌", description: "What I’m investigating now." },
  education: { title: "Education", icon: "⊞", group: "About Sai" },
  activities: { title: "Outside coding", icon: "✳", description: "Sports, clubs and interests beyond the computer." },
  books: { title: "Books", icon: "▥", description: "Technical books I’ve read." },
  achievements: { title: "Achievements", icon: "☆" },
  github: { title: "GitHub", icon: "↗", group: "Links", href: profile.github },
  contact: { title: "Contact", icon: "✉" }
};

const section = document.querySelector("#section");
const messages = document.querySelector("#messages");
const menu = document.querySelector(".menu-toggle");
const questionInput = document.querySelector("#question");
const nav = document.querySelector("#sections");
let currentSection;
let lastTopic;

function add(tag, parent, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  parent.append(element);
  return element;
}

function link(parent, label, href, className) {
  const anchor = add("a", parent, className, label);
  anchor.href = href;
  return anchor;
}

function cardGrid(parent, entries) {
  const grid = add("div", parent, "cards");
  for (const entry of entries) {
    const card = add("article", grid, "card");
    if (entry.tag) add("span", card, "tag", entry.tag);
    add("h3", card, "", entry.title);
    if (entry.text) add("p", card, "", entry.text);
    if (entry.chips) {
      const chips = add("div", card, "chips");
      for (const chip of entry.chips) add("span", chips, "", chip);
    }
    if (entry.repo) link(card, "View repository ↗", `${profile.github}/${entry.repo}`);
    if (entry.url) link(card, `${entry.link} ↗`, entry.url);
  }
}

function groupHeading(parent, text, href) {
  const row = add("div", parent, "section-line");
  add("h2", row, "", text);
  if (href) link(row, "View all →", href);
}

function focusChat() {
  questionInput.scrollIntoView({ block: "center", behavior: reducedMotion.matches ? "instant" : "smooth" });
  questionInput.focus({ preventScroll: true });
}

function overview() {
  const hero = add("div", section, "hero");
  const copy = add("div", hero, "hero-copy");
  add("p", copy, "eyebrow", profile.role);
  const title = add("h1", copy);
  title.setAttribute("aria-label", profile.name);
  add("span", title, "", "Sai Sarvesh");
  add("br", title);
  add("span", title, "", "Thatoi");
  add("p", copy, "intro-text", profile.bio);
  const actions = add("div", copy, "hero-actions");
  link(actions, "Explore projects →", "#projects", "action");
  const ask = add("button", actions, "action secondary", "Ask Sai");
  ask.type = "button";
  ask.onclick = focusChat;
  const portrait = add("button", hero, "portrait");
  portrait.type = "button";
  portrait.setAttribute("aria-label", "ASCII portrait of Sai Sarvesh Thatoi. Hi, I’m Sai. Wanna chat?");
  add("canvas", portrait).setAttribute("aria-hidden", "true");
  add("span", portrait, "portrait-tip", "Hi, I’m Sai. Wanna chat?");
  portrait.onclick = focusChat;
  groupHeading(section, "Featured work", "#projects");
  cardGrid(section, profile.projects.slice(0, 2));
  groupHeading(section, "Ongoing research", "#ongoing");
  cardGrid(section, profile.ongoing);
}

function contactCards() {
  return [
    { title: "Email", text: "Reach out about roles, research or collaboration.", url: `mailto:${profile.email}`, link: profile.email },
    { title: "LinkedIn", text: "Connect with Sai on LinkedIn.", url: profile.linkedin, link: "LinkedIn" },
    { title: "GitHub", text: "Browse repositories and open source work.", url: profile.github, link: "GitHub" },
    { title: "Competitive programming", url: profile.codeforces, link: "Codeforces" }
  ];
}

function render(key) {
  section.replaceChildren();
  document.querySelector("#breadcrumb").textContent = sections[key].title;
  for (const navLink of nav.querySelectorAll("[data-section]")) {
    if (navLink.dataset.section === key) navLink.setAttribute("aria-current", "page");
    else navLink.removeAttribute("aria-current");
  }
  if (key === "overview") {
    overview();
    return;
  }
  const heading = add("div", section, "section-head");
  add("h1", heading, "", sections[key].title);
  if (sections[key].description) add("p", heading, "", sections[key].description);
  if (key === "contact") {
    add("p", heading, "", profile.availability.label);
    cardGrid(section, contactCards());
  } else if (key === "projects") {
    groupHeading(section, "Independent projects");
    cardGrid(section, profile.projects);
    groupHeading(section, "Hackathons, buildathons and tech competitions");
    cardGrid(section, profile.events);
  } else {
    cardGrid(section, profile[key]);
    if (key === "education") {
      groupHeading(section, "Certifications and courses");
      cardGrid(section, profile.courses);
    }
  }
}

function animateSection() {
  const heading = section.querySelector("h1");
  if (!heading) return;
  if (!heading.querySelector(".glyph")) animateHeading(heading);
  const portrait = section.querySelector(".portrait canvas");
  scatterTo(section.firstElementChild, portrait ? 1100 : 550);
  if (portrait) animatePortrait(portrait, true);
}

function route(initial = false) {
  const hash = location.hash.slice(1);
  const key = Object.hasOwn(sections, hash) && !sections[hash].href ? hash : "overview";
  if (key === currentSection) return;
  currentSection = key;
  menu.setAttribute("aria-expanded", "false");
  render(key);
  if (initial) {
    const portrait = section.querySelector(".portrait canvas");
    if (portrait) animatePortrait(portrait, false);
    playIntro(animateSection);
  } else {
    window.scrollTo(0, 0);
    document.querySelector("main").focus({ preventScroll: true });
    animateSection();
  }
}

const topics = [
  { key: "contact", match: /contact|email|e-mail|reach|linkedin|hire|collaborat|opportunit|open to work|available|availability/ },
  { key: "achievements", match: /award|achiev|jee\b|rank|leet ?code|codeforces|olympiad|competitive programming/ },
  { key: "events", match: /buildathon|hackathon|techathon|e.yantra|nasiko|hr agent|recruit/ },
  { key: "research", match: /publication|published|cardiovascular|paper|doi|springer/ },
  { key: "ongoing", match: /ongoing|currently|peft|fine.tun|stitch|layer substitution|working on|right now|current research/ },
  { key: "interests", match: /research interest|areas of research/ },
  { key: "researchSummary", match: /research/ },
  { key: "education", match: /educat|iit|dharwad|college|degree|gradua|cours|study|studies|school|gpa|cpi|semester/ },
  { key: "skills", match: /skill|stack|tools|framework|programming language|programming in|libraries|python|keras|pytorch|tensorflow|languages|langchain/ },
  { key: "books", match: /book|read|géron|geron|skiena/ },
  { key: "activities", match: /outside|hobb|sport|football|badminton|cricket|squash|music|rhapsody|nss|free time|for fun|what (does he|do you|does sai) like/ },
  { key: "projects", match: /project|built|build|portfolio|repos|made|work samples/ },
  { key: "github", match: /github|open source/ },
  { key: "bio", match: /about (sai|him|you)|introduc|who (is|are)|background|^hi\b|^hey\b|^hello\b/ }
];
const specific = [
  [/transformer|attention/, profile.projects[0]],
  [/youtube|\bytc\b|transcript|rag chatbot/, profile.projects[1]],
  [/dog|cat classifier/, profile.projects[2]],
  [/waste|recyclable/, profile.projects[3]],
  [/brain tumor|brain tumour|\bmri\b/, profile.projects[4]],
  [/churn/, profile.projects[5]],
  [/mnist|handwritten/, profile.projects[6]],
  [/titanic/, profile.projects[7]]
];

function answer(query) {
  const text = query.toLowerCase().trim();
  const matched = specific.filter(([pattern]) => pattern.test(text)).map(([, entry]) => entry);
  if (matched.length) {
    lastTopic = "projects";
    return {
      text: matched.map(entry => `${entry.title} — ${entry.text}`).join("\n\n"),
      links: matched.filter(entry => entry.repo).map(entry => [entry.title, `${profile.github}/${entry.repo}`])
    };
  }
  const found = topics.filter(topic => topic.match.test(text));
  let keys = found.map(topic => topic.key);
  if (keys.includes("events")) keys = keys.filter(key => key !== "achievements" && key !== "projects");
  if (keys.includes("activities")) keys = keys.filter(key => key !== "interests");
  if (keys.some(key => ["ongoing", "interests", "research"].includes(key))) keys = keys.filter(key => key !== "researchSummary");
  if (keys.length > 1) keys = keys.filter(key => key !== "bio");
  if (!keys.length && lastTopic && /more|details|examples|which ones|tell me about (that|those)|what else/.test(text)) keys = [lastTopic];
  if (!keys.length) return { text: "I can help with Sai’s skills, projects, research, studies, books, sports, or contact details. Try “What is Sai working on?”" };
  const links = [];
  const parts = keys.slice(0, 3).map(key => {
    if (key === "contact") {
      links.push(["Email Sai", `mailto:${profile.email}`], ["LinkedIn", profile.linkedin]);
      return `Sai’s work status is “${profile.availability.label}”. You can reach him at ${profile.email}.`;
    }
    if (key === "github") {
      links.push(["GitHub profile", profile.github]);
      return "Sai’s GitHub handle is RoshanSaiMass.";
    }
    if (key === "bio") {
      links.push(["Overview", "#overview"]);
      return `${profile.name} studies Computer Science and Engineering at IIT Dharwad. He builds machine learning systems, implements models from scratch, and explores model adaptation and composition.`;
    }
    if (key === "researchSummary") {
      links.push(["Publications", "#research"], ["Ongoing research", "#ongoing"]);
      return `Sai co-authored “${profile.research[0].title}”. His current work covers ${profile.ongoing.map(entry => entry.title.toLowerCase()).join(", ")}.`;
    }
    const sectionKey = key === "events" ? "projects" : key;
    links.push([key === "events" ? "Event projects" : sections[sectionKey].title, "#" + sectionKey]);
    if (key === "projects") {
      return `Sai’s projects include ${profile.projects.map(entry => entry.title).join(", ")}. Ask about any of them for details.`;
    }
    return profile[key].map(entry => {
      if (entry.chips) return `${entry.title} — ${entry.chips.join(", ")}`;
      return `${entry.title}${entry.tag ? ` (${entry.tag})` : ""} — ${entry.text}`;
    }).join("\n\n");
  });
  lastTopic = keys[0];
  return { text: parts.join("\n\n"), links };
}

function chat(query) {
  const text = query.trim();
  if (!text) return;
  const outgoing = add("div", messages, "message user");
  add("span", outgoing, "sr-only", "You");
  add("p", outgoing, "", text);
  const result = answer(text);
  const reply = add("div", messages, "message bot");
  add("span", reply, "sr-only", "Portfolio assistant");
  add("p", reply, "", result.text);
  for (const [label, href] of result.links || []) link(reply, label, href);
  messages.scrollTop = messages.scrollHeight;
}

for (const [key, item] of Object.entries(sections)) {
  if (item.group) add("p", nav, "nav-group", item.group);
  const anchor = link(nav, "", item.href || "#" + key, "nav-link");
  anchor.dataset.section = key;
  add("span", anchor, "", item.icon).setAttribute("aria-hidden", "true");
  add("span", anchor, "", item.title);
  anchor.addEventListener("click", () => menu.setAttribute("aria-expanded", "false"));
}
const availability = document.querySelector("#availability");
availability.textContent = profile.availability.label;
availability.classList.toggle("open", profile.availability.open);

menu.onclick = () => menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") === "false"));
document.querySelector("#replay").onclick = () => {
  render(currentSection);
  playIntro(animateSection);
};
document.querySelector("#chat-form").addEventListener("submit", event => {
  event.preventDefault();
  chat(questionInput.value);
  questionInput.value = "";
});
for (const button of document.querySelectorAll("[data-question]")) {
  button.onclick = () => chat(button.dataset.question);
}
window.addEventListener("hashchange", () => route());
route(true);
