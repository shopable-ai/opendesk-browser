import { endpointFrom, exportShare, freshConfig, localClientFrom, migrateV1, profileFrom, ruleFrom, sourceFrom, validateConfig } from './domain/config';
import {validateHeaderActions} from './domain/header-actions';
import { errorCodeOf } from './domain/error-codes';
import type { ConfigState, RuleTarget, ViewState } from './domain/types';
import type { Request, Response } from './domain/messages';
import { aiSite, diagnosticUrl, PUBLIC_HTTPS_CHECK, defaultFavorites, safePublicDomain, siteForDomain } from './diagnostics/catalog';
import { statistics } from './diagnostics/logic';
import type { HttpCheck } from './diagnostics/http';
import { MAX_FAVORITES, migrateFavorites, prioritizeFavorites, favoriteGroup } from './diagnostics/favorites';
import type { DiagnosticSite, DiagnosticsSnapshot } from './diagnostics/types';
import type { UsageSnapshot } from './usage/types';

/** Adapter owns native confirmation and permissions; the service never retries Enable. */
export interface ManagedStatus {
  state: 'enabled' | 'disabled' | 'unavailable' | 'conflict';
  canStop: boolean;
  control: ViewState['runtime']['control'];
  reason: string | null;
  statusErrorCode?: string;
  permission?: boolean | null;
  browserMode?: string | null;
  /** Adapter resolves only the native-verified route; never saved intent alone. */
  activeConfig?: ConfigState | null;
  routeVersion?: string | null;
}
export interface ProxyServiceOptions {
  load(): Promise<{ config: ConfigState; etag: string }>;
  /** Return the confirmed new ETag (or {etag}); otherwise the service reloads. */
  save(config: ConfigState, etag: string, ifProxyReleased?: boolean): Promise<unknown>;
  status(): Promise<ManagedStatus>;
  /** Pure adapter validation, before requesting a new route. */
  validateApply?(config: ConfigState): void;
  apply(config: ConfigState): Promise<ManagedStatus>;
  switchRoute?(config: ConfigState, etag: string): Promise<ManagedStatus>;
  stop(ifCurrentEtag?: string): Promise<ManagedStatus>;
  preview?: boolean;
  checkSite?(id:string):Promise<HttpCheck>;
  loadFavorites?():Promise<{favorites:DiagnosticSite[];etag:string}>;
  saveFavorites?(favorites:DiagnosticSite[],etag:string):Promise<void>;
  currentTarget?():Promise<string|null>;
}
export type ServiceState = ViewState & {
  configEtag: string;
  runtime: ViewState['runtime'] & { state: ManagedStatus['state']; canStop: boolean; reason: string | null; statusErrorCode?: string; permission?: boolean | null; outcomeUnknown: boolean; stopFinalizationPending: boolean; preview: boolean };
};
export type ServiceResponse =
  | (Omit<Extract<Response, { ok: true }>, 'diagnostics'> & { state: ServiceState; preview: boolean; diagnostics?: DiagnosticsSnapshot & { preview: boolean; generation: number } })
  | { ok: false; error: string; errorCode: string; code?: string; runtime?: ServiceState['runtime'] };
// Diagnostic syntax is not evidence that an operation had no side effect.
const isStatusCode = (value: unknown): value is string => typeof value === 'string' &&
  /^E_[A-Z0-9_]{1,60}$/.test(value) && value.trim() === value;
const safeStatusCode = (value: unknown) => isStatusCode(value) ? value : 'E_OUTCOME_UNKNOWN';
function statusRefusal(value: ManagedStatus) {
  return value.statusErrorCode ?? (value.permission === false ? 'E_PERMISSION_DENIED' : undefined);
}
const clone = <T>(value: T): T => structuredClone(value);
function fail(code: string, detail: string): never { throw Object.assign(new Error(detail), { code }); }
function upsert<T extends { id: string }>(rows: T[], record: T): T[] {
  return rows.some(row => row.id === record.id) ? rows.map(row => row.id === record.id ? record : row) : [...rows, record];
}

/** Only inputs used by the selected route; metadata and unused drafts are excluded. */
function routeSignature(config: ConfigState): string {
  const endpoint = (id: string | undefined) => {
    const value = config.endpoints.find(row => row.id === id);
    return value ? [value.scheme, value.host, value.port, value.credentialRef ?? null] : null;
  };
  const target = (value: RuleTarget) => value.action === 'direct' ? ['direct'] : ['endpoint', endpoint(value.endpointId)];
  const mode = config.selection.mode;
  if (mode === 'profile') {
    const profile = config.profiles.find(row => row.id === config.selection.profileId);
    return JSON.stringify([mode, profile?.kind,
      profile?.kind === 'endpoint' ? endpoint(profile.endpointId) : profile?.pacText]);
  }
  if (mode === 'rules') {
    const rules = config.rules.filter(rule => rule.enabled)
      .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
      .map(rule => [rule.domain, rule.includeSubdomains, target(rule)]);
    return JSON.stringify([mode, rules, target(config.defaultTarget)]);
  }
  return JSON.stringify([mode]);
}

