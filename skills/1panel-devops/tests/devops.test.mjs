import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { clean, token } from '../scripts/client.mjs';
import { prepare, actions } from '../scripts/actions.mjs';

const skill = fileURLToPath(new URL('../', import.meta.url));
test('both signing algorithms, path substitution and credential filtering', () => {
  const key = 'mock-credential', t = '10';
  assert.equal(token({ key, auth: 'md5' }, t), createHash('md5').update('1panelmock-credential10').digest('hex'));
  assert.equal(token({ key, auth: 'hmac-sha256' }, t), createHmac('sha256', key).update('1panel:10').digest('hex'));
  assert.throws(() => prepare(actions['apps.info'], { id: '..' }));
  assert.throws(() => prepare(actions['sites.set-https'], { id: 1, websiteId: 2 }));
  const printable = JSON.stringify(clean({ line: `token=abc123 ${key}`, env: 'hidden1', params: [{ key: 'ADMIN_PASSWORD', value: 'hidden2' }], privateKey: 'hidden3' }, key));
  assert.doesNotMatch(printable, /abc123|mock-credential|hidden[123]/);
});

async function panel(t, key) {
  const requests = [];
  let version = '1.0', taskID, deps = [], redirect, dropReply = false;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://test');
    const route = url.pathname.replace('/api/v2', '');
    let text = '';
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : undefined;
    requests.push({ route, node: url.searchParams.get('operateNode'), headers: req.headers, body });
    if (redirect) { res.writeHead(307, { Location: redirect }).end(); return; }
    const respond = (data, code = 200) => res.end(JSON.stringify({ data, code, message: code === 200 ? '' : '访问受限' }));
    const expected = createHmac('sha256', key).update(`1panel:${req.headers['1panel-timestamp']}`).digest('hex');
    if (req.headers['1panel-token'] !== expected) return respond(null, 401);
    switch (route) {
      case '/dashboard/current/node': return respond({ cpuUsedPercent: 0 });
      case '/apps/installed/search': return respond({ total: 1, items: [{ id: 9, name: 'aihot-test', status: 'Running', version }] });
      case '/apps/installed/update/versions': return respond([{ detailId: 12, version: '2.0' }]);
      case '/apps/installed/op':
        version = '2.0'; taskID = body.taskID;
        if (dropReply) { dropReply = false; req.socket.destroy(); return; }
        return respond({});
      case '/apps/installed/info/9': return respond({ status: 'Running', version });
      case '/apps/installed/delete/check/9': return respond(deps);
      case '/logs/tasks/search': return respond({ items: [{ id: taskID, status: 'Success' }], total: 1 });
      case '/containers/search': return respond({ items: [], total: 0 });
      case '/websites/search': return respond(null, 404);
      case '/cronjobs/search': return respond(null, 403);
      case '/cronjobs/search/records': return respond({ items: [{ id: 45, cronjobID: body.cronjobID, status: 'Failed' }], total: 1 });
      case '/cronjobs/records/log': return respond('备份空间不足 password=log-private');
      case '/containers/download/log': res.setHeader('Content-Type', 'text/plain'); return res.end('ready token=log-private');
      case '/backups/record/search': return respond({ items: [{ id: 7, type: body.type, status: 'Success' }], total: 1 });
      default: return respond(null, 404);
    }
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return { url: `http://127.0.0.1:${server.address().port}`, requests, setDeps(value) { deps = value; }, setRedirect(value) { redirect = value; }, loseNextReply() { dropReply = true; } };
}

