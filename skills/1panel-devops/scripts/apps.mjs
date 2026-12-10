import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { call, request } from './client.mjs';

export const lifecycle = ['apps.upgrade', 'apps.restart', 'apps.start', 'apps.stop', 'apps.uninstall'];

async function instance(profile, node, name) {
  if (typeof name !== 'string' || !name) throw Error('请指定已安装的实例名。');
  const matches = [];
  for (let page = 1; ; page++) {
    const data = await call(profile, node, 'apps.list', { name, page, pageSize: 100 });
    if (!Number.isSafeInteger(data?.total) || data.total < 0 || (!Array.isArray(data.items) && !(data.items === null && data.total === 0))) throw Error('应用列表响应异常。');
    matches.push(...(data.items || []).filter(x => x.name === name));
    if (page * 100 >= data.total || !data.items?.length) break;
  }
  if (matches.length !== 1 || !Number.isSafeInteger(matches[0].id)) throw Error(`匹配到 ${matches.length} 个同名实例，请核对面板、节点及安装名称。`);
  return matches[0];
}

export async function operateApp(profile, node, action, params) {
  const op = action.split('.')[1];
  const allowed = op === 'upgrade' ? ['name', 'version', 'backup'] : ['name'];
  if (Object.keys(params).some(field => !allowed.includes(field))) throw Error(`此操作支持的输入为 ${allowed.join('、')}。`);
  if (params.backup !== undefined && typeof params.backup !== 'boolean') throw Error('升级备份选项应为 true 或 false。');
  const before = await instance(profile, node, params.name);
  const taskID = randomUUID();
  const body = { installId: before.id, operate: op === 'uninstall' ? 'delete' : op, taskID };
  let targetVersion;
  if (op === 'upgrade') {
    const versions = await call(profile, node, 'apps.versions', { appInstallID: before.id });
    if (!params.version) throw Error('请指定升级版本，或用 latest 选择面板推荐的首个版本。');
    const target = params.version === 'latest' ? versions?.[0] : versions?.find(v => v.version === params.version);
    if (!target?.detailId) throw Error('面板没有返回该目标版本。');
    targetVersion = target.version;
    body.detailId = target.detailId;
    if (typeof params.backup === 'boolean') body.backup = params.backup;
  }
  if (op === 'uninstall') {
    const deps = await call(profile, node, 'apps.dependencies', { id: before.id });
    if (deps && (!Array.isArray(deps) || deps.length)) return { state: '存在关联资源，请先处理依赖', dependencies: deps, submitted: false };
    Object.assign(body, { deleteDB: false, deleteBackup: false, deleteImage: false, forceDelete: false });
  }
  // Preserve the task ID even if the server received a write but its response was lost.
  let submission = '面板已受理';
  try { await request(profile, node, 'POST', '/apps/installed/op', body); } catch (e) {
    if (['认证被拒绝','访问被拒绝','接口或资源不可用','接口不可用'].includes(e.kind)) throw e;
    submission = e.message;
  }
  const receipt = { submission, taskID, instance: before.name, installId: before.id, previousVersion: before.version, targetVersion };
  const status = op === 'uninstall' ? 'deleted' : op === 'stop' ? 'stopped' : 'running';
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt) await delay(1500);
    try {
      const after = await call(profile, node, 'apps.info', { id: before.id });
      receipt.observed = { status: after.status, version: after.version };
      const reached = after.status?.toLowerCase() === status && (!targetVersion || after.version === targetVersion);
      const tasks = await call(profile, node, 'tasks.list', { taskID, pageSize: 5 }).catch(() => null);
      const task = tasks?.items?.find(t => (t.id ?? t.taskID) === taskID);
      if (/^(failed|error|canceled|cancelled)$/i.test(task?.status)) return { ...receipt, state: '任务失败' };
      const changed = before.status?.toLowerCase() !== status || (targetVersion && before.version !== targetVersion);
      if (reached && (changed || /^success$/i.test(task?.status))) return { ...receipt, state: '已核验' };
    } catch (e) { receipt.readback = e.message; break; }
  }
  return { ...receipt, state: '待核验，请按任务和实例继续查询' };
}