export function createProxyService({ load, save, status, validateApply, apply, switchRoute, stop, checkSite, loadFavorites, saveFavorites, currentTarget, preview = false }: ProxyServiceOptions) {
  let config: ConfigState;
  let etag: string;
  let active: ConfigState | null = null;
  let actual: ManagedStatus = { state: 'unavailable', canStop: false, control: 'unknown', reason: 'Status not connected' };
  let unknown = false;
  // A confirmed release may still need storage-only finalization in this session.
  let stopFinalizationPending = false;
  let latestError: string | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let revision = 0;
  let generation = 0;
  let cancellationEpoch = 0;
  let lastNotification = '';
  let disposed = false;
  const listeners = new Set<Function>();
  let diagnostics: DiagnosticsSnapshot = {
    configRevision: preview?'preview:0':'http:0', favorites: migrateFavorites(defaultFavorites(), false), observations: [], statistics: {}, activeRun: null
  };
  let favoritesEtag: string | null = null;
  async function readFavorites() {
    if (!loadFavorites) return;
    const loaded = await loadFavorites();
    assertLive();
    if (!loaded || typeof loaded.etag !== 'string' || !loaded.etag)
      fail('E_OUTCOME_UNKNOWN', 'Diagnostic favorites read not confirmed');
    const next = migrateFavorites(loaded.favorites, false);
    if (JSON.stringify(next) !== JSON.stringify(diagnostics.favorites)) invalidate();
    diagnostics.favorites = next; favoritesEtag = loaded.etag;
  }
  async function persistFavorites(next: DiagnosticSite[]) {
    if (saveFavorites) {
      if (!favoritesEtag) fail('E_CONFLICT', 'Read diagnostic favorites before saving');
      const previous = favoritesEtag; favoritesEtag = null;
      await saveFavorites(clone(next), previous);
      assertLive();
      await readFavorites();
    } else diagnostics.favorites = next;
    invalidate();
  }
  let usage: UsageSnapshot = {
    settings: { enabled: false, enabledAt: null, topLimit: 5, sort: 'smart', ignored: [] },
    permissionGranted: false, sites: [], retentionDays: 30, maxSites: 200
  };
  function assertLive() { if (disposed) fail('E_TOOL_CHANGED', 'AI Proxy session closed; do not replay'); }
  function serial<T>(task: () => Promise<T>): Promise<T> {
    const run = () => { assertLive(); return task(); };
    const next = queue.then(run, run);
    queue = next.then(() => undefined, () => undefined);
    return next;
  }
  function invalidate() {
    generation++;
    diagnostics.activeRun = null;
    diagnostics.configRevision = `${preview?'preview':'http'}:${++revision}`;
    diagnostics.observations = [];
    diagnostics.statistics = {};
  }
  function cancelDiagnostics() {
    cancellationEpoch++; generation++;
    diagnostics.activeRun = null;
    notify();
  }
  function assertDiagnosticRequest(epoch: number) {
    assertLive();
    if (epoch !== cancellationEpoch) fail('E_CANCELLED', 'Diagnostic request cancelled');
  }
  async function read() {
    assertLive();
    const loaded = await load();
    assertLive();
    const next = validateConfig(loaded.config);
    if (typeof loaded.etag !== 'string' || !loaded.etag) fail('E_OUTCOME_UNKNOWN', 'Storage read was not confirmed');
    if (config && JSON.stringify(config) !== JSON.stringify(next)) invalidate();
    config = clone(next); etag = loaded.etag;
  }
  async function persist(next: ConfigState, ifProxyReleased?: boolean) {
    assertLive();
    const checked = validateConfig(next);
    // Drop the old ETag before awaiting a write; an unknown write is never replayed.
    const prior = etag; etag = '';
    const receipt = await save(clone(checked), prior, ifProxyReleased);
    assertLive();
    const nextEtag = typeof receipt === 'string' ? receipt : receipt && typeof receipt === 'object' && 'etag' in receipt ? receipt.etag : undefined;
    if (typeof nextEtag === 'string' && nextEtag) { config = clone(checked); etag = nextEtag; }
    else await read();
    assertLive();
    invalidate();
  }
  async function editConfig(change: (state: ConfigState) => ConfigState, ifMatch?: string): Promise<void> {
    await read();
    if (ifMatch !== undefined && ifMatch !== etag) fail('E_CONFLICT', 'Draft configuration changed; reopen the editor');
    await persist(change(clone(config)));
  }
  function confirmedDisabled(value: ManagedStatus) {
    return value.state === 'disabled' && value.canStop === false &&
      value.control === 'controllable_by_this_extension' && !value.statusErrorCode && value.permission !== false;
  }
  function observe(value: ManagedStatus) {
    assertLive();
    const previous=JSON.stringify([actual.control,actual.state,actual.browserMode,actual.permission,actual.statusErrorCode,active]);
    if (!value || !['enabled', 'disabled', 'unavailable', 'conflict'].includes(value.state) ||
        typeof value.canStop !== 'boolean' || !['unknown', 'not_controllable', 'controlled_by_other_extensions',
          'controllable_by_this_extension', 'controlled_by_this_extension'].includes(value.control) ||
        (value.permission !== undefined && value.permission !== null && typeof value.permission !== 'boolean') ||
        (value.statusErrorCode !== undefined && !isStatusCode(value.statusErrorCode))) {
      unknown = true;
      fail('E_OUTCOME_UNKNOWN', 'Managed status was not confirmed');
    }
    const nativeModes = ['system','direct','auto_detect','fixed_servers','pac_script'];
    if (value.browserMode != null && !nativeModes.includes(value.browserMode)) {
      unknown = true; fail('E_OUTCOME_UNKNOWN', 'Native proxy mode was not confirmed');
    }
    if (Object.hasOwn(value, 'activeConfig')) {
      active = value.state === 'enabled' && value.control === 'controlled_by_this_extension' &&
        !value.statusErrorCode && value.permission !== false && value.activeConfig
        ? clone(validateConfig(value.activeConfig)) : null;
    }
    // Copy only public observation fields; never expose adapter configuration extras.
    actual = { state: value.state, canStop: value.canStop && !['not_controllable', 'controlled_by_other_extensions'].includes(value.control), control: value.control,
      reason: typeof value.reason === 'string' ? value.reason : null,
      ...(value.browserMode !== undefined ? { browserMode: value.browserMode } : {}),
      ...(value.permission !== undefined ? { permission: value.permission } : {}),
      ...(value.routeVersion !== undefined ? { routeVersion: value.routeVersion } : {}),
      ...(value.statusErrorCode !== undefined ? { statusErrorCode: value.statusErrorCode } : {}) };
    if(previous!==JSON.stringify([actual.control,actual.state,actual.browserMode,actual.permission,actual.statusErrorCode,active]))invalidate();
    // A newly observed own route supersedes the historical release receipt.
    if (actual.control === 'controlled_by_this_extension' && (actual.state === 'enabled' || actual.canStop))
      stopFinalizationPending = false;
    if (confirmedDisabled(value)) { unknown = false; active = null; latestError = null; }
    else if (value.statusErrorCode || value.permission === false || value.control === 'unknown' || (value.state === 'unavailable' && value.canStop)) unknown = true;
  }
  async function refresh() {
    assertLive();
    try { observe(await status()); }
    catch (error) {
      assertLive();
      unknown = true;
      const code = safeStatusCode(error && typeof error === 'object' && 'code' in error ? error.code : undefined);
      // A subscriber refreshes on changes. Repeating the same failed read must
      // not create another revision, but pending or completed evidence expires.
      if (actual.state !== 'unavailable' || actual.control !== 'unknown' ||
          actual.statusErrorCode !== code || diagnostics.activeRun || diagnostics.observations.length)
        invalidate();
      actual = { state: 'unavailable', canStop: actual.canStop, control: 'unknown',
        reason: 'Status unavailable; do not replay Apply', statusErrorCode: code,
        ...(actual.permission !== undefined ? { permission: actual.permission } : {}) };
      fail(code, 'Managed status unavailable; do not replay Apply');
    }
  }
  function view(): ServiceState {
    const applied = actual.state === 'enabled' && actual.control === 'controlled_by_this_extension' && !!active && !unknown && !actual.statusErrorCode && actual.permission !== false;
    const followingSystem = config.selection.mode === 'system' && !config.managed &&
      confirmedDisabled(actual) && actual.browserMode === 'system' && !unknown;
    return clone({ config, configEtag: etag, runtime: {
      desired: config.selection, ...(active ? { activeSelection: active.selection } : {}),
      ...actual,
      managedIntent: config.managed,
      browserMode: active && actual.state === 'enabled' ? active.selection.mode : actual.browserMode ?? null,
      applied,
      pendingChanges: !followingSystem && (!applied || !active || routeSignature(active) !== routeSignature(config)),
      proxyError: latestError ?? actual.reason, probe: null, credentialRequired: false,
      outcomeUnknown: unknown, stopFinalizationPending, preview
    } });
  }
  function notify() {
    if (disposed || !config) return;
    const signature = JSON.stringify({ state: view(), diagnostics, usage });
    if (signature === lastNotification) return;
    lastNotification = signature;
    for (const listener of listeners) { try { listener(view()); } catch { /* A UI listener cannot fail a committed operation. */ } }
  }
  function previewOnly() { if (!preview) fail('E_NOT_CONNECTED', 'E_NOT_CONNECTED: this capability has no connected runtime'); }

  async function releaseCurrent(ifCurrentEtag?: string) {
    assertLive();
    if (stopFinalizationPending) {
      // Refresh observation only: a config retry must never replay Disable.
      // Status failure remains unknown but does not prevent storage cleanup.
      try { await refresh(); } catch { assertLive(); }
      if (!stopFinalizationPending)
        fail('E_CONTROL_HELD', 'Own proxy control changed; confirm a new STOP before release');
    } else {
      // Only a previously observed own capability permits release, even offline.
      if (!actual.canStop) fail('E_CONTROL_HELD', 'No confirmed own proxy control to stop');
      invalidate();
      try { observe(await stop(ifCurrentEtag)); }
      catch (error) {
        assertLive();
        if (!(ifCurrentEtag && error && typeof error === 'object' && 'code' in error && error.code === 'E_CONFLICT'))
          unknown = true;
        throw error;
      }
      const refusal = statusRefusal(actual);
      if (refusal) { unknown = true; fail(refusal, 'Managed proxy stop refused'); }
      if (!confirmedDisabled(actual)) { unknown = true; fail('E_OUTCOME_UNKNOWN', 'STOP did not confirm disabled status'); }
      stopFinalizationPending = true;
    }
    // A guarded switch must commit against the same revision that authorized
    // the release. Only explicit STOP may reload and finalize a newer record.
    if (ifCurrentEtag !== undefined) {
      stopFinalizationPending = false;
      return;
    }
    await read();
    if (config.managed) await persist({ ...config, managed: false });
    if (config.managed) fail('E_OUTCOME_UNKNOWN', 'STOP configuration finalization was not confirmed');
    stopFinalizationPending = false;
    latestError = null;
  }
  async function dispatch(message: Request, requestEpoch: number): Promise<ServiceResponse> {
    if (message.type === 'STOP') {
      await releaseCurrent();
      return { ok: true, state: view(), preview };
    }
    await read();
    assertLive();
    const routeVersion = message.type === 'SWITCH_ROUTE' && message.ifRoute !== undefined
      ? message.ifRoute : actual.routeVersion;
    if (message.ifMatch !== undefined && message.ifMatch !== etag)
      fail('E_CONFLICT', 'Draft configuration changed; reopen the editor');
    const edit = (change: (state: ConfigState) => ConfigState) => editConfig(change, message.ifMatch);
    if (message.type === 'GET_STATE' || message.type === 'APPLY' || message.type === 'SWITCH_ROUTE' ||
        message.type === 'IMPORT' || message.type === 'DELETE_ENDPOINT' || message.type === 'DELETE_PROFILE') {
      try { await refresh(); }
      catch (error) { assertLive(); if (message.type !== 'GET_STATE') throw error; }
      assertLive();
    }
    if (['DELETE_ENDPOINT', 'DELETE_PROFILE', 'IMPORT'].includes(message.type) &&
        (unknown || actual.canStop || actual.state === 'enabled'))
      fail('E_CONTROL_HELD', '请先停止管理，再删除或导入代理配置');
    switch (message.type) {
      case 'GET_STATE': break;
      case 'SAVE_LOCAL_CLIENT': {
        await edit(c => {
          const client = localClientFrom(message.client);
          const sourceId = 'local-' + client.id;
          const oldEndpoint = c.endpoints.find(e => e.id === client.id);
          const oldSource = c.sources.find(s => s.id === sourceId);
          if ((oldEndpoint && oldEndpoint.sourceId !== sourceId) ||
            (oldSource && oldSource.kind !== 'local-client'))
            throw new Error('本地入口 ID 与已有配置冲突');
          const profileId = 'profile-' + client.id;
          const oldProfile = c.profiles.find(p => p.id === profileId);
          if (oldProfile && (oldProfile.kind !== 'endpoint' || oldProfile.endpointId !== client.id))
            throw new Error('本地入口配置 ID 与已有配置冲突');
          const source = sourceFrom({ id:sourceId, kind:'local-client',
            displayName:client.name, trustedByUser:true });
          const endpoint = endpointFrom({ id:client.id, name:client.name,
            scheme:client.scheme, host:'127.0.0.1', port:client.port, sourceId });
          c.sources = upsert(c.sources, source);
          c.endpoints = upsert(c.endpoints, endpoint);
          c.profiles = upsert(c.profiles, { id:profileId, name:client.name,
            kind:'endpoint', endpointId:client.id, sourceId });
          return c;
        });
        break;
      }
      case 'SAVE_SUBSCRIPTION': {
        await edit(c => {
          const source = sourceFrom(message.source);
          if (source.kind !== 'subscription') throw new Error('需要第三方订阅来源');
          const old = c.sources.find(s => s.id === source.id);
          if (old && old.kind !== 'subscription') throw new Error('来源 ID 与现有配置冲突');
          if (!old && c.sources.filter(s => s.kind === 'subscription').length >= 40)
            throw new Error('最多保存 40 个未同步订阅来源');
          c.sources = upsert(c.sources, source);
          return c;
        });
        break;
      }
      case 'DELETE_SUBSCRIPTION':
        await edit(c => {
          const source = c.sources.find(s => s.id === message.id);
          if (!source || source.kind !== 'subscription') throw new Error('订阅来源不存在');
          if (c.endpoints.some(e => e.sourceId === source.id) ||
              c.profiles.some(p => p.sourceId === source.id))
            throw new Error('请先解除订阅来源的所有配置引用');
          c.sources = c.sources.filter(s => s.id !== source.id);
          return c;
        });
        break;
      case 'SAVE_ENDPOINT': {
        await edit(c => {
          const e = endpointFrom(message.endpoint);
          const old = c.endpoints.find(row => row.id === e.id);
          if (c.sources.some(source => (source.id === e.sourceId || source.id === old?.sourceId) && source.kind === 'local-client'))
            throw new Error('本地客户端入口请在第三方订阅页面编辑');
          // Authentication is not connected: preserve existing exact-authority
          // bindings, but never mint, replace or silently discard a session ref.
          if (e.credentialRef !== old?.credentialRef ||
              (old?.credentialRef && (old.host !== e.host || old.port !== e.port || old.scheme !== e.scheme)))
            fail('E_NOT_CONNECTED', 'E_NOT_CONNECTED: authentication and network probes are not connected');
          c.endpoints = upsert(c.endpoints, e);
          c.profiles = c.profiles.map(p => p.kind === 'endpoint' && p.id === 'profile-' + e.id && p.endpointId === e.id ? { ...p, name: e.name } : p);
          if (message.createProfile && !old) {
            const id = 'profile-' + e.id;
            if (c.profiles.some(p => p.id === id)) fail('E_CONFLICT', 'Generated profile already exists');
            c.profiles.push({id,name:e.name,kind:'endpoint',endpointId:e.id,sourceId:e.sourceId});
          }
          return c;
        });
        break;
      }
      case 'DELETE_ENDPOINT':
        await edit(c => {
          if (c.managed) throw new Error('请先停止管理，再删除代理配置');
          if (c.profiles.some(p => p.kind === 'endpoint' && p.endpointId === message.id &&
              p.id !== 'profile-' + message.id) ||
            c.rules.some(r => r.action === 'endpoint' && r.endpointId === message.id) ||
            (c.defaultTarget.action === 'endpoint' && c.defaultTarget.endpointId === message.id))
            throw new Error('该代理仍被规则、默认路由或自定义配置引用，请先解除引用');
          c.profiles = c.profiles.filter(p => !(p.kind === 'endpoint' &&
            p.endpointId === message.id && p.id === 'profile-' + message.id));
          if (c.selection.profileId === 'profile-' + message.id)
            c.selection = { mode: 'system' };
          const removed = c.endpoints.find(e => e.id === message.id);
          c.endpoints = c.endpoints.filter(e => e.id !== message.id);
          if (removed && c.sources.some(s => s.id === removed.sourceId && s.kind === 'local-client') &&
            !c.endpoints.some(e => e.sourceId === removed.sourceId))
            c.sources = c.sources.filter(s => s.id !== removed.sourceId);
          return c;
        });
        break;
      case 'SAVE_PROFILE':
        await edit(c => {
          const p = profileFrom(message.profile);
          const old = c.profiles.find(v => v.id === p.id);
          if (c.managed && c.selection.mode === 'profile' && c.selection.profileId === p.id &&
            (p.kind === 'pac-inline' || old?.kind === 'pac-inline'))
            throw new Error('编辑正在使用的 PAC 前请先停止管理');
          c.profiles = upsert(c.profiles, p); return c;
        }); break;
      case 'DELETE_PROFILE':
        await edit(c => {
          if (c.managed) throw new Error('请先停止管理，再删除代理配置');
          if (c.selection.mode === 'profile' && c.selection.profileId === message.id)
            throw new Error('请先切换运行模式，再删除已选配置');
          c.profiles = c.profiles.filter(p => p.id !== message.id); return c;
        }); break;
      case 'SAVE_RULE':
        await edit(c => { c.rules = upsert(c.rules, ruleFrom(message.rule)); return c; }); break;
      case 'DELETE_RULE':
        await edit(c => { c.rules = c.rules.filter(r => r.id !== message.id); return c; }); break;
      case 'SET_DEFAULT':
        await edit(c => { c.defaultTarget = message.target; return c; }); break;
      case 'SET_HEADER_ACTIONS':
        // A CAS-protected display preference. Never applies or stops a native route.
        await edit(c => { c.headerActions = validateHeaderActions(message.actions); return c; }); break;
      case 'SELECT':
        await edit(c => { c.selection = message.selection; return c; }); break;
      case 'SELECT_AND_APPLY':
        // Compatibility command: selection is a draft; only APPLY enables proxy.
        await edit(c => { c.selection = message.selection; return c; });
        break;
      case 'SET_CREDENTIAL':
      case 'PROBE': fail('E_NOT_CONNECTED', 'E_NOT_CONNECTED: authentication and network probes are not connected');
      case 'SWITCH_ROUTE':
      case 'APPLY': {
        if (message.type === 'SWITCH_ROUTE' && typeof message.ifMatch !== 'string')
          fail('E_CONFLICT', 'Read the saved route before switching');
        if (message.type === 'SWITCH_ROUTE' && message.selection == null)
          fail('E_INVALID_ARGUMENT', 'A route selection is required');
        if (actual.statusErrorCode) fail(actual.statusErrorCode, 'Managed status unavailable; Apply refused');
        if (actual.permission === false) fail('E_PERMISSION_DENIED', 'Managed proxy permission denied');
        if (unknown) fail('E_OUTCOME_UNKNOWN', 'Confirm STOP or disabled status before applying again');
        if (actual.state === 'conflict') throw new Error('代理控制权冲突，未自动夺权');
        if (actual.state === 'unavailable') fail('E_NOT_CONNECTED', actual.reason ?? 'Managed proxy unavailable');
        const previous = clone(config);
        const submitted = message.type === 'SWITCH_ROUTE'
          ? validateConfig({ ...previous, selection: message.selection }) : previous;
        const checkSavedRoute = () => {
          const withoutIntent = (value: ConfigState) => JSON.stringify({ ...value, managed: false });
          if (withoutIntent(config) !== withoutIntent(previous))
            fail('E_CONFLICT', 'Configuration changed while releasing the previous route');
        };
        if (submitted.selection.mode === 'system') {
          if (routeVersion !== undefined && routeVersion !== actual.routeVersion)
            fail('E_CONFLICT', 'Chrome route changed; choose Follow system again after checking it');
          // Following the system releases only our exact owned preference. It is
          // not an unmarked native system override, and never implies ownership.
          const released = actual.canStop || stopFinalizationPending;
          if (released) await releaseCurrent(switchRoute ? etag : undefined);
          if (!switchRoute) checkSavedRoute();
          if (!confirmedDisabled(actual)) fail('E_CONTROL_HELD', 'System fallback is not confirmed');
          const followsSystem = actual.browserMode === 'system';
          if (config.managed || (followsSystem && config.selection.mode !== 'system')) {
            try { await persist({ ...(followsSystem ? submitted : config), managed: false }, Boolean(switchRoute)); }
            catch (error) {
              if (!switchRoute || !released) throw error;
              assertLive();
              fail('E_PROXY_ROUTE_NOT_SAVED', 'Chrome released the route; configuration was not confirmed saved');
            }
          }
          if (!followsSystem)
            fail('E_SYSTEM_NOT_CONFIRMED', 'Released proxy does not report system mode');
          latestError = null;
          break;
        }
        if (submitted.selection.mode === 'profile') {
          const selected = submitted.profiles.find(profile => profile.id === submitted.selection.profileId);
          if (!selected) throw new Error('请先选择要使用的配置');
          if (selected.kind === 'pac-inline' && message.approvedPac !== true) throw new Error('启用用户 PAC 必须明确确认');
        }
        validateApply?.(clone(submitted));
        if (!switchRoute && (actual.canStop || stopFinalizationPending)) {
          // Legacy in-memory service adapters only support separate STOP and Enable.
          await releaseCurrent();
          if (unknown || !confirmedDisabled(actual))
            fail('E_OUTCOME_UNKNOWN', 'Confirm native release before enabling the replacement route');
          checkSavedRoute();
        }
        invalidate();
        // A new Enable attempt invalidates any previous release confirmation.
        stopFinalizationPending = false;
        try {
          observe(await (switchRoute ? switchRoute(clone(submitted), etag) : apply(clone(submitted))));
        } catch (error) {
          assertLive();
          const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
          // Only explicit preflight/authorization refusals prove no Enable effect.
          if (!['E_NOT_CONNECTED', 'E_UNSUPPORTED', 'E_PERMISSION_DENIED', 'E_REVOKED',
            'E_TOOL_CHANGED', 'E_CONFLICT', 'E_CANCELLED', 'E_USER_GESTURE_REQUIRED', 'E_PROXY_PROFILE_NOT_APPROVED'].includes(String(code))) unknown = true;
          throw error;
        }
        const refusal = statusRefusal(actual);
        if (refusal) { unknown = true; fail(refusal, 'Managed proxy apply refused'); }
        if (actual.state !== 'enabled' || actual.control !== 'controlled_by_this_extension' || !actual.canStop) {
          unknown = true;
          fail('E_OUTCOME_UNKNOWN', 'Apply did not confirm an enabled managed proxy');
        }
        active = submitted;
        latestError = null;
        try { await persist({ ...submitted, managed: true }); }
        catch (error) {
          if (!switchRoute) throw error;
          assertLive();
          fail('E_PROXY_ROUTE_NOT_SAVED', 'Chrome confirmed the route but the saved configuration could not be confirmed');
        }
        break;
      }
      case 'CLEAR_PROXY_CONFIG': {
        // Deletion never issues STOP. Verify release again under the Host's
        // tool lock when writing, even if a second window reused this ETag.
        if (!message.ifMatch) fail('E_CONFLICT', 'Review the saved configuration before clearing');
        await refresh();
        if (config.managed || unknown || stopFinalizationPending || !confirmedDisabled(actual) ||
            actual.permission !== true || actual.browserMode !== 'system')
          fail('E_CONTROL_HELD', 'Restore the system route before clearing saved proxies');
        const reset = freshConfig();
        reset.selection = { mode: 'system' };
        if (config.headerActions) reset.headerActions = config.headerActions;
        await persist(reset, true);
        break;
      }
      case 'IMPORT': {
        if (config.managed) throw new Error('请先停止管理，再导入配置');
        const incoming = message.config && typeof message.config === 'object' &&
          'schemaVersion' in message.config && message.config.schemaVersion === 1
          ? migrateV1(message.config) : validateConfig(message.config);
        await persist({ ...incoming, managed: false, selection: { mode: 'system' } });
        break;
      }
      case 'EXPORT': return { ok: true, state: view(), share: exportShare(config), preview };
      case 'GET_USAGE': case 'SET_USAGE_SETTINGS': case 'CLEAR_USAGE': case 'IGNORE_USAGE_SITE': {
        previewOnly();
        const next = clone(usage);
        if (message.type === 'SET_USAGE_SETTINGS') {
          const settings = message.settings;
          if (!settings || typeof settings !== 'object' || Array.isArray(settings) ||
              Object.keys(settings).some(key => !['enabled', 'topLimit', 'sort'].includes(key)) ||
              (settings.enabled !== undefined && typeof settings.enabled !== 'boolean') ||
              (settings.topLimit !== undefined && ![5, 10].includes(settings.topLimit)) ||
              (settings.sort !== undefined && !['smart', 'visits', 'recent'].includes(settings.sort)))
            throw new Error('Invalid usage settings');
          Object.assign(next.settings, settings);
          next.settings.enabledAt = next.settings.enabled ? usage.settings.enabledAt ?? Date.now() : null;
        }
        if (message.type === 'IGNORE_USAGE_SITE') {
          const domain = safePublicDomain(message.domain);
          if (!domain || typeof message.ignored !== 'boolean') throw new Error('Invalid usage domain');
          const ignored = new Set(next.settings.ignored);
          if (message.ignored) ignored.add(domain); else ignored.delete(domain);
          if (ignored.size > 200) throw new Error('Too many ignored sites');
          next.settings.ignored = [...ignored];
        }
        // Preview never collects visits, even after opt-in. Clear retains privacy settings.
        next.sites = []; usage = next;
        return { ok: true, state: view(), usage: clone(usage), preview };
      }
      case 'GET_DIAGNOSTICS': case 'RUN_DIAGNOSTICS': case 'RUN_CURRENT_DIAGNOSTIC': case 'CANCEL_DIAGNOSTICS':
      case 'SAVE_DIAGNOSTIC_SITE': case 'REMOVE_DIAGNOSTIC_SITE': case 'MOVE_DIAGNOSTIC_SITE': {
        if (!preview && !checkSite) previewOnly();
        const favoriteWrite = ['SAVE_DIAGNOSTIC_SITE','REMOVE_DIAGNOSTIC_SITE','MOVE_DIAGNOSTIC_SITE'].includes(message.type);
        if (!preview && favoriteWrite && !saveFavorites) previewOnly();
        // Refresh cross-view edits before starting a current-page check. The
        // first status poll would otherwise invalidate its still-current result.
        const refreshFavorites = message.type === 'GET_DIAGNOSTICS' || message.type === 'RUN_CURRENT_DIAGNOSTIC';
        if (refreshFavorites || (loadFavorites && favoritesEtag === null && message.type !== 'CANCEL_DIAGNOSTICS'))
          await readFavorites();
        if (message.type === 'SAVE_DIAGNOSTIC_SITE') {
          if (!['P0', 'P1'].includes(message.priority) || (message.name !== undefined && typeof message.name !== 'string')) throw new Error('Invalid diagnostic site');
          const site = siteForDomain(message.domain, message.priority, message.name);
          if (!site) throw new Error('Invalid diagnostic domain');
          if (!diagnostics.favorites.some(row => row.id === site.id) && diagnostics.favorites.length >= MAX_FAVORITES) throw new Error('Too many diagnostic favorites');
          await persistFavorites(upsert(diagnostics.favorites, { ...site, provenance: 'user', pinnedByUser: message.priority === 'P0' }));
        } else if (message.type === 'REMOVE_DIAGNOSTIC_SITE') {
          await persistFavorites(diagnostics.favorites.filter(row => row.id !== message.id));
        } else if (message.type === 'MOVE_DIAGNOSTIC_SITE') {
          if (!['up', 'down'].includes(message.direction)) throw new Error('Invalid diagnostic direction');
          const next = prioritizeFavorites(clone(diagnostics.favorites));
          const from = next.findIndex(row => row.id === message.id);
          const to = from + (message.direction === 'up' ? -1 : 1);
          if (from >= 0 && to >= 0 && to < next.length && favoriteGroup(next[from]!) === favoriteGroup(next[to]!))
            [next[from], next[to]] = [next[to]!, next[from]!];
          await persistFavorites(next);
        } else if (message.type === 'CANCEL_DIAGNOSTICS') {
          // The SDK has no AbortSignal contract. Invalidate this run and stop
          // subsequent requests; do not claim to retract the in-flight GET.
          // Already invalidated synchronously when request() received cancel.
        } else if (message.type === 'RUN_DIAGNOSTICS' || message.type === 'RUN_CURRENT_DIAGNOSTIC') {
          assertDiagnosticRequest(requestEpoch);
          if (diagnostics.activeRun)fail('E_BUSY','A diagnostic run is already active');
          let ids: string[];
          if (message.type === 'RUN_CURRENT_DIAGNOSTIC') {
            const expected = safePublicDomain(message.expectedDomain);
            if (!expected || expected !== message.expectedDomain || !currentTarget)
              fail('E_INVALID_ARGUMENT', 'Invalid current diagnostic target');
            const current = await currentTarget(); assertDiagnosticRequest(requestEpoch);
            if (current !== expected) fail('E_CONFLICT', 'Current website changed; refresh target before retrying');
            ids = ['current:' + expected];
          } else {
            if (!Array.isArray(message.siteIds) || !message.siteIds.length || message.siteIds.length > MAX_FAVORITES ||
                message.siteIds.some(id => !diagnosticUrl(id) || (!aiSite(id) && id !== PUBLIC_HTTPS_CHECK.id &&
                  !diagnostics.favorites.some(site => site.id === id)))) throw new Error('Invalid diagnostic selection');
            ids = [...new Set(message.siteIds)];
          }
          const runGeneration = ++generation;
          const runRevision = diagnostics.configRevision;
          const live=()=>!disposed && generation===runGeneration && diagnostics.configRevision===runRevision;
          diagnostics.activeRun = { startedAt: Date.now(), total: ids.length, completed: 0 };
          // Never hold the mutation queue during a network wait: STOP, cancel,
          // configuration edits and revocation observations must remain usable.
          const run=async()=>{
            for(const id of ids){
              if(!live())return;
              const result:HttpCheck=checkSite?await checkSite(id).catch(()=>({kind:'network_error' as const,httpStatus:null,elapsedMs:null})):{kind:'network_error',httpStatus:null,elapsedMs:null};
              if(!live())return;
              const domain = aiSite(id)?.domain ?? (id === PUBLIC_HTTPS_CHECK.id ? PUBLIC_HTTPS_CHECK.domain : id.slice(id.indexOf(':') + 1));
              const observation={...result,siteId:id,domain,checkedAt:Date.now(),
                configRevision:runRevision,scope:'extension-http-only' as const};
              diagnostics.observations=[observation,...diagnostics.observations].slice(0,100);
              diagnostics.statistics[id]=statistics(diagnostics.observations.filter(item=>item.siteId===id));
              diagnostics.activeRun!.completed++;
              notify();
              // Refused/unknown permission must not launch the remaining batch.
              if(result.kind==='permission')break;
            }
          };
          setTimeout(()=>{void run().catch(()=>{}).finally(()=>{
            if(live()){diagnostics.activeRun=null;notify();}
          });},0);
        }
        return { ok: true, state: view(), diagnostics: { ...clone(diagnostics), preview, generation }, preview };
      }
      default: throw new Error('未知消息类型');
    }
    return { ok: true, state: view(), preview };
  }
  return {
    async request(input: unknown): Promise<ServiceResponse> {
      // Capture before queueing; callers cannot mutate an enqueued configuration.
      let message: Request;
      try {
        if (!input || typeof input !== 'object' || Array.isArray(input) || !('type' in input) || typeof input.type !== 'string') throw new Error('消息格式不正确');
        message = clone(input) as Request;
      } catch (error) { return { ok: false, error: error instanceof Error ? error.message : '消息格式不正确', errorCode: 'errBadMessage' }; }
      if (message.type === 'CANCEL_DIAGNOSTICS') cancelDiagnostics();
      const requestEpoch = cancellationEpoch;
      return serial(async () => {
        try { const response = await dispatch(message, requestEpoch); assertLive(); notify(); return response; }
        catch (error) {
          assertLive();
          const detail = error instanceof Error ? error.message : '发生未知错误';
          const code = error && typeof error === 'object' && 'code' in error && typeof error.code === 'string' ? error.code : undefined;
          const errorCode = code ? safeStatusCode(code) : errorCodeOf(detail);
          // Retain known business validation text, never arbitrary adapter error details.
          const requestError = errorCodeOf(detail) !== 'errGeneric' ? detail : 'Operation failed; check status before retrying';
          // Failed reads belong to their requester, not the shared operation state.
          // Otherwise subscriber GET_STATE refreshes can clear the error and loop.
          if (code !== 'E_CANCELLED' && !['GET_STATE', 'GET_DIAGNOSTICS', 'GET_USAGE', 'EXPORT'].includes(message.type)) latestError = requestError;
          notify();
          return { ok: false, error: requestError, errorCode, ...(code ? { code: errorCode } : {}),
            ...(config ? { runtime: view().runtime } : {}) };
        }
      });
    },
    subscribe(listener: Function) {
      if (disposed) return () => {};
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose() { disposed = true; generation++; listeners.clear(); }
  };
}
