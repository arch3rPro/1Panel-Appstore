import { createHash, createHmac } from 'node:crypto';
import { actions, prepare } from './actions.mjs';

export function token({ key, auth }, seconds) {
  if (auth === 'md5') return createHash('md5').update(`1panel${key}${seconds}`).digest('hex');
  return createHmac('sha256', key).update(`1panel:${seconds}`).digest('hex');
}

export function clean(value, key) {
  if (typeof value === 'string') {
    let text = key ? value.replaceAll(key, '[已隐藏]') : value;
    text = text.replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/g, '[已隐藏]')
      .replace(/\b(Bearer|Basic)\s+[\w+/=._-]+/gi, '$1 [已隐藏]')
      .replace(/(\w*(?:password|passwd|token|secret|api[_-]?key|authorization)\w*["']?\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}]+)/gi, '$1[已隐藏]')
      .replace(/(:\/\/[^\s/:@]+:)[^@\s]+@/g, '$1[已隐藏]@');
    return text;
  }
  if (Array.isArray(value)) return value.map(item => clean(item, key));
  if (!value || typeof value !== 'object') return value;
  const field = value.envKey || (Object.hasOwn(value, 'value') && value.key);
  if (value.type === 'password' || (typeof field === 'string' && /passw|token|secret|api[_-]?key/i.test(field))) {
    return { field: typeof field === 'string' ? clean(field, key) : undefined, type: value.type, required: value.required, value: '[已隐藏]' };
  }
  const safe = {};
  for (const [name, item] of Object.entries(value)) {
    if (name === 'icon') continue;
    const sensitive = /password|passwd|token|secret|private[_-]?key|api[_-]?key|credential|authorization|cookie|^env$|^vars$|dockercompose|^script$|^pem$|^keypem$|^accesskey$|^configcontent$/i.test(name);
    const keyMaterial = name === 'key' && !Object.hasOwn(value, 'installed') && !Object.hasOwn(value, 'label') && !Object.hasOwn(value, 'value');
    safe[name] = sensitive || keyMaterial ? '[已隐藏]' : clean(item, key);
  }
  return safe;
}

export class PanelError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}
function rejected(code, message) {
  const kind = ({401:'认证被拒绝',403:'访问被拒绝',404:'接口或资源不可用',405:'接口不可用'})[code] || '面板返回错误';
  return new PanelError(kind, `${kind}（${code}）${message ? ` ${message}` : ''}`);
}

export async function request(profile, node, method, path, body, text = false) {
  const url = new URL(`${profile.base}/api/v2${path}`);
  if (node) url.searchParams.set('operateNode', node);
  const time = String(Math.floor(Date.now() / 1000));
  const headers = { '1Panel-Timestamp': time, '1Panel-Token': token(profile, time), Accept: 'application/json' };
  if (node) headers.CurrentNode = encodeURIComponent(node);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res, raw;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual', signal: AbortSignal.timeout(30000) });
    if (res.status >= 300 && res.status < 400) throw new PanelError('地址跳转', '面板地址发生跳转，请检查服务地址和代理前缀。');
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body ?? []) {
      size += chunk.length;
      if (size > 16 * 1024 * 1024) throw new PanelError('响应过大', '响应超过 16 MiB，请缩小分页或日志范围。');
      chunks.push(chunk);
    }
    raw = Buffer.concat(chunks).toString('utf8');
  } catch (e) {
    if (e instanceof PanelError) throw e;
    throw new PanelError('连接失败', `连接失败，请检查地址、网络和证书（${e.cause?.code || e.name}）。`);
  }
  let result;
  try { result = JSON.parse(raw); } catch { /* Log downloads return plain text. */ }
  if (!res.ok) throw rejected(res.status, clean(String(result?.message || ''), profile.key));
  if (text && (res.headers.get('content-disposition')?.includes('attachment') || res.headers.get('content-type')?.startsWith('text/plain'))) return raw;
  if (typeof result?.code !== 'number') throw new PanelError('响应格式异常', '收到的响应缺少面板 API 状态，请检查地址和代理配置。');
  if (result.code !== 200) throw rejected(result.code, clean(String(result.message || ''), profile.key));
  return result.data;
}

export function call(profile, node, name, params = {}) {
  const action = actions[name];
  const { path, body } = prepare(action, params);
  return request(profile, node, action.method, path, body, action.text);
}

const probes = ['monitor.current', 'apps.list', 'containers.list', 'sites.list', 'jobs.list'];
export async function check(profile, node) {
  const reads = {};
  let authenticated = false, denied = false, reached = false;
  for (const name of probes) {
    try {
      const data = await call(profile, node, name, name === 'monitor.current' ? {} : { pageSize: 1 });
      const valid = name === 'monitor.current' ? typeof data?.cpuUsedPercent === 'number' : typeof data?.total === 'number' && (Array.isArray(data.items) || data.items === null);
      if (!valid) throw new PanelError('响应格式异常', '面板返回的数据结构与该查询不符。');
      reached = authenticated = true;
      reads[name] = '已验证可读';
    } catch (e) {
      reads[name] = e.message;
      if (e.kind !== '连接失败') reached = true;
      if (e.kind === '认证被拒绝') denied = true;
      if (['连接失败','地址跳转','认证被拒绝'].includes(e.kind)) break;
    }
  }
  for (const name of probes) reads[name] ??= '未检查';
  return { time: new Date().toISOString(), reachable: reached, authentication: authenticated ? '已验证' : denied ? '认证被拒绝' : '未验证', reads, writes: '未探测' };
}
