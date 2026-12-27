import { agentSkillMarkdown, serve } from "$lib/seo/endpoints";

export const getStaticPaths = () => [{ params: { skillfile: "SKILL.md" } }];

export const GET = serve("text/markdown", agentSkillMarkdown);
