export const litterStages = ['Current', 'Upcoming', 'Past'] as const;
export type LitterStage = (typeof litterStages)[number];

export interface LitterParent {
  id: string | null;
  name: string;
}

export interface LitterUpdate {
  date: string;
  note: string;
  photo: string;
  photoPath: string;
  isCover?: boolean;
  caption: string;
}

export interface Litter {
  id: string;
  revision: number;
  title: string;
  stage: LitterStage;
  expected: string;
  born: string;
  description: string;
  sire: LitterParent;
  dam: LitterParent;
  updates: LitterUpdate[];
}

export function newLitter(id: string): Litter {
  return {
    id,
    revision: 0,
    title: '',
    stage: 'Upcoming',
    expected: '',
    born: '',
    description: '',
    sire: { id: null, name: '' },
    dam: { id: null, name: '' },
    updates: [],
  };
}

export function compareLitters(a: Litter, b: Litter): number {
  const stage = litterStages.indexOf(a.stage) - litterStages.indexOf(b.stage);
  const aDate = a.born || a.expected;
  const bDate = b.born || b.expected;
  const date = (a.stage === 'Upcoming' ? 1 : -1) * aDate.localeCompare(bDate);
  return (
    stage ||
    Number(!aDate) - Number(!bDate) ||
    date ||
    a.title.localeCompare(b.title)
  );
}

export function litterCover(litter: Litter): LitterUpdate | undefined {
  return (
    litter.updates.find((update) => update.photo && update.isCover) ??
    litter.updates.find((update) => update.photo)
  );
}

export function litterPhotoId(update: LitterUpdate): string {
  return update.photoPath?.split('/').pop() || update.photo.split(/[?#]/)[0];
}
