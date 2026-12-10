/**
 * Moderation service for content review.
 * In a full implementation, this would integrate with a moderation API
 * (e.g., Google Cloud Content Safety, Azure Content Moderator).
 * 
 * Validates user-generated content against community guidelines
 * before it's stored or displayed.
 */

export type ModerationResult = {
  isSafe: boolean;
  flagged?: string[];
  severity?: "low" | "medium" | "high";
};

/**
 * Check if content is safe for display.
 * @param content - The text content to moderate
 * @returns Moderation result indicating if content is safe
 */
export function moderateContent(content: string): ModerationResult {
  const flags: string[] = [];

  // Check for prohibited patterns
  const lower = content.toLowerCase();

  // Example checks (would be more comprehensive in production)
  if (lower.includes("spam") || lower.includes("scam")) {
    flags.push("prohibited_term");
  }
  if (lower.includes("violence") || lower.includes("harm")) {
    flags.push("violent_content");
  }
  if (lower.includes("hate") || lower.includes("discriminat")) {
    flags.push("hate_speech");
  }

  return {
    isSafe: flags.length === 0,
    flagged: flags.length > 0 ? flags : undefined,
    severity: flags.length > 0 ? "medium" : undefined,
  };
}

/**
 * Get moderation severity color class
 * @param severity - The severity level
 * @returns Tailwind CSS class name
 */
export function moderationSeverityClass(severity?: "low" | "medium" | "high"): string {
  switch (severity) {
    case "low":
      return "border-green-500 bg-green-500/10 text-green-400";
    case "medium":
      return "border-yellow-500 bg-yellow-500/10 text-yellow-400";
    case "high":
      return "border-red-500 bg-red-500/10 text-red-400";
    default:
      return "border-gray-500 bg-gray-500/10 text-gray-400";
  }
}
