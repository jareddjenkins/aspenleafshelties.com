import { readDogGender } from './firestore-public-data.service';

describe('Firestore dog gender', () => {
  it('keeps the stored male and female values', () => {
    for (const value of [1, '1', true]) expect(readDogGender(value)).toBeTrue();
    for (const value of [0, '0', false])
      expect(readDogGender(value)).toBeFalse();
  });

  it('keeps missing, null and unrecognized values unknown', () => {
    for (const value of [undefined, null, '', 2, 'unknown'])
      expect(readDogGender(value)).toBeNull();
  });
});
