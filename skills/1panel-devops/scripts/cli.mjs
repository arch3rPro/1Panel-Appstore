#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Writable } from 'node:stream';
import { createInterface } from 'node:readline/promises';
import { randomUUID, createHmac } from 'node:crypto';
import { parseArgs } from 'node:util';
import { actions } from './actions.mjs';
import { lifecycle, operateApp } from './apps.mjs';
import { call, check, clean } from './client.mjs';
import { available, configPath, json, load, resolveProfile, saveProfile, select } from './profiles.mjs';

const output = value => console.log(JSON.stringify(value, null, 2));

function input(file) {
  if (!file) return {};
  const v = json(fs.readFileSync(file === '-' ? 0 : file, 'utf8'));
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('请输入 JSON 对象。');
  return v;
}
async function hiddenKey() {
  if (!process.stdin.isTTY) throw Error('请在交互终端输入密钥，或使用环境变量或私有配置文件。');
  const silent = new Writable({ write(chunk, encoding, callback) { callback(); } });
  const rl = createInterface({ input: process.stdin, output: silent, terminal: true });
  process.stderr.write('输入 API Key（隐藏输入）：');
  try { return await rl.question(''); } finally { rl.close(); process.stderr.write('\n'); }
}

function statusFile(profile, name, node) {
  const tag = createHmac('sha256', profile.key).update(JSON.stringify([configPath(), name, profile.base, profile.auth, node || ''])).digest('hex');
  return path.join(process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local/state'), '1panel-devops', `${tag}.json`);
}
function writeState(file, status) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomUUID()}`;
  try { fs.writeFileSync(tmp, JSON.stringify(status), { mode: 0o600, flag: 'wx' }); fs.renameSync(tmp, file); }
  finally { fs.rmSync(tmp, { force: true }); }
}

function recordOperation(file, action, state) {
  try {
    writeState(path.join(`${file}.operations`, `${action}.json`), { action, state, time: new Date().toISOString() });
  } catch { console.error('无法保存此次操作的本地检查记录。'); }
}

function observations(file) {
  const dir = `${file}.operations`;
  try { return fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => json(fs.readFileSync(path.join(dir, f), 'utf8'))); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
}

async function main() {
  const { positionals, values: flags } = parseArgs({ allowPositionals: true, options: {
    panel: { type: 'string' }, node: { type: 'string' }, input: { type: 'string' }, url: { type: 'string' },
    default: { type: 'boolean' }, help: { type: 'boolean' },
  } });
  const [cmd] = positionals;
  if (!cmd || flags.help || cmd === 'help') {
    console.log('node cli.mjs <命令> [--panel 面板] [--node 节点] [--input 文件或 -]\n连接：panels、configure、check。业务操作：actions 查看清单。');
    return;
  }
  if (positionals.length !== 1) throw Error('每次调用请输入一个命令。');
  if (cmd === 'actions') {
    output([...Object.entries(actions).map(([name, a]) => ({ name, mode: a.write ? '变更' : '读取', path: a.path, defaults: a.defaults })), ...lifecycle.map(name => ({ name, mode: '变更并核验' }))]);
    return;
  }
  const file = configPath(), config = load(file);
  if (cmd === 'panels') {
    output(Object.entries(available(config)).map(([name, p]) => {
      let check = null;
      try { check = json(fs.readFileSync(statusFile(resolveProfile(p), name, flags.node), 'utf8')); } catch { /* No current result for this connection. */ }
      return { name, default: config.defaultPanel === name, lastCheck: check };
    }));
    return;
  }
  const data = input(flags.input);
  if (cmd === 'configure') {
    if (!flags.panel) throw Error('请用 --panel 指定连接名称。');
    if (flags.url) data.url = flags.url;
    if (!['apiKey','keyFile','keyEnv'].some(k => Object.hasOwn(data,k))) data.apiKey = await hiddenKey();
    const profile = resolveProfile(data);
    const result = await check(profile, flags.node);
    const old = Object.hasOwn(config.panels, flags.panel) ? config.panels[flags.panel] : undefined;
    if (old && result.authentication !== '已验证') {
      output({ panel: flags.panel, saved: false, message: '新连接未通过认证，原配置已保留。', ...result });
      process.exitCode = 1; return;
    }
    saveProfile(file, flags.panel, data, flags.default, old);
    writeState(statusFile(profile, flags.panel, flags.node), result);
    output({ panel: flags.panel, saved: true, ...result });
    if (result.authentication !== '已验证') process.exitCode = 1;
    return;
  }
  const appWorkflow = lifecycle.includes(cmd);
  if (cmd !== 'check' && !appWorkflow && !Object.hasOwn(actions, cmd)) throw Error('未知操作，请运行 actions 查看命令。');
  const a = actions[cmd];
  const { name, profile: spec } = select(config, flags.panel, appWorkflow || a?.write);
  const profile = resolveProfile(spec);
  const target = { panel: name, node: flags.node || '面板默认节点' };
  const evidence = statusFile(profile, name, flags.node);
  if (cmd === 'check') {
    const result = await check(profile, flags.node);
    result.observedOperations = observations(evidence);
    writeState(evidence, result);
    output({ ...target, ...result });
    if (result.authentication !== '已验证') process.exitCode = 1;
    return;
  }
  if (cmd === 'apps.list' && (data.sync || data.checkUpdate)) throw Error('应用列表仅执行查询。');
  if (data.nodes?.length || data.pushNode) throw Error('请逐个指定目标节点。');
  if (a?.task) data.taskID ||= randomUUID();
  try {
    const result = appWorkflow ? await operateApp(profile, flags.node, cmd, data) : await call(profile, flags.node, cmd, data);
    if (a?.write || (appWorkflow && result.state === '已核验')) {
      recordOperation(evidence, cmd, appWorkflow ? '已核验结果' : '面板曾受理此请求');
    }
    output({ ...target, time: new Date().toISOString(), action: cmd, ...(a?.write && { state: '面板已受理', taskID: data.taskID }), result: clean(result, profile.key) });
    if (appWorkflow && result.state !== '已核验') process.exitCode = 1;
  } catch (e) {
    if (a?.write && e.kind === '访问被拒绝') recordOperation(evidence, cmd, '此请求曾被拒绝');
    output({ ...target, action: cmd, taskID: data.taskID, error: clean(e.message, profile.key) }); process.exitCode = 1;
  }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
