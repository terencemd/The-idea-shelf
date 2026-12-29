import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { AgentSkill, AgentSkillMeta, AgentTool } from './types.ts';

const SKILLS_ROOT = path.resolve(process.cwd(), 'server', 'agents', 'skills');
const SAFE_SEGMENT = /^[a-z0-9][a-z0-9_-]{0,63}$/i;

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

function resolveSkillsDir(agentId: string): { safeKey: string; dir: string } | null {
  const parts = agentId.split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((p) => !SAFE_SEGMENT.test(p))) {
    return null;
  }
  const dir = path.resolve(SKILLS_ROOT, ...parts);
  if (!dir.startsWith(SKILLS_ROOT + path.sep)) {
    return null;
  }
  return { safeKey: parts.join('/'), dir };
}

export function clearSkillLoaderCache(): void {
  skillCache.clear();
}

export function listSkillsForAgent(agentId: string): AgentSkillMeta[] {
  const resolved = resolveSkillsDir(agentId);
  if (!resolved || !fs.existsSync(resolved.dir)) return [];

  const entries = fs.readdirSync(resolved.dir, { withFileTypes: true });
  const results: AgentSkillMeta[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const filePath = path.join(resolved.dir, entry.name);
    const cacheKey = `${resolved.safeKey}/${entry.name}`;
    let parsed = skillCache.get(cacheKey);
    if (!parsed) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const { meta, body } = parseFrontmatter(raw);
      parsed = {
        name: (meta.name || entry.name.replace(/\.md$/, '')).trim(),
        agent: meta.agent || resolved.safeKey,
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
  const resolved = resolveSkillsDir(agentId);
  if (!resolved) return null;

  const cleanedName = skillName.trim().replace(/\.md$/i, '');
  if (!SAFE_SEGMENT.test(cleanedName)) return null;

  const filePath = path.resolve(resolved.dir, `${cleanedName}.md`);
  if (!filePath.startsWith(resolved.dir + path.sep) || !fs.existsSync(filePath)) {
    return null;
  }

  const cacheKey = `${resolved.safeKey}/${cleanedName}.md`;
  const cached = skillCache.get(cacheKey);
  if (cached) return cached;

  const raw = fs.readFileSync(filePath, 'utf8');
  const { meta, body } = parseFrontmatter(raw);
  const skill: AgentSkill = {
    name: (meta.name || cleanedName).trim(),
    agent: meta.agent || resolved.safeKey,
    description: meta.description || '',
    filePath,
    body,
  };
  skillCache.set(cacheKey, skill);
  return skill;
}

// Aliases preserving compatibility across all runtime callers
export const listAgentSkills = listSkillsForAgent;
export const loadAgentSkill = loadSkill;

export function buildSkillsIndexPrompt(agentId: string): string {
  const skills = listSkillsForAgent(agentId);
  if (skills.length === 0) return '';
  const lines = skills.map((s) => `- \`${s.name}\`: ${s.description}`);
  return [
    '## Available On-Demand Domain Skills',
    'Call `load_skill` with the matching `skillName` before answering whenever specialized rules, pricing, formulas, or workflows apply:',
    ...lines,
  ].join('\n');
}

const LoadSkillSchema = z.object({
  skillName: z
    .string()
    .min(1)
    .max(64)
    .describe('The exact name of the skill to load from the Available On-Demand Domain Skills list.'),
});

export function createLoadSkillTool(agentId: string): AgentTool<typeof LoadSkillSchema> {
  return {
    name: 'load_skill',
    description: 'Load specialized Markdown instructions for a specific domain skill before answering or taking action.',
    parameters: LoadSkillSchema,
    async execute(args, ctx) {
      const skill = loadSkill(agentId, args.skillName);
      if (!skill) {
        const available = listSkillsForAgent(agentId).map((s) => s.name);
        return {
          data: {
            error: 'SKILL_NOT_FOUND',
            message: `Skill "${args.skillName}" does not exist.`,
            availableSkills: available,
          },
        };
      }
      ctx.loadedSkills.add(skill.name);
      return {
        data: {
          skillName: skill.name,
          description: skill.description,
          instructions: skill.body,
        },
      };
    },
  };
}
