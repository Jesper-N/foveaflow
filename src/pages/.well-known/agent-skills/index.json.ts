import { agentSkillsIndexJson, serve } from "$lib/seo/endpoints";

export const GET = serve("application/json", agentSkillsIndexJson);
