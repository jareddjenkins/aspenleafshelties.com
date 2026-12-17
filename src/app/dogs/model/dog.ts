export type DogStatus = 'reserved' | 'sold' | null;

export interface Accomplishment {
  title: string;
  date: string;
  note: string;
}

export interface Dog {
  id: string;
  cname: string;
  comments: string;
  accomplishments: Accomplishment[];
  createdAt?: Date | null;
  dob: Date | null;
  damId: string | null;
  damName: string;
  pedigreeUrl?: string;
  sireName: string;
  sireId: string | null;
  gender: boolean | null;
  price: number | null;
  profileImageUrl: string;
  profileCardImageUrl: string;
  profileDetailImageUrl: string;
  profileCardImagePath: string | null;
  profileDetailImagePath: string | null;
  rname: string;
  status: DogStatus;
}

export function pedigreeLink(value?: string): string {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value.trim()))
    return '';
  try {
    const url = new URL(value);
    return url.username || url.password ? '' : url.href;
  } catch {
    return '';
  }
}
