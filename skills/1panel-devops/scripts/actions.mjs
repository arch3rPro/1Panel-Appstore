// Paths are relative to the panel's /api/v2 prefix. POST is also used for searches.
const page = { page: 1, pageSize: 30 };
const ordered = { ...page, orderBy: 'name', order: 'ascending' };
const get = path => ({ method: 'GET', path });
const query = (path, defaults = {}) => ({ method: 'POST', path, defaults });
const change = (path, task = false) => ({ method: 'POST', path, write: true, task });

export const actions = {
  'nodes.list': get('/core/nodes/simple/all'),
  'monitor.current': get('/dashboard/current/node'),
  'monitor.cpu': get('/dashboard/current/top/cpu'),
  'monitor.memory': get('/dashboard/current/top/mem'),
  'monitor.history': query('/hosts/monitor/search'),
  'apps.catalog': query('/apps/search', page),
  'apps.catalog-entry': get('/apps/:key'),
  'apps.form': get('/apps/detail/:id/:version/:type'),
  'apps.sync-local': change('/apps/sync/local', true),
  'apps.sync-remote': change('/apps/sync/remote', true),
  'apps.list': query('/apps/installed/search', page),
  'apps.info': get('/apps/installed/info/:id'),
  'apps.versions': query('/apps/installed/update/versions', { loadCompose: false }),
  'apps.install': change('/apps/install', true),
  'apps.parameters': get('/apps/installed/params/:id'),
  'apps.configure': change('/apps/installed/params/update'),
  'apps.dependencies': get('/apps/installed/delete/check/:id'),
  'containers.list': query('/containers/search', { ...ordered, state: 'all' }),
  'containers.stats': get('/containers/stats/:id'),
  'containers.logs': { ...query('/containers/download/log', { containerType: 'container', since: 'all', tail: 100 }), text: true },
  'containers.operate': change('/containers/operate', true),
  'compose.list': query('/containers/compose/search', page),
  'compose.deploy': change('/containers/compose', true),
  'compose.update': change('/containers/compose/update', true),
  'compose.operate': change('/containers/compose/operate', true),
  'sites.list': query('/websites/search', { ...ordered, orderBy: 'primary_domain' }),
  'sites.info': get('/websites/:id'),
  'sites.create': change('/websites'),
  'sites.update': change('/websites/update'),
  'sites.operate': change('/websites/operate'),
  'sites.domains': get('/websites/domains/:id'),
  'sites.add-domains': change('/websites/domains'),
  'sites.proxies': query('/websites/proxies'),
  'sites.update-proxy': change('/websites/proxies/update'),
  'sites.https': get('/websites/:id/https'),
  'sites.set-https': change('/websites/:id/https'),
  'certs.list': query('/websites/ssl/search', page),
  'certs.info': get('/websites/ssl/:id'),
  'certs.create': change('/websites/ssl'),
  'certs.obtain': change('/websites/ssl/obtain'),
  'db.instances': query('/databases/db/search', ordered),
  'db.mysql-list': query('/databases/search', ordered),
  'db.mysql-create': change('/databases'),
  'db.pg-list': query('/databases/pg/search', ordered),
  'db.pg-create': change('/databases/pg'),
  'db.mongo-list': query('/databases/mongodb/search', ordered),
  'db.mongo-create': change('/databases/mongodb'),
  'backup.records': query('/backups/record/search', page),
  'backup.create': change('/backups/backup', true),
  'backup.restore': change('/backups/recover', true),
  'jobs.list': query('/cronjobs/search', ordered),
  'jobs.info': query('/cronjobs/load/info'),
  'jobs.create': change('/cronjobs'),
  'jobs.update': change('/cronjobs/update'),
  'jobs.status': change('/cronjobs/status'),
  'jobs.run': change('/cronjobs/handle'),
  'jobs.records': query('/cronjobs/search/records', page),
  'jobs.log': query('/cronjobs/records/log'),
  'tasks.list': query('/logs/tasks/search', page),
  'tasks.log': query('/logs/tasks/read', { ...page, latest: true }),
  'logs.system': query('/logs/system/read', { pageSize: 50 }),
};

export function prepare(action, params) {
  const body = { ...action.defaults, ...params };
  if (action.path === '/websites/:id/https' && action.write) {
    if (body.websiteId !== undefined && body.websiteId !== body.id) throw Error('站点名称解析结果与 HTTPS 配置目标不一致。');
    body.websiteId = body.id;
  }
  const path = action.path.replace(/:(\w+)/g, (_, k) => {
    const v = String(body[k] ?? '');
    if (!v || /[\/\\\x00-\x1f]/.test(v) || v === '.' || v === '..') throw Error(`请提供有效的路径字段 ${k}。`);
    delete body[k];
    return encodeURIComponent(v);
  });
  if (action.method === 'GET' && Object.keys(body).length) throw Error('请只提供该查询需要的路径字段。');
  return { path, body: action.method === 'GET' ? undefined : body };
}
