// Builds animated profile SVG cards from live GitHub data.
// Local:  GITHUB_TOKEN=... node scripts/build-cards.mjs
// Action: runs daily, commits the refreshed assets.

import { mkdir, writeFile } from "node:fs/promises";

const USER = process.env.PROFILE_USER || "Sodiols";
const TOKEN = process.env.GITHUB_TOKEN || "";
const OUT = "assets";

const C = {
  bg1: "#061018",
  bg2: "#0a2b33",
  stroke: "#1d5a62",
  text: "#ecfeff",
  dim: "#8fb3bb",
  neon: "#22d3ee",
  cyan: "#7af1ff",
};

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const clip = (s, n) => (!s ? "" : s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

// Cut at a word, so a line never ends in the middle of a word.
const clipWords = (s, n) => {
  if (!s || s.length <= n) return s || "";
  const cut = s.slice(0, n - 1);
  const space = cut.lastIndexOf(" ");
  return (space > n * 0.5 ? cut.slice(0, space) : cut).trimEnd() + "…";
};

const HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "profile-cards",
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function rest(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${res.statusText}`);
  return res.json();
}

async function gql(query, variables) {
  if (!TOKEN) return null;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  if (json.errors) return null;
  return json.data;
}

const STYLE = `<style>
  @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
  @keyframes riseIn { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: translateY(0) } }
  @keyframes popIn { from { opacity: 0; transform: scale(0.86) } to { opacity: 1; transform: scale(1) } }
  @keyframes slideIn { from { opacity: 0; transform: translateX(-14px) } to { opacity: 1; transform: translateX(0) } }
  @keyframes glowPulse { 0%, 100% { opacity: 0.35 } 50% { opacity: 0.85 } }
  @keyframes sheen { 0% { transform: translateX(-40%) } 100% { transform: translateX(140%) } }
  @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
  @keyframes growBar { from { width: 0 } }
  .rise { animation: riseIn 0.8s cubic-bezier(.22,.9,.28,1) both }
  .pop { animation: popIn 0.7s cubic-bezier(.22,.9,.28,1) both }
  .slide { animation: slideIn 0.7s cubic-bezier(.22,.9,.28,1) both }
  .fade { animation: fadeIn 0.9s ease-out both }
  .pulse { animation: glowPulse 4.5s ease-in-out infinite }
  .spin { animation: spin 14s linear infinite; transform-origin: center; transform-box: fill-box }
  .sheen { animation: sheen 7s ease-in-out infinite }
  .bar { animation: growBar 1.1s cubic-bezier(.22,.9,.28,1) both }
</style>`;

function frame(w, h, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
${STYLE}
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.bg1}"/>
      <stop offset="0.55" stop-color="#082029"/>
      <stop offset="1" stop-color="${C.bg2}"/>
    </linearGradient>
    <radialGradient id="glowA" cx="0.15" cy="0" r="0.9">
      <stop offset="0" stop-color="${C.neon}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${C.neon}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="0.9" cy="1" r="0.8">
      <stop offset="0" stop-color="#0e7490" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#0e7490" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${C.neon}" stop-opacity="0.95"/>
      <stop offset="0.7" stop-color="${C.neon}" stop-opacity="0.15"/>
      <stop offset="1" stop-color="${C.neon}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="nameGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${C.text}"/>
      <stop offset="0.55" stop-color="${C.cyan}"/>
      <stop offset="1" stop-color="${C.neon}"/>
    </linearGradient>
    <linearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="card"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="20"/></clipPath>
  </defs>
  <g clip-path="url(#card)">
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#bg)"/>
    <ellipse class="pulse" cx="${w * 0.18}" cy="-20" rx="${w * 0.5}" ry="140" fill="url(#glowA)"/>
    <ellipse class="pulse" cx="${w * 0.95}" cy="${h + 30}" rx="${w * 0.45}" ry="130" fill="url(#glowB)" style="animation-delay:1.6s"/>
    <rect x="-200" y="0" width="180" height="${h}" fill="url(#sheenGrad)" class="sheen" opacity="0.5"/>
  </g>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="20" fill="none" stroke="${C.stroke}" stroke-width="1.5"/>
  <g font-family="Segoe UI, -apple-system, Helvetica, Arial, sans-serif" fill="${C.text}">
${inner}
  </g>
</svg>`;
}

