import isChinese from 'is-chinese';

export function getInitials(nickname?: string): string {
  if (!nickname) return '?';
  const trimmed = nickname.trim();
  if (!trimmed) return '?';

  const parts = trimmed.split(/\s+/);
  if (parts.length > 1) {
    return parts
      .slice(0, 2)
      .map((p) => p.charAt(0).toUpperCase())
      .join('');
  }

  const hasChinese = [...trimmed].some((ch) => isChinese(ch));
  if (hasChinese) {
    return trimmed.slice(-2);
  }
  return trimmed.slice(0, 2).toUpperCase();
}
