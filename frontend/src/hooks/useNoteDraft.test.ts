import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useNoteDraft } from './useNoteDraft';

const KEY = 'emr_note_draft_MR001';

beforeEach(() => {
  localStorage.clear();
});

describe('useNoteDraft', () => {
  it('starts clean when the stored draft is corrupt JSON (audit #20)', () => {
    localStorage.setItem(KEY, '{not valid json');
    const { result } = renderHook(() => useNoteDraft('MR001'));
    expect(result.current.draft).toEqual({});
  });

  it('restores a valid stored draft', () => {
    localStorage.setItem(KEY, JSON.stringify({ chief_complaint: 'saved' }));
    const { result } = renderHook(() => useNoteDraft('MR001'));
    expect(result.current.draft).toEqual({ chief_complaint: 'saved' });
  });

  it('clear() removes the stored draft', () => {
    localStorage.setItem(KEY, JSON.stringify({ a: 'b' }));
    const { result } = renderHook(() => useNoteDraft('MR001'));
    act(() => {
      result.current.clear();
    });
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
