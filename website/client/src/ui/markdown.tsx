// Shows a text file nicely: headings, lists, tables, bold. It builds page parts, never raw HTML, so a text can do no harm.
import { Fragment, type ReactNode } from 'react';

function inline(s: string, key = ''): ReactNode[] {
  const out: ReactNode[] = [], re = /(`[^`]+`)|(\*\*|__)(?=\S)(.+?)(?<=\S)\2|(?<![\w*])([*_])(?=\S)(.+?)(?<=\S)\4(?!\w)|~~(.+?)~~|!?\[([^\]]*)\]\(([^)\s]+)[^)]*\)|(https?:\/\/[^\s<>)]+)|<br\s*\/?>/g; let at = 0, m: RegExpExecArray | null, n = 0;
  while ((m = re.exec(s))) {
    if (m.index > at) out.push(s.slice(at, m.index)); at = re.lastIndex; const k = `${key}${n++}`;
    if (m[1]) out.push(<code key={k}>{m[1].slice(1, -1)}</code>); else if (m[3]) out.push(<strong key={k}>{inline(m[3], k)}</strong>); else if (m[5]) out.push(<em key={k}>{inline(m[5], k)}</em>); else if (m[6]) out.push(<s key={k}>{m[6]}</s>);
    else if (m[8]) out.push(/^https?:/.test(m[8]) ? <a key={k} href={m[8]} target="_blank" rel="noopener noreferrer">{inline(m[7], k)}</a> : <Fragment key={k}>{inline(m[7], k)}</Fragment>); else if (m[9]) out.push(<a key={k} href={m[9]} target="_blank" rel="noopener noreferrer">{m[9]}</a>); else out.push(<br key={k} />);
  }
  if (at < s.length) out.push(s.slice(at)); return out;
}
const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
interface Li { deep: number; num: number | null; text: string }
function List({ items }: { items: Li[] }): ReactNode {
  const T = items[0].num !== null ? 'ol' : 'ul', groups: { li: Li; kids: Li[] }[] = []; for (const i of items) if (!groups.length || i.deep <= items[0].deep) groups.push({ li: i, kids: [] }); else groups.at(-1)!.kids.push(i);
  return <T start={T === 'ol' ? items[0].num! : undefined}>{groups.map((g, k) => { const box = /^\[( |x)\] (.*)$/i.exec(g.li.text); return <li key={k}>{box ? <>{box[1] === ' ' ? '☐ ' : '☑ '}{inline(box[2])}</> : inline(g.li.text)}{g.kids.length ? <List items={g.kids} /> : null}</li>; })}</T>;
}
export function Markdown({ text }: { text: string }) {
  const l = text.replace(/\r/g, '').split('\n'), out: ReactNode[] = []; let i = 0; const start = /^(#{1,6}\s|```|\s*([-*+]|\d+[.)])\s|>|\||(-{3,}|\*{3,})\s*$|<a\s|<!--)/;
  while (i < l.length) {
    const s = l[i], k = i; if (!s.trim() || /^<(a |\/a|!--|details|\/details|summary)/.test(s.trim())) { i++; continue; } const h = /^(#{1,6})\s+(.+?)\s*#*$/.exec(s);
    if (h) { const T = `h${Math.min(4, h[1].length)}` as 'h1'; out.push(<T key={k}>{inline(h[2])}</T>); i++; }
    else if (s.startsWith('```')) { const b: string[] = []; i++; while (i < l.length && !l[i].startsWith('```')) b.push(l[i++]); i++; out.push(<pre key={k}><code>{b.join('\n')}</code></pre>); }
    else if (/^(-{3,}|\*{3,})\s*$/.test(s)) { out.push(<hr key={k} />); i++; }
    else if (s.startsWith('>')) { const b: string[] = []; while (i < l.length && l[i].startsWith('>')) b.push(l[i++].replace(/^>\s?/, '')); out.push(<blockquote key={k}><Markdown text={b.join('\n')} /></blockquote>); }
    else if (s.trimStart().startsWith('|') && /^\s*\|?[\s:|-]+\|?\s*$/.test(l[i + 1] ?? '')) { const head = cells(s), rows: string[][] = []; i += 2; while (i < l.length && l[i].trimStart().startsWith('|')) rows.push(cells(l[i++])); out.push(<div className="scroll" key={k}><table><thead><tr>{head.map((c, x) => <th key={x}>{inline(c)}</th>)}</tr></thead><tbody>{rows.map((r, y) => <tr key={y}>{r.map((c, x) => <td key={x}>{inline(c)}</td>)}</tr>)}</tbody></table></div>); }
    else if (/^\s*([-*+]|\d+[.)])\s/.test(s)) { const items: Li[] = []; while (i < l.length && l[i].trim()) { const m = /^(\s*)(?:[-*+]|(\d+)[.)])\s+(.*)$/.exec(l[i]); if (m) items.push({ deep: m[1].length, num: m[2] ? Number(m[2]) : null, text: m[3] }); else items.at(-1)!.text += ` ${l[i].trim()}`; i++; if (!l[i]?.trim() && /^\s*([-*+]|\d+[.)])\s/.test(l[i + 1] ?? '')) i++; } out.push(<List key={k} items={items} />); }
    else { const b = [s]; i++; while (i < l.length && l[i].trim() && !start.test(l[i])) b.push(l[i++]); out.push(<p key={k}>{b.map((x, n) => <Fragment key={n}>{n && /\s\s$|\\$/.test(b[n - 1]) ? <br /> : n ? ' ' : null}{inline(x.replace(/\\$/, ''), `${n}-`)}</Fragment>)}</p>); }
  }
  return <>{out}</>;
}