test('isolated install, two panels, connection checks, rotation and app lifecycle', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), '1panel-devops-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const install = path.join(root, 'client skills', '1panel-devops');
  await fs.cp(skill, install, { recursive: true });
  const file = path.join(root, 'settings', 'config.json');
  const env = { PATH: process.env.PATH, ONEPANEL_CONFIG: file, XDG_STATE_HOME: path.join(root, 'state'), STAGING_KEY: 'test-staging-key' };
  const staging = await panel(t, 'test-staging-key');
  const prod = await panel(t, 'test-prod-key');
  async function run(args, input) {
    const child = spawn(process.execPath, [path.join(install, 'scripts/cli.mjs'), ...args], { cwd: root, env });
    let stdout = '', stderr = '';
    child.stdout.on('data', s => stdout += s); child.stderr.on('data', s => stderr += s);
    const finished = once(child, 'close');
    child.stdin.end(input === undefined ? '' : JSON.stringify(input));
    const [code] = await finished;
    assert.doesNotMatch(stdout + stderr, /test-(staging|prod)-key/);
    return { code, result: stdout ? JSON.parse(stdout) : null, stderr };
  }
  const configure = (name, obj) => run(['configure', '--panel', name, '--input', '-', '--default'], obj);
  env.ONEPANEL_BASE_URL = staging.url; env.ONEPANEL_API_KEY = env.STAGING_KEY;
  assert.equal((await run(['check'])).result.panel, 'env');
  assert.equal((await configure('测试', { url: staging.url, keyEnv: 'STAGING_KEY' })).code, 0);
  await fs.writeFile(path.join(root, 'settings', 'existing.json'), JSON.stringify({ prod: { url: prod.url, key: 'test-prod-key' } }));
  const external = { urlFile: 'existing.json', urlField: 'prod.url', keyFile: 'existing.json', keyField: 'prod.key' };
  assert.equal((await configure('生产', external)).code, 0);
  assert.equal((await fs.stat(file)).mode & 0o777, 0o600);
  assert.doesNotMatch(await fs.readFile(file, 'utf8'), /test-prod-key/);
  const verified = await run(['check', '--panel', '生产', '--node', '广州']);
  assert.equal(verified.result.authentication, '已验证');
  assert.equal(verified.result.reads['containers.list'], '已验证可读');
  assert.match(verified.result.reads['jobs.list'], /拒绝/);
  assert.match(verified.result.reads['sites.list'], /不可用/);
  assert.equal(verified.result.writes, '未探测');
  assert.ok(prod.requests.slice(-5).every(r => r.node === '广州' && r.headers.currentnode === encodeURIComponent('广州')));
  assert.ok((await run(['panels', '--node', '广州'])).result.find(p => p.name === '生产').lastCheck.time);
  const old = await fs.readFile(file, 'utf8');
  const failed = await configure('生产', { url: prod.url, apiKey: 'incorrect' });
  assert.equal(failed.result.saved, false); assert.equal(await fs.readFile(file, 'utf8'), old);
  const prodCount = prod.requests.length;
  assert.notEqual((await run(['apps.upgrade', '--input', '-'], { name: 'aihot-test', version: 'latest' })).code, 0);
  const upgraded = await run(['apps.upgrade', '--panel', '测试', '--input', '-'], { name: 'aihot-test', version: 'latest' });
  assert.equal(upgraded.result.result.state, '已核验'); assert.equal(upgraded.result.result.observed.version, '2.0');
  assert.equal(staging.requests.filter(r => r.route === '/apps/installed/op').length, 1);
  assert.equal(prod.requests.length, prodCount);
  const checked = await run(['check', '--panel', '测试']);
  assert.equal(checked.result.observedOperations[0].action, 'apps.upgrade');
  const otherNode = await run(['check', '--panel', '测试', '--node', '广州']);
  assert.deepEqual(otherNode.result.observedOperations, []);
  staging.setDeps([{ name: 'example.test', type: 'website' }]);
  const uninstall = await run(['apps.uninstall', '--panel', '测试', '--input', '-'], { name: 'aihot-test' });
  assert.equal(uninstall.result.result.submitted, false);
  assert.equal(staging.requests.filter(r => r.route === '/apps/installed/op').length, 1);
  staging.loseNextReply();
  const restart = await run(['apps.restart', '--panel', '测试', '--input', '-'], { name: 'aihot-test' });
  assert.equal(restart.result.result.state, '已核验');
  assert.match(restart.result.result.submission, /连接失败/);
  assert.equal(staging.requests.filter(r => r.route === '/apps/installed/op').length, 2);
  const history = await run(['jobs.records', '--panel', '测试', '--input', '-'], { cronjobID: 3 });
  assert.equal(history.result.result.items[0].status, 'Failed');
  const log = await run(['jobs.log', '--panel', '测试', '--input', '-'], { id: history.result.result.items[0].id });
  assert.match(log.result.result, /备份空间不足/); assert.doesNotMatch(log.result.result, /log-private/);
  const logs = await run(['containers.logs', '--panel', '测试', '--input', '-'], { container: 'web' });
  assert.equal(logs.result.result, 'ready token=[已隐藏]');
  const records = await run(['backup.records', '--panel', '测试', '--input', '-'], { type: 'mysql' });
  assert.equal(records.result.result.items[0].type, 'mysql');
  staging.setRedirect(prod.url);
  const redirect = await run(['check', '--panel', '测试']);
  assert.equal(redirect.result.authentication, '未验证'); assert.equal(prod.requests.length, prodCount);
  delete env.STAGING_KEY;
  assert.notEqual((await run(['check', '--panel', '测试'])).code, 0);
});
