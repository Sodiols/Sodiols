// Builds the profile SVG cards from GitHub data. No third-party image services.
// Run: node scripts/build-cards.mjs

import { mkdir, writeFile } from "node:fs/promises";

const USER = "Sodiols";
const OUT = "assets";

const C = {
  bg1: "#0a1620",
  bg2: "#0c2b31",
  stroke: "#1d5a62",
  text: "#e8fbfd",
  dim: "#8fb3bb",
  neon: "#22d3ee",
  glow: "#0ea5b7",
};

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const clip = (s, n) => (!s ? "" : s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "profile-readme" },
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

function frame(w, h, inner, id) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.bg1}"/>
      <stop offset="1" stop-color="${C.bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0" r="0.9">
      <stop offset="0" stop-color="${C.glow}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${C.glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${C.neon}" stop-opacity="0.9"/>
      <stop offset="1" stop-color="${C.neon}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="round">
      <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="18"/>
    </clipPath>
  </defs>
  <g clip-path="url(#round)">
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#bg)"/>
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#glow)"/>
  </g>
  <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="18" fill="none" stroke="${C.stroke}" stroke-width="1.5"/>
  <g font-family="Segoe UI, -apple-system, Helvetica, Arial, sans-serif" fill="${C.text}">
${inner}
  </g>
</svg>`;
}

function heroCard(user, avatar) {
  const w = 900;
  const h = 260;
  const bio = clip(user.bio, 68) || "Developer";
  const pills = ["JavaScript", "TypeScript", "React", "Node.js"];
  const pillW = 96;
  const pillsSvg = pills
    .map((p, i) => {
      const x = 330 + i * (pillW + 10);
      return `    <rect x="${x}" y="96" width="${pillW}" height="28" rx="14" fill="#0f3b44" stroke="#1f6b74"/>
    <text x="${x + pillW / 2}" y="115" text-anchor="middle" font-size="12" fill="${C.neon}">${esc(p)}</text>`;
    })
    .join("\n");

  const inner = `    <defs>
      <clipPath id="avatar"><circle cx="126" cy="130" r="62"/></clipPath>
    </defs>
    <circle cx="126" cy="130" r="68" fill="none" stroke="${C.neon}" stroke-width="2" opacity="0.8"/>
    <circle cx="126" cy="130" r="62" fill="#0f3b44"/>
    <image href="data:${avatar}" x="64" y="68" width="124" height="124" clip-path="url(#avatar)" preserveAspectRatio="xMidYMid slice"/>
    <text x="230" y="66" font-size="13" letter-spacing="3" fill="${C.dim}">PROFILE</text>
    <text x="230" y="96" font-size="34" font-weight="700">${esc(user.name || user.login)}</text>
${pillsSvg}
    <text x="230" y="168" font-size="14" fill="${C.dim}">${esc(bio)}</text>
    <text x="230" y="194" font-size="13" fill="${C.dim}">GitHub @${esc(user.login)}${user.location ? " · " + esc(user.location) : ""}</text>
    <rect x="230" y="214" width="240" height="2" fill="url(#rule)"/>`;

  return frame(w, h, inner, "hero");
}

function statsCard(user, repos) {
  const w = 900;
  const h = 170;
  const stars = repos.reduce((a, r) => a + r.stargazers_count, 0);
  const forks = repos.reduce((a, r) => a + r.forks_count, 0);
  const langs = {};
  for (const r of repos) if (r.language) langs[r.language] = (langs[r.language] || 0) + 1;
  const topLang = Object.entries(langs).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  const items = [
    [String(user.public_repos), "Repositories"],
    [String(stars), "Stars"],
    [String(forks), "Forks"],
    [String(user.followers), "Followers"],
    [topLang, "Top language"],
  ];

  const boxW = 156;
  const gap = 17;
  const startX = 32;
  const boxes = items
    .map(([v, l], i) => {
      const x = startX + i * (boxW + gap);
      const fs = Math.max(12, Math.min(24, Math.round((boxW - 34) / (String(v).length * 0.74))));
      return `    <rect x="${x}" y="72" width="${boxW}" height="74" rx="12" fill="#0d2830" stroke="#1a4f57"/>
    <text x="${x + boxW / 2}" y="108" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${C.neon}">${esc(v)}</text>
    <text x="${x + boxW / 2}" y="130" text-anchor="middle" font-size="11" fill="${C.dim}">${esc(l)}</text>`;
    })
    .join("\n");

  const inner = `    <text x="32" y="42" font-size="13" letter-spacing="3" fill="${C.dim}">POPULATION</text>
    <rect x="32" y="52" width="${w - 64}" height="1" fill="url(#rule)"/>