// One line that says where I am and how to reach me.
function contactLine(user) {
  const bits = [];
  if (user.location) bits.push(user.location.charAt(0).toUpperCase() + user.location.slice(1));
  if (user.twitter_username) bits.push(`x.com/${user.twitter_username}`);
  if (user.blog) bits.push(user.blog.replace(/^https?:\/\//, ""));
  if (user.email) bits.push(user.email);
  return esc(bits.join(" · "));
}

function heroCard(user, avatar, totals) {
  const w = 900;
  const h = 268;
  const bio = clipWords(user.bio, 66) || "Developer";
  const pills = totals.languages.slice(0, 5).map((l) => l.name);

  let pillX = 232;
  const pillsSvg = pills
    .map((p, i) => {
      const pillW = Math.round(p.length * 7.4) + 30;
      const x = pillX;
      pillX += pillW + 10;
      return `    <g class="pop" style="animation-delay:${(0.35 + i * 0.09).toFixed(2)}s">
      <rect x="${x}" y="120" width="${pillW}" height="28" rx="14" fill="#0f3b44" stroke="#1f6b74"/>
      <text x="${x + pillW / 2}" y="139" text-anchor="middle" font-size="12" fill="${C.neon}">${esc(p)}</text>
    </g>`;
    })
    .join("\n");

  const inner = `    <defs>
      <clipPath id="avatarClip"><circle cx="126" cy="130" r="62"/></clipPath>
      <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${C.cyan}"/>
        <stop offset="0.5" stop-color="${C.neon}"/>
        <stop offset="1" stop-color="#0e7490"/>
      </linearGradient>
    </defs>
    <circle cx="126" cy="130" r="71" fill="none" stroke="#12414a" stroke-width="2"/>
    <g class="spin" style="animation-duration:18s">
      <circle cx="126" cy="130" r="71" fill="none" stroke="url(#ringGrad)" stroke-width="2.5" stroke-dasharray="150 296" stroke-linecap="round"/>
    </g>
    <circle cx="126" cy="130" r="62" fill="#0f3b44"/>
    <image href="data:${avatar}" xlink:href="data:${avatar}" x="64" y="68" width="124" height="124" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" class="fade"/>
    <text x="232" y="62" font-size="12" letter-spacing="4" fill="${C.dim}" class="fade">PROFILE</text>
    <text x="232" y="100" font-size="34" font-weight="700" fill="url(#nameGrad)" class="rise" style="animation-delay:.1s">${esc(user.name || user.login)}</text>
${pillsSvg}
    <text x="232" y="176" font-size="14" fill="${C.dim}" class="fade" style="animation-delay:.5s">${esc(bio)}</text>
    <text x="232" y="202" font-size="13" fill="${C.dim}" class="fade" style="animation-delay:.6s">${contactLine(user)}</text>
    <rect x="232" y="218" width="260" height="2" fill="url(#rule)" class="fade" style="animation-delay:.7s"/>
    <text x="232" y="246" font-size="12" fill="${C.neon}" class="fade" style="animation-delay:.8s">${totals.contributions} contributions · ${user.public_repos} repos · ${totals.stars} stars</text>`;

  return frame(w, h, inner);
}

const LEVEL = ["#0e262d", "#0d4f58", "#1090a2", "#22d3ee", "#7af1ff"];

const levelOf = (n) => (n <= 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// counts: Map of "YYYY-MM-DD" -> number of contributions.
function heatmapCard(counts) {
  const w = 900;
  const h = 268;
  const cell = 12;
  const gap = 2.6;
  const step = cell + gap;
  const x0 = 66;
  const y0 = 100;
  const cols = 53;
  const day = 86400000;

  // Grid: 53 full weeks (Sun..Sat). It starts on the Sunday of the oldest week
  // and stops at today, so each day sits in its own weekday row.
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay() - 7 * (cols - 1));

  let cells = "";
  let monthLabels = "";
  let lastLabelX = -99;
  let total = 0;

  for (let i = 0; i < cols * 7; i++) {
    const d = new Date(start.getTime() + i * day);
    if (d.getTime() > today) break;
    const col = Math.floor(i / 7);
    const row = i % 7;
    const n = counts.get(d.toISOString().slice(0, 10)) || 0;
    total += n;
    const x = (x0 + col * step).toFixed(1);
    const delay = (0.15 + col * 0.012).toFixed(2);
    cells += `    <rect x="${x}" y="${y0 + row * step}" width="${cell}" height="${cell}" rx="2.5" fill="${LEVEL[levelOf(n)]}" class="fade" style="animation-delay:${delay}s"/>\n`;

    // Month name above the first Sunday that falls inside a new month.
    if (row === 0 && col > 0 && col < cols - 1 && d.getUTCDate() <= 7) {
      const lx = x0 + col * step;
      if (lx - lastLabelX >= 34) {
        lastLabelX = lx;
        monthLabels += `    <text x="${lx.toFixed(1)}" y="${y0 - 14}" font-size="10" fill="${C.dim}" class="fade" style="animation-delay:${delay}s">${MONTHS[d.getUTCMonth()]}</text>\n`;
      }
    }
  }

  const dayLabels = ["Mon", "Wed", "Fri"]
    .map((d, i) => `    <text x="30" y="${y0 + (1 + i * 2) * step + 10}" font-size="10" fill="${C.dim}" class="fade">${d}</text>`)
    .join("\n");

  const legend = LEVEL.slice(1)
    .map((c, i) => `    <rect x="${w - 152 + i * 17}" y="${h - 38}" width="12" height="12" rx="2.5" fill="${c}"/>`)
    .join("\n");

  const fmt = (ms) => {
    const d = new Date(ms);
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  };
  const range = `${fmt(start.getTime())} – ${fmt(today)}`;

  const inner = `    <text x="32" y="44" font-size="12" letter-spacing="4" fill="${C.dim}" class="fade">CONTRIBUTION ACTIVITY</text>
    <text x="${w - 32}" y="44" text-anchor="end" font-size="20" font-weight="700" fill="${C.neon}" class="rise" style="animation-delay:.2s">${total}</text>
    <text x="${w - 32}" y="62" text-anchor="end" font-size="11" fill="${C.dim}" class="fade" style="animation-delay:.3s">contributions · ${range}</text>
    <rect x="32" y="56" width="${w - 64}" height="1" fill="url(#rule)" class="fade"/>
${dayLabels}
${monthLabels}${cells}    <text x="${w - 198}" y="${h - 28}" font-size="10" fill="${C.dim}" class="fade">Less</text>
${legend}
    <text x="${w - 32}" y="${h - 28}" text-anchor="end" font-size="10" fill="${C.dim}" class="fade">More</text>`;

  return { svg: frame(w, h, inner), total };
}

const GITHUB_MARK =
  "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z";

// Big, clear link button. The README wraps this image in an <a> tag.
function visitCard(kind) {
  const w = 432;
  const h = 88;
  const isGit = kind === "github";
  const title = isGit ? "GitHub profile" : "My website";
  const sub = isGit ? "github.com/Sodiols" : "sodiol-sayem.vercel.app";
  const hint = isGit ? "Code, repos and stars" : "Projects and contact";
  const icon = isGit
    ? `    <g transform="translate(36.8 34.8) scale(1.15)" fill="${C.neon}"><path d="${GITHUB_MARK}"/></g>`
    : `    <g transform="translate(36 34.5) scale(0.82)" fill="${C.neon}"><path d="M12 2 23 21H1Z"/></g>`;

  const inner = `    <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="16" fill="#0d2830" stroke="#1a4f57"/>
    <rect x="2" y="2" width="${w - 4}" height="3" rx="1.5" fill="url(#rule)" class="fade"/>
    <circle cx="46" cy="44" r="21" fill="#0f3b44" stroke="#1f6b74" class="pop" style="animation-delay:.1s"/>
${icon}
    <text x="80" y="41" font-size="17" font-weight="700" fill="${C.cyan}" class="slide" style="animation-delay:.15s">${esc(title)}</text>
    <text x="80" y="62" font-size="12" fill="${C.text}" opacity="0.9" class="fade" style="animation-delay:.3s">${esc(sub)}</text>
    <text x="80" y="78" font-size="10" fill="${C.dim}" class="fade" style="animation-delay:.4s">${esc(hint)}</text>
    <text x="${w - 22}" y="52" text-anchor="end" font-size="22" fill="${C.neon}" class="slide" style="animation-delay:.45s">→</text>`;

  return frame(w, h, inner);
}

function statsCard(user, repos, totals) {
  const w = 900;
  const h = 250;
  const items = [
    [String(user.public_repos), "Repositories"],
    [String(totals.contributions), "Contributions"],
    [String(totals.stars), "Stars"],
    [String(totals.forks), "Forks"],
    [String(user.followers), "Followers"],
  ];

  const boxW = 156;
  const gap = 17;
  const startX = 32;
  const boxes = items
    .map(([v, l], i) => {
      const x = startX + i * (boxW + gap);
      const size = Math.max(12, Math.min(24, Math.round((boxW - 34) / (String(v).length * 0.74))));
      return `    <g class="pop" style="animation-delay:${(0.15 + i * 0.1).toFixed(2)}s">
      <rect x="${x}" y="74" width="${boxW}" height="74" rx="12" fill="#0d2830" stroke="#1a4f57"/>
      <text x="${x + boxW / 2}" y="110" text-anchor="middle" font-size="${size}" font-weight="700" fill="${C.neon}">${esc(v)}</text>
      <text x="${x + boxW / 2}" y="132" text-anchor="middle" font-size="11" fill="${C.dim}">${esc(l)}</text>
    </g>`;
    })
    .join("\n");

  const shares = totals.languages.slice(0, 4);
  const barW = w - 64;
  let bx = 32;
  const bars = shares
    .map((l, i) => {
      const segW = Math.max(24, Math.round((l.share / 100) * barW));
      const seg = `    <rect x="${bx}" y="186" width="${segW}" height="12" rx="6" fill="${l.color}" class="bar" style="animation-delay:${(0.4 + i * 0.12).toFixed(2)}s"/>`;
      bx += segW + 3;
      return seg;
    })
    .join("\n");

  const labels = shares
    .map((l, i) => {
      const x = 32 + i * 212;
      return `    <g class="fade" style="animation-delay:${(0.6 + i * 0.1).toFixed(2)}s">
      <rect x="${x}" y="210" width="9" height="9" rx="2" fill="${l.color}"/>
      <text x="${x + 15}" y="219" font-size="11" fill="${C.dim}">${esc(l.name)} ${l.share}%</text>
    </g>`;
    })
    .join("\n");

  const inner = `    <text x="32" y="44" font-size="12" letter-spacing="4" fill="${C.dim}" class="fade">POPULATION</text>
    <rect x="32" y="54" width="${w - 64}" height="1" fill="url(#rule)" class="fade"/>
${boxes}
    <text x="32" y="176" font-size="11" letter-spacing="2" fill="${C.dim}" class="fade" style="animation-delay:.3s">LANGUAGE SPLIT</text>
${bars}
${labels}`;

  return frame(w, h, inner);
}

// Short notes for repos that have no description on GitHub yet.
const PROJECT_NOTES = {
  chess: "Chess with matchmaking, private rooms and computer play.",
  Uno: "Real-time UNO with private rooms, quick play and bots.",
  "sodiol-sayem": "Source of my personal website.",
  epicelites: "Official site for Epic Elites, a Free Fire esports team.",
  "minute-tracker": "Desktop app that tracks work sessions, with a Windows installer.",
  turfOS: "Booking and operations app for sports facilities.",
};

function pickProjects(repos) {
  return [...repos]
    .filter((r) => r.name.toLowerCase() !== USER.toLowerCase() && !r.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, 4);
}

function agoText(iso) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "Updated today";
  if (days === 1) return "Updated yesterday";
  if (days < 30) return `Updated ${days} days ago`;
  if (days < 365) return `Updated ${Math.floor(days / 30)} months ago`;
  return `Updated ${Math.floor(days / 365)} years ago`;
}

// Readable names for the repos, taken from their own README titles.
const PROJECT_TITLES = {
  chess: "Gambit",
  Uno: "We Play UNO",
  epicelites: "Epic Elites",
};

// One project card. The README wraps each one in a link to its repo.
function projectTile(repo) {
  const w = 432;
  const h = 126;
  const title = PROJECT_TITLES[repo.name] || repo.name;
  const desc = clipWords(repo.description || PROJECT_NOTES[repo.name] || "Open the repo to see the code.", 60);
  const lang = repo.language || "Code";
  const color = LANG_COLORS[lang] || LANG_COLORS.Other;

  const inner = `    <rect x="20" y="18" width="4" height="${h - 42}" rx="2" fill="${C.neon}" opacity="0.9" class="fade"/>
    <text x="36" y="42" font-size="18" font-weight="700" fill="${C.cyan}" class="slide" style="animation-delay:.1s">${esc(title)}</text>
    <text x="36" y="66" font-size="12" fill="${C.dim}" class="fade" style="animation-delay:.2s">${esc(desc)}</text>
    <circle cx="40" cy="88" r="4" fill="${color}"/>
    <text x="52" y="92" font-size="11" fill="${C.text}" opacity="0.85" class="fade" style="animation-delay:.3s">${esc(lang)}</text>
    <text x="${w - 22}" y="92" text-anchor="end" font-size="11" fill="${C.dim}" class="fade" style="animation-delay:.35s">★ ${repo.stargazers_count}   ⑂ ${repo.forks_count}</text>
    <text x="36" y="114" font-size="10" fill="${C.dim}" class="fade" style="animation-delay:.4s">${esc(agoText(repo.pushed_at))}</text>
    <text x="${w - 22}" y="114" text-anchor="end" font-size="10" fill="${C.neon}" class="fade" style="animation-delay:.45s">Open project →</text>`;

  return frame(w, h, inner);
}

const LANG_COLORS = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Python: "#3572A5",
  PHP: "#4F5D95",
  Java: "#b07219",
  Dart: "#00B4AB",
  Shell: "#89e051",
  Vue: "#41b883",
  SCSS: "#c6538c",
  C: "#555555",
  "C++": "#f34b7d",
  Go: "#00ADD8",
  Rust: "#dea584",
  Other: "#8fb3bb",
};

