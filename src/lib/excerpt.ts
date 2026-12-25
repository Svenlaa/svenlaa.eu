/**
 * Builds a clean plain-text preview from a Markdown/MDX post body,
 * falling back to an explicit frontmatter description only if provided.
 */
export function getPostExcerpt(body: string | undefined, explicitDescription?: string, maxLength = 155): string {
    if (explicitDescription?.trim()) return explicitDescription.trim();
    if (!body) return '';

    const plain = body
        // Remove MDX import/export statements
        .replace(/^(?:import|export)\s.+$/gm, '')
        // Replace <RollerText options={["first", ...]} /> with its first option
        .replace(/<RollerText\b[^>]*options=\{\[\s*["']([^"']+)["'][\s\S]*?\/?>/g, '$1')
        // Remove self-closing JSX/HTML components like <TimeNotationWidget />
        .replace(/<[A-Z][A-Za-z0-9]*\b[^>]*\/>/g, '')
        // Remove <figure>...</figure> blocks
        .replace(/<figure\b[\s\S]*?<\/figure>/g, '')
        // Strip remaining HTML tags but keep inner text
        .replace(/<[^>]+>/g, '')
        // Markdown links [label](url) -> label
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        // Strip markdown headings, list checkboxes, bold/italic/code markers, trailing backslashes
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, '')
        .replace(/^\s*[-*+]\s+/gm, '')
        .replace(/\\$/gm, '')
        .replace(/[*_`~]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    if (plain.length <= maxLength) return plain;

    const sliced = plain.slice(0, maxLength);
    const lastSpace = sliced.lastIndexOf(' ');
    const clean = (lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).replace(/[,;:\-—\s]+$/, '');
    return `${clean}...`;
}
