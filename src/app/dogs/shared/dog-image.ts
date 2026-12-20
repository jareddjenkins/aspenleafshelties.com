import { Dog, DogPhoto } from '../model/dog';

export const DEFAULT_DOG_IMAGE_URL =
  'assets/images/dog-photo-unavailable-square.png';

export function isUsableDogImageUrl(
  imageUrl: string | null | undefined,
): imageUrl is string {
  return typeof imageUrl === 'string' && imageUrl.trim().length > 0;
}

// Older records have a single profile photo. Include it when the gallery is
// first edited so an upload or a new default never displaces the original.
export function getDogPhotos(dog: Partial<Dog>): DogPhoto[] {
  if (dog.photos) {
    return dog.photos;
  }

  const detailUrl = getPreferredDogImage(dog, 'detail');
  if (!isUsableDogImageUrl(detailUrl)) {
    return [];
  }

  return [
    {
      id: 'profile',
      cardUrl: getPreferredDogImage(dog, 'card'),
      detailUrl,
      cardPath: dog.profileCardImagePath ?? null,
      detailPath: dog.profileDetailImagePath ?? null,
      comment: '',
    },
  ];
}

export function getPreferredDogImage(
  dog: Partial<Dog> | undefined,
  variant: 'card' | 'detail' = 'card',
): string {
  if (!dog) {
    return '';
  }

  // An explicitly empty gallery also clears the admin preview's legacy image.
  if (dog.photos?.length === 0) return '';

  const photo = dog.photos?.[0];
  if (variant === 'detail') {
    return (
      photo?.detailUrl ||
      dog.profileDetailImageUrl ||
      dog.profileCardImageUrl ||
      dog.profileImageUrl ||
      ''
    );
  }
  return (
    photo?.cardUrl ||
    dog.profileCardImageUrl ||
    dog.profileDetailImageUrl ||
    dog.profileImageUrl ||
    ''
  );
}
