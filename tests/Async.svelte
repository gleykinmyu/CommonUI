<script lang="ts">
  import {
    FileBrowser,
    RequestButton,
    type DirectoryReader,
    type FileEntry,
  } from '@gleykinmyu/common-ui';
  let complete: (() => void) | undefined;
  let attempts = 0;
  let cancelled = $state(false);
  const list: DirectoryReader = (id, signal) => {
    if (id === 'slow')
      return new Promise<FileEntry[]>((resolve) => {
        signal.addEventListener('abort', () => (cancelled = true));
        complete = () => resolve([{ name: 'Stale result', id: 'old', kind: 'file' }]);
      });
    if (id === 'retry' && !attempts++) throw new Error('Unavailable');
    if (id === 'retry') return [{ name: 'Recovered', id: 'ok', kind: 'file' }];
    return [
      { id: 'slow', name: 'Slow', kind: 'folder' },
      { id: 'retry', name: 'Retry', kind: 'folder' },
    ];
  };
  let finish: (() => void) | undefined;
  let calls = 0;
  const request = () =>
    new Promise<void>((resolve) => {
      if (++calls === 1) finish = resolve;
      else resolve();
    });
</script>

<FileBrowser {list} root="Remote" />
<button type="button" disabled={!cancelled} onclick={() => complete?.()}>Complete stale read</button
>
<RequestButton label="Submit" {request} timeout={100} />
<button type="button" onclick={() => finish?.()}>Complete old request</button>
