import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const allowed = new Set(['Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1']);
const localScripts = [...html.matchAll(/<script\\b[^>]*src=["']([^"']+)["'][^>]*>/gi)].map(m => m[1].split('?')[0]).filter(p => !/^https?:/i.test(p));
const localStyles = [...html.matchAll(/<link\\b[^>]*href=["']([^"']+)["'][^>]*>/gi)].map(m => m[1].split('?')[0]).filter(p => !/^https?:/i.test(p) && /\\.css$/i.test(p));
for (const path of [...localScripts, ...localStyles]) {
  if (!existsSync(resolve(root, path))) throw new Error('Missing local asset: ' + path);
}
if (/<style\\b/i.test(html)) throw new Error('Inline styles remain in index.html');
const executableInline = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)].filter(m => !/application\\/(?:ld\\+json|json)/i.test(m[1]) && m[2].trim());
if (executableInline.length) throw new Error('Executable inline scripts remain in index.html');
function readAssignment(path, variable) {
  const source = readFileSync(resolve(root, path), 'utf8');
  const match = source.match(new RegExp('window\\.' + variable + '\\s*=\\s*([\\s\\S]*);\\s*$'));
  if (!match) throw new Error('Cannot read data assignment: ' + path);
  return JSON.parse(match[1]);
}
const clubs = readAssignment('assets/js/club-data.js', 'LEGENDS_CLUBS_DATA');
const dossiers = readAssignment('assets/js/dossier-data.js', 'LEGENDS_DOSSIER_DATA');
for (const item of [...clubs, ...dossiers]) {
  if (!allowed.has(item.league)) throw new Error('Unexpected league in static data: ' + item.league);
}
const ids = clubs.map(c => Number(c.id));
if (new Set(ids).size !== ids.length) throw new Error('Duplicate internal club IDs');
const providerIds = clubs.map(c => Number((c.crest || '').match(/\\/(\\d+)\\.png/)?.[1] || 0)).filter(Boolean);
if (new Set(providerIds).size !== providerIds.length) throw new Error('Duplicate provider team IDs in static registry');
if (!localScripts.includes('assets/js/league-registry.js')) throw new Error('Live five-league registry loader is not linked');
console.log(JSON.stringify({ htmlBytes: Buffer.byteLength(html), localScripts: localScripts.length, localStyles: localStyles.length, staticClubs: clubs.length, staticDossiers: dossiers.length, leagues: [...allowed] }, null, 2));
