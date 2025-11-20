import { findOrThrowNotFound, throwConflictIfFound, parseISODateParamToUTC, parseStringArrayParam } from '../../src/utils';
import { NotFoundError } from '../../src/models/errors/NotFoundError';
import { ConflictError } from '../../src/models/errors/ConflictError';

describe('utils.ts', () => {
  describe('findOrThrowNotFound', () => {
    it('should return the found item', () => {
      const arr = [{ id: 1 }, { id: 2 }];
      expect(findOrThrowNotFound(arr, x => x.id === 2, 'Not found')).toEqual({ id: 2 });
    });
    it('should throw NotFoundError if not found', () => {
      expect(() => findOrThrowNotFound([{ id: 1 }], x => x.id === 2, 'Not found')).toThrow(NotFoundError);
    });
  });

  describe('throwConflictIfFound', () => {
    it('should throw ConflictError if found', () => {
      expect(() => throwConflictIfFound([{ id: 1 }], x => x.id === 1, 'Conflict')).toThrow(ConflictError);
    });
    it('should do nothing if not found', () => {
      expect(() => throwConflictIfFound([{ id: 1 }], x => x.id === 2, 'Conflict')).not.toThrow();
    });
  });

  describe('parseISODateParamToUTC', () => {
    it('should return undefined for non-string', () => {
      expect(parseISODateParamToUTC(123)).toBeUndefined();
    });
    it('should return undefined for invalid date', () => {
      expect(parseISODateParamToUTC('not-a-date')).toBeUndefined();
    });
    it('should parse valid ISO string', () => {
      const date = '2023-01-01T12:00:00Z';
      expect(parseISODateParamToUTC(date)?.toISOString()).toBe('2023-01-01T12:00:00.000Z');
    });
    it('should decode URI and parse', () => {
      const date = encodeURIComponent('2023-01-01T12:00:00Z');
      expect(parseISODateParamToUTC(date)?.toISOString()).toBe('2023-01-01T12:00:00.000Z');
    });
  });

  describe('parseStringArrayParam', () => {
    it('should parse array of strings', () => {
      expect(parseStringArrayParam(['a', 'b', 'c'])).toEqual(['a', 'b', 'c']);
    });
    it('should parse comma-separated string', () => {
      expect(parseStringArrayParam('a, b, c')).toEqual(['a', 'b', 'c']);
    });
    it('should trim and filter empty strings', () => {
      expect(parseStringArrayParam([' a ', '', 'b', '  ', 'c '])).toEqual(['a', 'b', 'c']);
    });
    it('should return undefined for non-string/array', () => {
      expect(parseStringArrayParam(123)).toBeUndefined();
    });
    it('should return undefined for empty array', () => {
      expect(parseStringArrayParam([])).toEqual([]);
    });
    it('should return undefined for undefined', () => {
      expect(parseStringArrayParam(undefined)).toBeUndefined();
    });
  });
}); 