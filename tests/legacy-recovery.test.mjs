import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('legacy search links land on matching single-purpose pages', () => {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  for (const [source, slug, marker] of [
    ['/Teradata/1505-Error-3523-User-does-not-have-Select-Grant-Option-on-the-table', 'teradata-view-grant-option', 'immediate view owner'],
    ['/sftp/1120-rm-delete-files-on-the-remote-server', 'sftp-remove-file', 'pwd</code> confirms the remote'],
  ]) {
    const destination = '/learn/' + slug + '/';
    assert.deepEqual(config.redirects.find(r => r.source === source), {source, destination, permanent: true});
    const html = readFileSync(new URL('../tensor_lens/static' + destination + 'index.html', import.meta.url), 'utf8');
    assert.ok(html.includes('rel="canonical" href="https://forgetcode.com' + destination + '"'));
    assert.ok(html.includes(marker));
  }
});
