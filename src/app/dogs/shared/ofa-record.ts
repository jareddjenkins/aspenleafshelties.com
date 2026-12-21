/** Keep the permanent dog record URL when an editor copies a link from OFA. */
export function ofaRecordUrl(value: string | null | undefined): string {
  if (!value?.trim()) return '';
  try {
    const url = new URL(value);
    const appnum = url.searchParams.get('appnum') ?? '';
    if (
      !['https://ofa.org', 'https://www.ofa.org'].includes(url.origin) ||
      !/^\/advanced-search\/?$/.test(url.pathname) ||
      !/^[1-9]\d*$/.test(appnum)
    ) {
      return '';
    }
    return `https://ofa.org/advanced-search/?appnum=${appnum}`;
  } catch {
    return '';
  }
}
