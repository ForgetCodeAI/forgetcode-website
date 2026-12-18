import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('legacy search links land on matching single-purpose pages', () => {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  for (const [source, slug, marker] of [
    ['/Teradata/1505-Error-3523-User-does-not-have-Select-Grant-Option-on-the-table', 'teradata-view-grant-option', 'immediate view owner'],
    ['/sftp/1120-rm-delete-files-on-the-remote-server', 'sftp-remove-file', 'pwd</code> confirms the remote'],
    ['/teradata/1573-bteq-logon', 'teradata-bteq-logon', 'SELECT USER;'],
  ]) {
    const destination = '/learn/' + slug + '/';
    assert.deepEqual(config.redirects.find(r => r.source === source), {source, destination, permanent: true});
    const html = readFileSync(new URL('../tensor_lens/static' + destination + 'index.html', import.meta.url), 'utf8');
    assert.ok(html.includes('rel="canonical" href="https://forgetcode.com' + destination + '"'));
    assert.ok(html.includes(marker));
  }
});


test('BTEQ connection check has a standalone, no-credentials interactive example', () => {
  const page = readFileSync(new URL('../tensor_lens/static/learn/teradata-bteq-logon/index.html', import.meta.url), 'utf8');
  assert.match(page, /<code>\.LOGON your-system\/your-user;<\/code>/);
  assert.match(page, /<code>SELECT USER;<\/code>/);
  assert.match(page, /type your password only when BTEQ prompts/);
  assert.match(page, /Teradata Wallet/);
  assert.doesNotMatch(page, /<form\b|<input\b|\.LOGON your-system\/your-user,/i);
});
