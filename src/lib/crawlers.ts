/**
 * Crawler access policy, documented in docs/growth/AI_CRAWLER_POLICY.md.
 * Tokens and purposes were checked against each operator's official documentation on 6 December 2026.
 *
 * Search and user-requested retrieval crawlers are always allowed: they decide whether Convero can
 * appear, and be linked, in search engines and AI answers. Model-training crawlers are a separate owner
 * decision, set with CONVERO_AI_TRAINING_CRAWLERS ("allow", the default and the behaviour before this
 * policy existed, or "block"). Blocking them does not remove Convero from AI search.
 * robots.txt is a request, not access control; nothing here is used to grant or deny security exceptions.
 */

/** Search indexing and user-initiated fetches. Allowing these is what makes the site discoverable. */
export const SEARCH_CRAWLERS = [
  "Googlebot", // Google Search, including AI Overviews and AI Mode
  "Bingbot", // Bing, and Microsoft Copilot answers grounded in Bing
  "OAI-SearchBot", // ChatGPT search results
  "ChatGPT-User", // fetches a page when a ChatGPT user asks
  "Claude-SearchBot", // Claude search result quality
  "Claude-User", // fetches a page when a Claude user asks
  "PerplexityBot", // Perplexity search results
  "Perplexity-User", // fetches a page when a Perplexity user asks
  "DuckDuckBot",
  "Applebot", // Siri and Spotlight suggestions
] as const;

/** Crawlers or control tokens used only to collect content for training AI models. */
export const TRAINING_CRAWLERS = [
  "GPTBot", // OpenAI model training
  "ClaudeBot", // Anthropic model training
  "Google-Extended", // control token: Gemini training, and grounding in Gemini apps; no effect on Google Search
  "Applebot-Extended", // control token: Apple model training
  "CCBot", // Common Crawl, widely used for training datasets
] as const;

export type TrainingPolicy = "allow" | "block";

export function trainingPolicy(value = process.env.CONVERO_AI_TRAINING_CRAWLERS): TrainingPolicy {
  return value?.trim().toLowerCase() === "block" ? "block" : "allow";
}