function today() {
  return new Date();
}

async function contributions() {
  const data = await gql(
    `query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                weekday
                date
              }
            }
          }
        }
      }
    }`,
    { login: USER }
  );

  const cal = data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) return null;

  const counts = new Map();
  for (const w of cal.weeks) {
    for (const d of w.contributionDays) counts.set(d.date, d.contributionCount);
  }
  return counts;
}

async function fallbackHeatmap() {
  const res = await fetch(`https://ghchart.rshah.org/22d3ee/${USER}`);
  if (!res.ok) return null;
  const text = await res.text();
  const counts = new Map();
  for (const m of text.matchAll(/data-score="(\d+)" data-date="([\d-]+)"/g)) {
    counts.set(m[2], Number(m[1]));
  }
  return counts.size ? counts : null;
}

const user = await rest(`/users/${USER}`);
const repos = (await rest(`/users/${USER}/repos?per_page=100&sort=pushed`)).filter((r) => !r.fork);

const totals = {
  stars: repos.reduce((a, r) => a + r.stargazers_count, 0),
  forks: repos.reduce((a, r) => a + r.forks_count, 0),
  contributions: 0,
  languages: [],
};

const langCount = {};
for (const r of repos) if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1;
const langTotal = Object.values(langCount).reduce((a, b) => a + b, 0) || 1;
totals.languages = Object.entries(langCount)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 6)
  .map(([name, count]) => ({
    name,
    width: count,
    share: Math.round((count / langTotal) * 100),
    color: LANG_COLORS[name] || LANG_COLORS.Other,
  }));

