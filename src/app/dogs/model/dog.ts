import type { Ancestor } from './pedigree';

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
  ancestors?: Ancestor[];
  pedigreeUrl?: string;
  pedigreeImageUrl?: string;
  pedigreeImagePath?: string;
  createdAt?: Date | null;
  dob: Date | null;
  damId: string | null;
  damName: string;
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
