export type FileEntry = {
  id: string;
  name: string;
  kind: 'file' | 'folder';
  size?: number;
  modified?: number;
  type?: string;
};
export type DirectoryReader = (
  folder: string | null,
  signal: AbortSignal,
) => readonly FileEntry[] | Promise<readonly FileEntry[]>;

export function localFiles(files: Iterable<File> | ArrayLike<File>) {
  const listings = new Map<string | null, FileEntry[]>([[null, []]]);
  const originals = new Map<string, File>();
  for (const file of Array.from(files)) {
    const parts = (file.webkitRelativePath || file.name).split('/');
    const name = parts.pop()!;
    let parent: string | null = null;
    for (const part of parts) {
      const id: string = (parent ?? '') + '/' + part;
      if (!listings.has(id)) {
        listings.set(id, []);
        listings.get(parent)!.push({ id, name: part, kind: 'folder' });
      }
      parent = id;
    }
    const id = 'file:' + originals.size;
    originals.set(id, file);
    listings
      .get(parent)!
      .push({
        id,
        name,
        kind: 'file',
        size: file.size,
        type: file.type,
        modified: file.lastModified,
      });
  }
  const list: DirectoryReader = (folder) => listings.get(folder) ?? [];
  return { list, getFile: (id: string) => originals.get(id) };
}

export function formatBytes(size?: number) {
  if (size === undefined || !Number.isFinite(size) || size < 0) return '—';
  let unit = 0;
  while (size >= 1024 && unit < 4) {
    size /= 1024;
    unit++;
  }
  return Number(size.toFixed(1)) + ' ' + ['B', 'KiB', 'MiB', 'GiB', 'TiB'][unit];
}