const avatarRes = await fetch(`${user.avatar_url}${user.avatar_url.includes("?") ? "&" : "?"}s=240`);
if (!avatarRes.ok) throw new Error(`avatar -> ${avatarRes.status}`);
const avatarBuf = Buffer.from(await avatarRes.arrayBuffer());
const avatar = `image/${avatarRes.headers.get("content-type").split("/")[1]};base64,${avatarBuf.toString("base64")}`;

const counts = (await contributions()) || (await fallbackHeatmap());
const heat = counts ? heatmapCard(counts) : null;
if (heat) totals.contributions = heat.total;

await mkdir(OUT, { recursive: true });
await writeFile(`${OUT}/hero.svg`, heroCard(user, avatar, totals));
await writeFile(`${OUT}/stats.svg`, statsCard(user, repos, totals));
const picked = pickProjects(repos);
for (let i = 0; i < picked.length; i++) {
  await writeFile(`${OUT}/project-${i + 1}.svg`, projectTile(picked[i]));
}
await writeFile(`${OUT}/visit-github.svg`, visitCard("github"));
await writeFile(`${OUT}/visit-website.svg`, visitCard("website"));
if (heat) {
  await writeFile(`${OUT}/heatmap.svg`, heat.svg);
} else {
  console.warn("No contribution data: kept the old heatmap.svg");
}

console.log(
  `cards: repos=${user.public_repos} stars=${totals.stars} forks=${totals.forks} contributions=${totals.contributions} token=${TOKEN ? "yes" : "no"}`
);
