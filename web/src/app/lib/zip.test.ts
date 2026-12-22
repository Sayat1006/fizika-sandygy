import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { crc32, zip } from './zip';

const b = (s: string) => new TextEncoder().encode(s);
it('crc32', () => { expect(crc32(b('123456789'))).toBe(0xcbf43926); });
it('архив басқа бағдарламада ашылады, қазақша атаулар сақталады', async () => {
  const p = join(mkdtempSync(join(tmpdir(), 'zip-')), 'a.zip');
  writeFileSync(p, new Uint8Array(await zip([{ name: '7-сынып №3 Жылдамдық/ҚМЖ.docx', data: b('сәлем') }, { name: 'б.pdf', data: new Uint8Array(70000).fill(7) }]).arrayBuffer()));
  const out = execFileSync('python3', ['-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(),"|".join(z.namelist()),len(z.read("б.pdf")))', p], { env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }).toString().trim();
  expect(out).toBe('None 7-сынып №3 Жылдамдық/ҚМЖ.docx|б.pdf 70000');
});
