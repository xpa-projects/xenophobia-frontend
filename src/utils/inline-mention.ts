/**
 * The first words of a sentence that mentions a member (spec player-identity-display 行內提及的身分):
 * kept on one line with the face before them. Up to the first space when the name ends there
 * (「阿明 想加你為好友」), else the first character, so a long sentence still wraps.
 */
export function splitLead(text: string): [string, string] {
  const space = text.search(/\s/);
  const end = space > 0 && space <= 30 ? space : Math.min(1, text.length);
  return [text.slice(0, end), text.slice(end)];
}
