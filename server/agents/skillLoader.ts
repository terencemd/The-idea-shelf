import fs from 'node:fs';
import path from 'node:path';
import type { AgentSkill, AgentSkillMeta } from './types.ts';

const SKILLS_ROOT = path.resolve(process.cwd(), 'server', 'agents', 'skills');

const skillCache = new Map<string, AgentSkill>();

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw.trim() };
  }
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const val = line
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (key) meta[key] = val;
  }
  return { meta, body: match[2].trim() };
}

export function listSkillsForAgent(agentId: string): AgentSkillMeta[] {
  const dir = path.join(SKILLS_ROOT, agentId);
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: AgentSkillMeta[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const filePath = path.join(dir, entry.name);
    const cacheKey = `${agentId}/${entry.name}`;
    let parsed = skillCache.get(cacheKey);
    if (!parsed) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const { meta, body } = parseFrontmatter(raw);
      parsed = {
        name: meta.name || entry.name.replace(/\.md$/, ''),
        agent: meta.agent || agentId,
        description: meta.description || '',
        filePath,
        body,
      };
      skillCache.set(cacheKey, parsed);
    }
    results.push({
      name: parsed.name,
      agent: parsed.agent,
      description: parsed.description,
      filePath: parsed.filePath,
    });
  }

  return results;
}

export function loadSkill(agentId: string, skillName: string): AgentSkill | null {
  const safeAgent = agentId.replace(/[^a-z0-9_-]/gi, '');
  const safeName = skillName.replace(/\.md$/i, '').replace(/[^a-z0-9_-]/gi, '');
  const filePath = path.join(SKILLS_ROOT, safeAgent, `${safeName}.md`);
  if (!fs.existsSync(filePath)) return null;

  const cacheKey = `${safeAgent}/${safeName}.md`;
  const cached = skillCache.get(cacheKey);
  if (cached) return cached;

  const raw = fs.readFileSync(filePath, 'utf8');
  const { meta, body } = parseFrontmatter(raw);
  const skill: AgentSkill = {
    name: meta.name || safeName,
    agent: meta.agent || safeAgent,
    description: meta.description || '',
    filePath,
    body,
  };
  skillCache.set(cacheKey, skill);
  return skill;
}
