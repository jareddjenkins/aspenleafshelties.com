// Used by the Node 24 HTTP function and by Angular after client-side navigation.
export const siteOrigin = 'https://aspenleafshelties.com';
export const DEFAULT_DOG_IMAGE_URL =
  'assets/images/dog-photo-unavailable-square.png';

type DogImages = {
  photos?: { id: string; cardUrl: string; detailUrl: string }[];
  profileCardImageUrl?: string;
  profileDetailImageUrl?: string;
  profileImageUrl?: string;
};

export function getPreferredDogImage(
  dog: DogImages | undefined,
  variant: 'card' | 'detail' = 'card',
): string {
  if (!dog || dog.photos?.length === 0) return '';
  const photo = dog.photos?.[0];
  return (
    (variant === 'detail'
      ? photo?.detailUrl || dog.profileDetailImageUrl || dog.profileCardImageUrl
      : photo?.cardUrl ||
        dog.profileCardImageUrl ||
        dog.profileDetailImageUrl) ||
    dog.profileImageUrl ||
    ''
  );
}

type UpdatePhoto = { photo: string; photoPath?: string; isCover?: boolean };

export function litterCover<T extends UpdatePhoto>(litter: {
  updates: T[];
}): T | undefined {
  return (
    litter.updates.find((update) => update.photo && update.isCover) ||
    litter.updates.find((update) => update.photo)
  );
}

export function litterPhotoId(update: UpdatePhoto): string {
  return update.photoPath?.split('/').pop() || update.photo.split(/[?#]/)[0];
}

function preview(
  heading: string,
  name: string,
  description: string,
  image: string,
  path: string,
  photoId: string | null,
  type: string,
) {
  const canonical = new URL(path, siteOrigin);
  const shareUrl = new URL(canonical);
  if (photoId) shareUrl.searchParams.set('photo', photoId);
  const photo = URL.canParse(image, siteOrigin)
    ? new URL(image, siteOrigin)
    : null;
  return {
    heading,
    title: `${name} | Aspenleaf Shelties`,
    description,
    image:
      image.trim() && photo && ['https:', 'http:'].includes(photo.protocol)
        ? photo.href
        : new URL(DEFAULT_DOG_IMAGE_URL, siteOrigin).href,
    canonical: canonical.href,
    shareUrl: shareUrl.href,
    type,
  };
}

export function socialMetadata(page: {
  title: string;
  description: string;
  image: string;
  shareUrl: string;
  type: string;
}): Record<string, string> {
  return {
    description: page.description,
    'og:site_name': 'Aspenleaf Shelties',
    'og:title': page.title,
    'og:description': page.description,
    'og:type': page.type,
    'og:url': page.shareUrl,
    'og:image': page.image,
    'twitter:card': 'summary_large_image',
    'twitter:title': page.title,
    'twitter:description': page.description,
    'twitter:image': page.image,
  };
}

export function dogPreview(
  id: string,
  dog: DogImages & { cname?: string; rname?: string; comments?: string },
  photoId: string | null,
) {
  const name = dog.rname?.trim() || dog.cname?.trim() || 'Sheltie';
  const selected = dog.photos?.find((photo) => photo.id === photoId);
  const image = selected?.detailUrl || getPreferredDogImage(dog, 'detail');
  const selectedId =
    selected?.id ||
    (!dog.photos && image && photoId === 'profile' ? 'profile' : null);
  return preview(
    dog.cname?.trim() || name,
    name,
    dog.comments?.trim() ||
      `${name} at Aspenleaf Shelties in Dewy Rose, Georgia.`,
    image,
    '/detail/' + encodeURIComponent(id),
    selectedId,
    'profile',
  );
}

export function litterPreview(
  id: string,
  litter: {
    title: string;
    description?: string;
    updates?: (UpdatePhoto & { date: string })[];
  },
  photoId: string | null,
) {
  // Match the gallery order for raw Firestore records and normalized client data.
  const updates = [...(litter.updates || [])].sort((a, b) =>
    (b.date || '').localeCompare(a.date || ''),
  );
  const selected = updates.find(
    (update) => update.photo && litterPhotoId(update) === photoId,
  );
  const image = selected || litterCover({ updates });
  return preview(
    litter.title,
    litter.title,
    litter.description?.trim() ||
      `Parents, photos and updates for ${litter.title} at Aspenleaf Shelties.`,
    image?.photo || '',
    '/litters/' + encodeURIComponent(id),
    selected ? photoId : null,
    'website',
  );
}