${boxes}`;

  return frame(w, h, inner, "stats");
}

function projectsCard(repos) {
  const w = 900;
  const h = 330;
  const picked = [...repos]
    .filter((r) => r.name.toLowerCase() !== USER.toLowerCase())
    .sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, 4);

  const cardW = 414;
  const cardH = 112;
  const gapX = 24;
  const gapY = 18;
  const startX = 32;
  const startY = 76;

  const tiles = picked
    .map((r, i) => {
      const x = startX + (i % 2) * (cardW + gapX);
      const y = startY + Math.floor(i / 2) * (cardH + gapY);
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const d = new Date(r.pushed_at);
      const desc = clip(r.description, 52) || `Updated ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      const meta = [r.language, `★ ${r.stargazers_count}`, `⑂ ${r.forks_count}`]
        .filter(Boolean)
        .join("   ");
      return `    <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="12" fill="#0d2830" stroke="#1a4f57"/>
    <text x="${x + 20}" y="${y + 34}" font-size="18" font-weight="700" fill="${C.neon}">${esc(r.name)}</text>
    <text x="${x + 20}" y="${y + 60}" font-size="12" fill="${C.dim}">${esc(desc)}</text>
    <text x="${x + 20}" y="${y + 88}" font-size="11" fill="${C.text}" opacity="0.75">${esc(meta)}</text>`;
    })
    .join("\n");

  const inner = `    <text x="32" y="42" font-size="13" letter-spacing="3" fill="${C.dim}">LANDMARKS</text>
    <rect x="32" y="52" width="${w - 64}" height="1" fill="url(#rule)"/>
${tiles}`;

  return frame(w, h, inner, "projects");
}

function heatmapCard(source) {
  const start = source.indexOf(">", source.indexOf("<svg")) + 1;
  const inner = source.slice(start, source.lastIndexOf("</svg>")).trim();
  const clean = inner
    .replace(/#EEEEEE/g, "#12323a")
    .replace(/#767676/g, "#7d9aa2");

  const w = 900;
  const h = 232;
  const scale = 1.3;
  const body = `    <text x="32" y="40" font-size="13" letter-spacing="3" fill="${C.dim}">CONTRIBUTION ACTIVITY</text>
    <rect x="32" y="50" width="${w - 64}" height="1" fill="url(#rule)"/>
    <g transform="translate(16 72) scale(${scale})">
${clean}
    </g>`;

  return frame(w, h, body, "heatmap");
}

const user = await gh(`/users/${USER}`);
const repos = (await gh(`/users/${USER}/repos?per_page=100&sort=pushed`)).filter((r) => !r.fork);

const avatarRes = await fetch(`${user.avatar_url}${user.avatar_url.includes("?") ? "&" : "?"}s=240`);
if (!avatarRes.ok) throw new Error(`avatar -> ${avatarRes.status}`);
const avatarBuf = Buffer.from(await avatarRes.arrayBuffer());
const avatar = `image/${avatarRes.headers.get("content-type").split("/")[1]};base64,${avatarBuf.toString("base64")}`;

await mkdir(OUT, { recursive: true });
await writeFile(`${OUT}/hero.svg`, heroCard(user, avatar));
await writeFile(`${OUT}/stats.svg`, statsCard(user, repos));
await writeFile(`${OUT}/projects.svg`, projectsCard(repos));

const heat = await fetch(`https://ghchart.rshah.org/22d3ee/${USER}`);
if (!heat.ok) throw new Error(`heatmap -> ${heat.status}`);
await writeFile(`${OUT}/heatmap.svg`, heatmapCard(await heat.text()));

console.log(`wrote ${OUT}/hero.svg ${OUT}/stats.svg ${OUT}/projects.svg ${OUT}/heatmap.svg`);
