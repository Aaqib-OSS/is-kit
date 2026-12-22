import { getTag, OBJECT_TAG_ERROR } from '../../src/utils/object-tags';

describe('utils/object-tags', () => {
  it('returns stable tags for supported built-ins', () => {
    expect(getTag(new Error('boom'))).toBe(OBJECT_TAG_ERROR);
  });
});
