import type { Dog } from './dog';

export interface Ancestor {
  position: string;
  name: string;
  dogId: string | null;
}

// Each step follows the sire (s) or dam (d) from the dog being shown.
export const branches = ['s', 'd'].map((position) => ({
  position,
  grandparents: ['s', 'd'].map((side) => ({
    position: position + side,
    parents: [position + side + 's', position + side + 'd'],
  })),
}));

export function role(position: string): string {
  return position.endsWith('s') ? 'Sire' : 'Dam';
}

export function ancestor(dog: Dog, position: string): Ancestor {
  if (position === 's')
    return { position, name: dog.sireName, dogId: dog.sireId };
  if (position === 'd')
    return { position, name: dog.damName, dogId: dog.damId };
  return (
    dog.ancestors?.find((entry) => entry.position === position) ?? {
      position,
      name: '',
      dogId: null,
    }
  );
}

export function cleanAncestors(entries: Ancestor[] | undefined): Ancestor[] {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter(
      (entry) =>
        /^[sd]{2,4}$/.test(entry?.position) &&
        typeof entry.name === 'string' &&
        entry.name.trim(),
    )
    .map(({ position, name, dogId }) => ({
      position,
      name: name.trim(),
      dogId: dogId || null,
    }));
}

export function pedigreeLink(value?: string): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}
