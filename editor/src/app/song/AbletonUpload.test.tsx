import {gzipSync} from 'node:zlib';
import {fireEvent, render, waitFor} from '@testing-library/react';
import Long from 'long';
import {describe, expect, it, vi} from 'vitest';
import {DispatcherContext} from '../../dispatcher/dispatcher';
import {AbletonUpload} from './AbletonUpload';

describe('AbletonUpload', () => {
  it('imports sorted locators from a gzipped Ableton project', async () => {
    const songId = Long.fromNumber(123);
    const dispatch = vi.fn();
    const xml = `
      <Ableton><Locators><Locators>
        <Locator><Name Value="Chorus"/><Time Value="16"/></Locator>
        <Locator><Name Value="Intro"/><Time Value="0"/></Locator>
      </Locators></Locators></Ableton>
    `;
    const compressed = new Uint8Array(gzipSync(xml));
    const file = Object.assign(new Blob([compressed.buffer]), {name: 'song.als'});
    const {container} = render(
      <DispatcherContext.Provider value={dispatch}>
        <AbletonUpload songId={songId} />
      </DispatcherContext.Provider>
    );

    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: {files: [file]},
    });

    await waitFor(() => expect(dispatch).toHaveBeenCalledTimes(3));
    expect(dispatch.mock.calls.map(([action]) => action)).toEqual([
      {type: 'REMOVE_ALL_SECTIONS', songId},
      {type: 'ADD_SECTION', songId, section: {name: 'Intro', start: 0}},
      {type: 'ADD_SECTION', songId, section: {name: 'Chorus', start: 16}},
    ]);
  });
});
