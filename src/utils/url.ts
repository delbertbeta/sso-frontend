import { isIP } from 'is-ip';

export type QueryInput =
  | URLSearchParams
  | Record<string, string | null | undefined | Array<string | null | undefined>>;

function getMainDomain(domain: string) {
  if (isIP(domain)) {
    return domain;
  }
  return domain.split('.').reverse().splice(0, 2).reverse().join('.');
}

function extractRedirectUrl(query: QueryInput): string | null {
  if (query instanceof URLSearchParams) {
    return query.get('redirect_url');
  }
  const raw = query.redirect_url;
  const val = Array.isArray(raw) ? raw[0] : raw;
  return val ?? null;
}

export function processRedirectQuery(query: QueryInput): boolean {
  const redirectUrl = extractRedirectUrl(query);
  try {
    if (!redirectUrl) {
      return false;
    }
    const parsedUrl = new URL(redirectUrl);
    const directMainDomain = getMainDomain(parsedUrl.hostname);
    const selfMainDomain = getMainDomain(window.location.hostname);
    if (directMainDomain !== selfMainDomain) {
      return false;
    }
    window.location.href = redirectUrl;
    return true;
  } catch (e) {
    console.error("Can't parse redirect_url", e);
    return false;
  }
}

export function getLoginRedirectQuery(
  query: QueryInput
): Record<string, string> {
  const redirectUrl = extractRedirectUrl(query);
  if (!redirectUrl) {
    return {};
  }
  return {
    redirect_url: redirectUrl,
  };
}
