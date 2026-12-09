import { agentSkillMarkdown, serve } from "$lib/seo/endpoints";
import type { GetStaticPaths } from "astro";

export const getStaticPaths = (() => [
  { params: { skillfile: "SKILL.md" } },
]) satisfies GetStaticPaths;

export const GET = serve("text/markdown", agentSkillMarkdown);
