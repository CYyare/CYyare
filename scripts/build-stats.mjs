#!/usr/bin/env node
// Rebuild assets/stats.svg and assets/langs.svg from public GitHub data.
// Usage: node scripts/build-stats.mjs   (optional env: GH_USER, GITHUB_TOKEN, GH_INSECURE=1)

import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USER = process.env.GH_USER || 'CYyare';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS_ROOT = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

function credentialToken() {
  try {
    const file = path.join(os.homedir(), '.git-credentials');
    const line = fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.includes('@github.com'));
    return line ? new URL(line).password : '';
  } catch {
    return '';
  }
}

function getJson(url, token) {
  return new Promise((resolve, reject) => {
    const headers = {
      'User-Agent': 'ash-profile-cards',
      Accept: 'application/vnd.github+json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
    if (process.env.GH_INSECURE === '1') headers['x-github-api-version'] = '2022-11-28';
    https
      .get(url, { headers, rejectUnauthorized: process.env.GH_INSECURE !== '1' }, (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`GET ${url} -> ${res.statusCode}: ${raw.slice(0, 200)}`));
            return;
          }
          try {
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', reject);
  });
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const MONO = "'JetBrains Mono','Cascadia Mono',Consolas,'Microsoft YaHei',monospace";
const SANS = "'PingFang SC','Noto Sans SC','Microsoft YaHei','Segoe UI',sans-serif";

function statsSvg({ repos, stars, forks, followers, updated }) {
  const cells = [
    { value: repos, label: 'REPOSITORIES', color: '#8be9fd' },
    { value: stars, label: 'TOTAL STARS', color: '#ff79c6' },
    { value: forks, label: 'FORKS', color: '#bd93f9' },
    { value: followers, label: 'FOLLOWERS', color: '#50fa7b' }
  ];
  const cols = cells
    .map((c, i) => {
      const cx = 90 + i * 120;
      return `    <text x="${cx}" y="124" text-anchor="middle" font-family="'Segoe UI',Arial,'Microsoft YaHei',sans-serif" font-weight="800" font-size="40" fill="${c.color}">${escapeXml(c.value)}</text>
    <text x="${cx}" y="152" text-anchor="middle" font-family="'JetBrains Mono',Consolas,monospace" font-size="10.5" letter-spacing="1.6" fill="#7d8aa3">${c.label}</text>`;
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="232" viewBox="0 0 540 232" fill="none">
  <defs>
    <linearGradient id="line" x1="28" y1="0" x2="512" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#8be9fd"/>
      <stop offset="0.55" stop-color="#bd93f9"/>
      <stop offset="1" stop-color="#ff79c6"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="538" height="230" rx="18" fill="#0a1120" stroke="#26314a" stroke-width="1.5"/>
  <text x="28" y="38" font-family="${MONO}" font-size="11" letter-spacing="2.5" fill="#7d8aa3">GITHUB OVERVIEW</text>
  <text x="512" y="38" text-anchor="end" font-family="${MONO}" font-size="11" fill="#8be9fd">@${escapeXml(USER)}</text>
  <line x1="28" y1="54" x2="512" y2="54" stroke="#1d2a42"/>
${cols}
  <line x1="28" y1="196" x2="512" y2="196" stroke="url(#line)" stroke-opacity="0.45"/>
  <text x="270" y="215" text-anchor="middle" font-family="${MONO}" font-size="10" fill="#56637a">updated ${escapeXml(updated)} · data from GitHub API</text>
</svg>
`;
}

function langsSvg(entries) {
  const palette = ['#8be9fd', '#bd93f9', '#ff79c6', '#50fa7b', '#ffb86c', '#ff5555'];
  const rows = entries
    .slice(0, 6)
    .map((e, i) => {
      const y = 86 + i * 24;
      const w = Math.max(4, Math.round((e.pct / 100) * 312 * 10) / 10);
      const color = palette[i % palette.length];
      return `    <text x="24" y="${y}" font-family="${SANS}" font-size="12.5" fill="#c9d1d9">${escapeXml(e.name)}</text>
    <text x="336" y="${y}" text-anchor="end" font-family="${MONO}" font-size="11.5" fill="#8b949e">${e.pct.toFixed(1)}%</text>
    <rect x="24" y="${y + 6}" width="312" height="6" rx="3" fill="#162033"/>
    <rect x="24" y="${y + 6}" width="${w}" height="6" rx="3" fill="${color}"/>`;
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="232" viewBox="0 0 360 232" fill="none">
  <rect x="1" y="1" width="358" height="230" rx="18" fill="#0a1120" stroke="#26314a" stroke-width="1.5"/>
  <text x="24" y="38" font-family="${MONO}" font-size="11" letter-spacing="2.5" fill="#7d8aa3">TOP LANGUAGES</text>
  <text x="336" y="38" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="#56637a">by bytes</text>
  <line x1="24" y1="54" x2="336" y2="54" stroke="#1d2a42"/>
${rows}
</svg>
`;
}

async function main() {
  const token = process.env.GITHUB_TOKEN || credentialToken();
  const user = await getJson(`https://api.github.com/users/${USER}`, token);
  const repos = await getJson(`https://api.github.com/users/${USER}/repos?per_page=100&sort=updated`, token);

  const totals = {};
  for (const repo of repos) {
    const langs = await getJson(repo.languages_url, token);
    for (const [name, bytes] of Object.entries(langs)) {
      totals[name] = (totals[name] || 0) + bytes;
    }
  }
  const allBytes = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
  const entries = Object.entries(totals)
    .map(([name, bytes]) => ({ name, bytes, pct: (bytes / allBytes) * 100 }))
    .sort((a, b) => b.bytes - a.bytes);

  const stats = {
    repos: user.public_repos,
    stars: repos.reduce((a, r) => a + (r.stargazers_count || 0), 0),
    forks: repos.reduce((a, r) => a + (r.forks_count || 0), 0),
    followers: user.followers,
    updated: new Date().toISOString().slice(0, 10)
  };

  fs.mkdirSync(path.join(ROOT, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'assets', 'stats.svg'), statsSvg(stats), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'assets', 'langs.svg'), langsSvg(entries), 'utf8');
  console.log('stats:', JSON.stringify(stats));
  console.log(
    'langs:',
    entries
      .slice(0, 8)
      .map((e) => `${e.name} ${e.pct.toFixed(1)}%`)
      .join(', ')
  );
}

if (IS_ROOT) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
