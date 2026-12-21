import { Dog, DogPhoto } from '../model/dog';

import { getPreferredDogImage } from '../../../../functions/shared/profile-preview';
export {
  DEFAULT_DOG_IMAGE_URL,
  getPreferredDogImage,
} from '../../../../functions/shared/profile-preview';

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
