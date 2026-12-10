import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export function configPath() {
  return path.resolve(process.env.ONEPANEL_CONFIG || path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), '1panel-devops/config.json'));
}

export function json(text) {
  try { return JSON.parse(text); } catch { throw Error('JSON 格式错误，请检查文件中的引号和括号。'); }
}

export function load(file = configPath()) {
  let config;
  try { config = json(fs.readFileSync(file, 'utf8')); } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    config = { panels: {} };
  }
  if (!config?.panels || typeof config.panels !== 'object' || Array.isArray(config.panels)) throw Error('配置文件缺少 panels 对象。');
  return config;
}

const envProfile = { urlEnv: 'ONEPANEL_BASE_URL', keyEnv: 'ONEPANEL_API_KEY' };
export function available(config) {
  if (!Object.keys(config.panels).length && (process.env.ONEPANEL_BASE_URL || process.env.ONEPANEL_API_KEY)) return { env: envProfile };
  return config.panels;
}

export function select(config, requested, write) {
  const panels = available(config);
  const names = Object.keys(panels);
  if (!names.length) throw Error('请先添加面板连接或设置面板地址和密钥环境变量。');
  const name = requested ?? (names.length === 1 ? names[0] : !write && config.defaultPanel);
  if (!name || !Object.hasOwn(panels, name)) throw Error(`请选择面板：${names.join('、')}`);
  return { name, profile: panels[name] };
}

function value(profile, literal, prefix, dir) {
  const fields = [literal, `${prefix}Env`, `${prefix}File`].filter(k => Object.hasOwn(profile, k));
  if (fields.length !== 1) throw Error(`请为 ${prefix} 设置唯一来源（配置值、环境变量或文件）。`);
  const field = fields[0];
  let v = profile[field];
  if (field.endsWith('Env')) v = process.env[v];
  if (field.endsWith('File')) {
    v = fs.readFileSync(path.resolve(dir, v), 'utf8');
    const selector = profile[`${prefix}Field`];
    if (selector) {
      v = json(v);
      for (const k of selector.split('.')) v = v && Object.hasOwn(v, k) ? v[k] : undefined;
    }
  }
  if (typeof v !== 'string' || !v.trim()) throw Error(`未读取到 ${prefix}，请检查 ${field} 指定的来源。`);
  return v.trim();
}

export function resolveProfile(profile, file = configPath()) {
  const dir = path.dirname(file);
  const base = value(profile, 'url', 'url', dir);
  let url;
  try { url = new URL(base); } catch { throw Error('面板地址格式错误。'); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw Error('面板地址应为 HTTP(S) 服务地址，可包含代理前缀。');
  const auth = profile.auth ?? 'hmac-sha256';
  if (!['hmac-sha256', 'md5'].includes(auth)) throw Error('签名方式支持 hmac-sha256 和 md5。');
  return { base: url.href.replace(/\/$/, ''), key: value(profile, 'apiKey', 'key', dir), auth };
}

export function saveProfile(file, name, profile, makeDefault, previous) {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lock = `${file}.lock`;
  const temp = `${file}.${randomUUID()}`;
  let fd;
  try { fd = fs.openSync(lock, 'wx', 0o600); } catch (e) { if (e.code === 'EEXIST') throw Error('配置正在写入，请稍后重试。'); throw e; }
  try {
    const current = load(file);
    if (JSON.stringify(Object.hasOwn(current.panels, name) ? current.panels[name] : undefined) !== JSON.stringify(previous)) throw Error('连接配置已被其他操作修改，请重新检查。');
    Object.defineProperty(current.panels, name, { value: profile, enumerable: true, configurable: true });
    if (makeDefault) current.defaultPanel = name;
    fs.writeFileSync(temp, `${JSON.stringify(current, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    fs.renameSync(temp, file);
  } finally { fs.rmSync(temp, { force: true }); fs.closeSync(fd); fs.unlinkSync(lock); }
}
