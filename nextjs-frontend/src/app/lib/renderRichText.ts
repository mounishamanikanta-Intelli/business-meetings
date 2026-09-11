import { marked } from 'marked';

/**
 * Convert a Strapi richtext field (markdown string) to HTML for rendering.
 * Also handles content that was entered as raw HTML — marked passes it through.
 */
export function renderRichText(content: string | null | undefined): string {
  if (!content) return '';
  // If content looks like it's already HTML (starts with a tag), return as-is
  const trimmed = content.trim();
  if (trimmed.startsWith('<')) return trimmed;
  // Otherwise parse as markdown
  return marked.parse(trimmed) as string;
}
