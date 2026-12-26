import * as React from 'react';
import {getEnvironment} from './environment';
import {Button} from '@opendesk/ui';
import { useI18n } from './i18n/LocaleProvider';
import type { UiLocalePreference } from './i18n/locale';
import { useEffect, useRef, useState } from 'react';
import { copyableOptionsHash, diagnosticHash, optionsHash, parseOptionsHash, parseSubscriptionRoute, subscriptionRouteHash,
  type OptionsSection, type SubscriptionRoute } from './ui/optionsRoute';
import { OptionsPageHeader, OptionsNavIcon } from './ui/OptionsShell';
import { ProxyIcon } from './ui/ProxyIcon';
import { BACKUP_MAX_BYTES, BackupImportValidationError, parseBackupForImport } from './ui/backupImport';
import { activeStopLabel, confirmedRouteMode, connectionAction, connectionActionLabel, routeSwitchBlocked, Status, statusLabelKey, statusTone } from './ui/Status';
import { ProxyEditor } from './ui/ProxyEditor';
import { FormField } from './ui/FormField';
import { ClearableInput } from './ui/ProxyEntry';
import { SourcesPage } from './ui/SourcesPage';
import { RotationSettings } from './ui/RotationPlan';
import { DiagnosticsPage } from './ui/DiagnosticsPage';
import { OfficialServicePage } from './ui/OfficialServicePage';
import {useProfileFavorites} from './ui/ProfileFavorites';
import {PcPreferences} from './ui/PcPreferences';
import { HeaderActionsEditor } from './ui/HeaderActionsEditor';
import { useProxy } from './ui/useProxy';
import { ConnectionButton, ConnectionSyncStatus } from './ui/ConnectionSync';
import type { Profile, ProxyEndpoint, RouteMode, RouteSelection, SiteRule } from './domain/types';
import { createPacStarter, type PacStarterMode } from './domain/pac-starters';
import { normalizeRuleSiteInput, priorityForSiteQuickRule } from './domain/config';
import { explainRulesRoute } from './domain/pac';

type Page = OptionsSection;

export default function App({onClose,onProxySaved,navigationBusy=false,presentation='sidebar',headerNavigation=false,headerActionsStore,addReturnRoute='#/profiles'}:{headerActionsStore?:any;onClose?:()=>void;onProxySaved?:()=>void;navigationBusy?:boolean;presentation?:'sidebar'|'management';headerNavigation?:boolean;addReturnRoute?:string}={}) {
  const { t, preference, setPreference } = useI18n();
  const profileFavorites=useProfileFavorites();
  const modes:{mode:RouteMode;name:string}[]=[
  // Keep the same primary action order as the persistent R8.3 Side Panel.
  {mode:'profile',name:t('popupModeProfile')},{mode:'rules',name:t('popupModeRules')},
  {mode:'direct',name:t('popupModeDirect')},{mode:'system',name:t('popupModeSystem')}
];
const tabs: {id:Page; name:string; caption:string}[] = [
  {id:'profiles',name:t('proxyProfiles'),caption:t('haveAnHttpHttpsSocksProxyOrLocalGateway')},
  {id:'rules',name:t('websiteRules2'),caption:t('routeByDomainThroughAProxyOrDirect')},
  {id:'subscriptions',name:t('apSubscriptionsNav'),caption:t('subscriptionManageDescription')},
  {id:'backup',name:t('importAndBackup'),caption:t('importAndExportNonSecretSettings')},
  {id:'diagnostic',name:t('networkDiagnostics2'),caption:t('statusExtensionProbesAndTroubleshooting')},
  {id:'general',name:t('generalSettings'),caption:t('privacyPermissionsAndLimitations')},
  {id:'official',name:t('officialNetwork'),caption:t('officialIntro')}
];

  const {state, busy, operationBusy, syncing, slowSync, error, routeFeedback, routeTarget, setError, setErrorKey, clearErrorKey, act, refresh} = useProxy();
  const navigation = getEnvironment().navigation;
  const confirmationRequest=useRef<AbortController|null>(null);
  const editorGeneration=useRef(0);
  const mounted=useRef(true),latestEtag=useRef(state?.configEtag);
  latestEtag.current=state?.configEtag;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;confirmationRequest.current?.abort();};},[]);
  async function confirmIntent(text:string) {
    if(confirmationRequest.current||!mounted.current)return false;
    const controller=new AbortController();confirmationRequest.current=controller;
    const environment=getEnvironment(),draftVersion=environment.getDraftVersion?.();
    const etag=latestEtag.current,generation=editorGeneration.current;
    const dialog=ruleDialog.current,focus=document.activeElement as HTMLElement|null;
    const suspended=Boolean(dialog?.open);
    if(suspended)dialog!.close();
    let approved=false;
    try {
      const accepted=await environment.confirm(text,{signal:controller.signal});
      approved=accepted===true&&mounted.current&&!controller.signal.aborted&&
        getEnvironment()===environment&&generation===editorGeneration.current&&
        etag===latestEtag.current&&draftVersion===environment.getDraftVersion?.();
      return approved;
    } catch { return false; }
    finally {
      if(confirmationRequest.current===controller)confirmationRequest.current=null;
      if(suspended&&mounted.current&&generation===editorGeneration.current&&dialog?.isConnected&&!dialog.open){
        try{dialog.showModal();if(focus?.isConnected)focus.focus();}catch{/* Detached editor cannot be restored. */}
      }
    }
  }
  const [locationHash,setLocationHash] = useState(() => navigation.getRoute());
  const tab: Page = parseOptionsHash(locationHash);
  const [pendingSection,setPendingSection]=useState<{section:Page;route:string;etag:string;revision:number}|null>(null);
  function chooseSection(section:Page) {
    if(!tabs.some(item=>item.id===section)||busy)return;
    const environment=getEnvironment();
    if(section===tab){setPendingSection(null);return;}
    if(!environment.hasDrafts()){setPendingSection(null);navigate(section);return;}
    // A native select change is not a click/key/cancel confirmation gesture.
    setPendingSection({section,route:navigation.getRoute(),etag:latestEtag.current,
      revision:environment.getDraftVersion()});
  }
  function activateSection() {
    const target=pendingSection,environment=getEnvironment();
    if(!target||busy)return;
    setPendingSection(null);
    if(target.route!==navigation.getRoute()||target.etag!==latestEtag.current||
      target.revision!==environment.getDraftVersion())return;
    // Invoke the existing guard synchronously in this explicit button click.
    navigate(target.section);
  }
  const [copiedPageLink,setCopiedPageLink] = useState(false);
  const [pageLinkCopyFailed,setPageLinkCopyFailed] = useState(false);
  const [proxyNotice,setProxyNotice] = useState<''|'apProxySavedNotice'|'apProxyDeletedNotice'|'apRoutesCleared'>('');
  const pageLinkCopyRequest = useRef(0);
  const sectionContent=useRef<HTMLElement>(null);
  const [restoreActionFocus,setRestoreActionFocus] = useState<HTMLButtonElement | null>(null);
  useEffect(() => {
    const button = restoreActionFocus;
    if (busy || !button) return;
    setRestoreActionFocus(null);
    if (document.activeElement !== document.body) return;
    (button.isConnected && !button.disabled ? button
      : sectionContent.current?.querySelector<HTMLButtonElement>('.optionsModeGrid [aria-pressed="true"]'))?.focus();
  },[busy,restoreActionFocus]);
  const lastSection=useRef(tab);
  const localEditOrigin=useRef<{top:number;focusId:string}|null>(null);
  const pacDetails=useRef<HTMLDetailsElement>(null);
  // The native selector keeps all seven sections discoverable without a
  // horizontally scrolling desktop navigation. Reset only on section changes.
  useEffect(() => {
    if(lastSection.current===tab)return;
    lastSection.current=tab;
    const scroller=sectionContent.current?.closest('.proxy-route');
    const origin=tab==='profiles'?localEditOrigin.current:null;
    scroller?.scrollTo({top:origin?.top??0});
    if(origin){
      localEditOrigin.current=null;
      requestAnimationFrame(()=>document.getElementById(origin.focusId)?.focus({preventScroll:true}));
    }
  },[tab]);
  useEffect(() => {
    const syncLocation = () => {
      setLocationHash(navigation.getRoute());
      setPendingSection(null);
      setCopiedPageLink(false);
      setPageLinkCopyFailed(false);
      pageLinkCopyRequest.current += 1;
    };
    const unsubscribe = navigation.subscribe(syncLocation);
    syncLocation();
    return unsubscribe;
  }, [navigation]);
  function navigate(section: Page) { getEnvironment().navigate(optionsHash(section)); }
  function navigateSubscription(route: SubscriptionRoute) { getEnvironment().navigate(subscriptionRouteHash(route)); }
  function editLocal(endpoint: ProxyEndpoint) {
    localEditOrigin.current={top:sectionContent.current?.closest('.proxy-route')?.scrollTop??0,
      focusId:'settings-proxy-'+endpoint.id};
    navigateSubscription({kind:'local',id:endpoint.id});
  }
  function navigateAction(section: 'profiles' | 'subscriptions', action: 'add' | 'local' | 'new' | 'pac') { getEnvironment().navigate(optionsHash(section)+'/'+action); }
  async function copyCurrentPageLink() {
    const request = ++pageLinkCopyRequest.current;
    const hash = navigation.getRoute();
    const isCurrentRequest = () => request === pageLinkCopyRequest.current && hash === navigation.getRoute();
    setCopiedPageLink(false);
    setPageLinkCopyFailed(false);
    // Copy only the internal route, without the host URL, queries or form credentials.
    const route = copyableOptionsHash(navigation.getRoute());
    try {
      const href = route;
      try { await navigator.clipboard.writeText(href); }
      catch {
        if (!isCurrentRequest()) return;
        // Fallback for clipboard-permission-limited extension pages.
        const fallback = document.createElement('textarea');
        fallback.value = href;
        fallback.readOnly = true;
        fallback.style.position = 'fixed';
        fallback.style.left = '-9999px';
        document.body.appendChild(fallback);
        fallback.select();
        try { if (!document.execCommand('copy')) throw new Error('copy unavailable'); }
        finally { fallback.remove(); }
      }
      if (isCurrentRequest()) setCopiedPageLink(true);
    } catch { if (isCurrentRequest()) setPageLinkCopyFailed(true); }
  }
  const [pacName,setPacName] = useState('');
  const [pacText,setPacText] = useState('');
  const [pacStarterMode,setPacStarterMode] = useState<PacStarterMode>('site');
  const [pacStarterEndpoint,setPacStarterEndpoint] = useState('');
  const [pacStarterSite,setPacStarterSite] = useState('');
  const [pacStarterError,setPacStarterError] = useState<''|'pacStarterChooseEndpoint'|'pacStarterInvalidDomain'>('');
  const [editingPacId,setEditingPacId] = useState('');
  const [rule,setRule] = useState({domain:'', includeSubdomains:true, enabled:true, action:'endpoint' as 'direct'|'endpoint', endpointId:'', priority:'100'});
  const [ruleError,setRuleError] = useState(false);
  const [ruleSaved,setRuleSaved]=useState(false);
  const [editingRuleId,setEditingRuleId] = useState('');
  const [ruleEditorOpen,setRuleEditorOpen] = useState(false);
  const ruleDialog=useRef<HTMLDialogElement>(null),ruleMutation=useRef(false);
  const [ruleTestInput,setRuleTestInput]=useState('');
  const [ruleTestHost,setRuleTestHost]=useState<string|null>(null);
  const [ruleTestError,setRuleTestError]=useState(false);
  const [defaultSaved,setDefaultSaved]=useState(false);
  useEffect(()=>{
    const dialog=ruleDialog.current;
    if(ruleEditorOpen&&presentation==='management'&&dialog&&!dialog.open){
      dialog.showModal();dialog.querySelector<HTMLInputElement>('#rule-domain')?.focus();
    }
    return()=>{dialog?.close();};
  },[ruleEditorOpen,presentation]);
  const [dismissedRuleDetail,setDismissedRuleDetail] = useState('');
  const ruleEditorGeneration=useRef(0);
  const ruleListPosition=useRef({top:0,focusId:'settings-rule-add'});
  useEffect(()=>()=>{ruleEditorGeneration.current++;},[]);
  useEffect(()=>{
    if(tab==='rules')return;
    ruleEditorGeneration.current++;
    setRuleEditorOpen(false);
  },[tab]);
  const [defaultAction,setDefaultAction] = useState('direct');
  const [defaultEndpointId,setDefaultEndpointId] = useState('');
  const [backup,setBackup] = useState('');
  const [backupPreview,setBackupPreview]=useState<{version:number;proxies:number;rules:number}|null>(null);
  function previewBackup(){
    try{const incoming:any=parseBackupForImport(backup);setBackupPreview({version:incoming.schemaVersion,proxies:(incoming.endpoints??incoming.proxies??[]).length,rules:(incoming.rules??[]).length});setError('');}
    catch(cause){setBackupPreview(null);setErrorKey(cause instanceof BackupImportValidationError?cause.key:'backupInvalidFormat');}
  }
  const [backupImported,setBackupImported] = useState(false);
  const [backupExported,setBackupExported] = useState(false);
  const [pendingBackup,setPendingBackup]=useState<any>(null);
  const backupCandidate=useRef<any>(null);
  function stageBackup(candidate:any){backupCandidate.current=candidate;setPendingBackup(candidate);}
  const backupReadGeneration = useRef(0);
  useEffect(()=>()=>{backupReadGeneration.current++;},[]);
  const [editorOpen,setEditorOpen] = useState(false);
  const [editingEndpoint,setEditingEndpoint]=useState<ProxyEndpoint|undefined>();
  const [proxyOpeningEtag,setProxyOpeningEtag]=useState('');
  const deepLinkedEditor = useRef(false);
  const editorOriginHash = useRef<string | null>(null);
  function closeEditor(saved=false) {
    editorGeneration.current++;
    setEditorOpen(false);
    setEditingEndpoint(undefined);
    if(saved)setProxyNotice('apProxySavedNotice');
    deepLinkedEditor.current = false;
    editorOriginHash.current = null;
    if (navigation.getRoute() === '#/profiles/add') {
      if(saved&&addReturnRoute==='')onProxySaved?.();
      navigation.navigate(addReturnRoute, { force: true, replace: true });
    }
  }
  function openEditor(endpoint?: ProxyEndpoint) {
    if(editorOpen)return;
    editorGeneration.current++;
    setProxyNotice('');
    editorOriginHash.current = navigation.getRoute();
    setEditingEndpoint(endpoint);
    setProxyOpeningEtag(state.configEtag);
    setEditorOpen(true);
  }
  useEffect(() => {
    if (!state) return;
    if (locationHash === '#/profiles/add') {
      deepLinkedEditor.current = true;
      openEditor();
    } else if (deepLinkedEditor.current ||
      (editorOriginHash.current !== null && editorOriginHash.current !== locationHash)) {
      // Any route departure discards the open editor, including ordinary Add/Edit.
      closeEditor();
    }
  }, [Boolean(state), locationHash]);
  useEffect(() => {
    if (state && locationHash === '#/profiles/pac') {
      requestAnimationFrame(() => {
        if (pacDetails.current) {
          pacDetails.current.open = true;
          pacDetails.current.scrollIntoView({ block:'start', behavior:'auto' });
        }
      });
    }
  }, [Boolean(state), locationHash]);
  // Reflect imported/persisted default routing without resetting an in-progress edit.
  useEffect(() => {
    if (!state) return;
    if(getEnvironment().isDraftDirty('settings-default'))return;
    setDefaultAction(state.config.defaultTarget.action);
    setDefaultEndpointId(state.config.defaultTarget.endpointId ?? '');
  }, [state?.config.defaultTarget.action, state?.config.defaultTarget.endpointId]);
  if (!state) return <main className={'options' + (presentation==='management'?' optionsLoading':'')}>
    {presentation==='management'&&<header className="optionsHead"><div className="managementIdentity">
      <span className="managementAppIcon" aria-hidden="true">AI</span>
      <div className="managementBrandCopy"><h1 className="managementTitle">AI Proxy</h1><p>{t('apManageSettings')}</p></div>
    </div></header>}
    <section className={presentation==='management'?'managementLoadingState':'optionsLoadingState'} role="status">
      {presentation!=='management'&&<h1>AI Proxy</h1>}
      <p>{t('readingBrowserState')}</p>
      {error&&<p role="alert" className="notice error">{error}</p>}
      <Button type="button" onClick={() => void refresh()}>{t('retry')}</Button>
    </section></main>;
  const config = state.config;
  const RuleEditorShell=presentation==='management'?'dialog':'section';
  let ruleTest:ReturnType<typeof explainRulesRoute>|null=null;
  if(ruleTestHost)try{ruleTest=explainRulesRoute(config,ruleTestHost);}catch{/* Changed configuration must not retain an old result. */}
  const endpoints = config.endpoints;
  const profiles = config.profiles;
  let ruleDomain='';
  try{ruleDomain=normalizeRuleSiteInput(rule.domain);}catch{/* Invalid input has no matching preview. */}
  const endpointRefs = (id:string) => profiles.filter(p => p.kind === 'endpoint' && p.endpointId === id);
  const selectedProfile = profiles.find(p => p.id === config.selection.profileId);
  const routeAction = connectionAction(state.runtime, Boolean(selectedProfile));
  const stopLabel = (routeAction === 'apply' || routeAction === 'choose') && activeStopLabel(state.runtime);
  const routeLabel = routeAction === 'choose'
    ? profiles.length === 0 ? 'sideAddProxyTitle' : 'sideProxyChooseAction'
    : routeAction && connectionActionLabel[routeAction];
  const activeMode = confirmedRouteMode(state.runtime);
  const rulesNeedSetup = activeMode !== 'rules' && !config.rules.some(rule=>rule.enabled);
  const routeBlocked = routeSwitchBlocked(state.runtime);
  const routeName = (selection: RouteSelection) => selection.mode==='profile'
    ? profiles.find(profile=>profile.id===selection.profileId)?.name??t('popupModeProfile')
    : modes.find(item=>item.mode===selection.mode)?.name??t('unableToVerify');
  const recoveryAction = routeAction === 'refresh' || routeAction === 'finalize' || routeAction === 'release' ||
    (routeAction === 'stop' && (state.runtime.outcomeUnknown || !state.runtime.managedIntent));
  const systemReleased = activeMode === 'system' && state.runtime.state === 'disabled' &&
    state.runtime.permission === true && !state.runtime.stopFinalizationPending;
  const hasSavedRoutes = endpoints.length > 0 || profiles.length > 0 || config.rules.length > 0 ||
    config.sources.some(source => source.kind !== 'manual');
  async function clearRoutes() {
    const ifMatch = state.configEtag;
    if (!systemReleased || !hasSavedRoutes || !await confirmIntent(t('apClearRoutesConfirm'))) return;
    setProxyNotice('');
    if (await act({type:'CLEAR_PROXY_CONFIG',ifMatch})) setProxyNotice('apRoutesCleared');
  }
  function focusProfileChoice() {
    if (!profiles.length) {
      openEditor();
      return;
    }
    const first=sectionContent.current?.querySelector<HTMLButtonElement>('.profileRecords .proxySelect:not(:disabled)');
    if (first) first.focus();
    else pacDetails.current?.querySelector('summary')?.focus();
  }
  async function performRouteAction(event: React.MouseEvent<HTMLButtonElement>, action: () => Promise<unknown>) {
    const button=event.currentTarget;
    const keepFocus=event.detail===0 || document.activeElement===button;
    await action();
    if (keepFocus) setRestoreActionFocus(button);
  }
  async function handleRouteAction(event: React.MouseEvent<HTMLButtonElement>) {
    if (routeAction === 'choose') {
      focusProfileChoice();
      return;
    }
    if (routeAction === 'refresh') await refresh();
    else if (routeAction) {
      await performRouteAction(event,()=>routeAction==='apply'||routeAction==='enable'
        ? applyRoute(config.selection,config.selection.mode==='profile'?selectedProfile:undefined)
        : act({type:'STOP'}));
    }
  }
  async function insertPacStarter() {
    const revision = getEnvironment().getDraftRevision('settings-pac');
    const endpoint = endpoints.find(item => item.id === pacStarterEndpoint);
    if (!endpoint) { setPacStarterError('pacStarterChooseEndpoint'); return; }
    let draft: string;
    try {
      draft = createPacStarter(endpoint, pacStarterMode, pacStarterSite);
    } catch {
      setPacStarterError('pacStarterInvalidDomain');
      return;
    }
    // Inserting a starter only edits the form. Saving and applying remain separate.
    if (pacText.trim() && !await confirmIntent(t('pacStarterReplaceDraft'))) return;
    if (getEnvironment().getDraftRevision('settings-pac') !== revision) return;
    getEnvironment().setDraftDirty(true,'settings-pac');
    setPacText(draft);
    if (!pacName.trim()) setPacName(t('pacStarterDefaultName',{name:endpoint.name}));
    setPacStarterError('');
  }
  async function applyRoute(selection: RouteSelection, profile?: Profile) {
    const ifMatch=state.configEtag;
    if(profile?.kind==='pac-inline' &&
      !await confirmIntent(t('chromeWillRunYourLocalPacScriptAndChange')))return;
    await act({type:'SWITCH_ROUTE',selection,ifMatch,
      ...(selection.mode==='system'?{ifRoute:state.runtime.routeVersion}:{}),approvedPac:profile?.kind==='pac-inline'});
  }
  async function useMode(mode: RouteMode, event: React.MouseEvent<HTMLButtonElement>) {
    if (mode==='rules' && rulesNeedSetup) {
      navigate('rules');
      return;
    }
    if (mode!==config.selection.mode)
      await performRouteAction(event,()=>selectRoute({...config.selection,mode}));
    if (mode==='profile' && profiles.length) focusProfileChoice();
  }
  async function selectRoute(selection: RouteSelection) {
    await act({type:'SELECT',selection,ifMatch:state.configEtag});
  }
  function useProfile(profile: Profile, event: React.MouseEvent<HTMLButtonElement>) {
    return performRouteAction(event,()=>selectRoute({mode:'profile',profileId:profile.id}));
  }
  async function editPac(profile: Profile) {
    if (profile.kind !== 'pac-inline') return;
    const environment = getEnvironment();
    const openedEtag=state.configEtag;
    const revision = environment.getDraftRevision('settings-pac');
    if (environment.isDraftDirty('settings-pac') &&
      !await confirmIntent(t('apReplacePacDraft'))) return;
    if (!environment.setDraftDirty(false,'settings-pac',revision)) return;
    environment.beginDraft('settings-pac',openedEtag);
    setEditingPacId(profile.id);
    setPacName(profile.name);
    setPacText(profile.pacText);
    requestAnimationFrame(() => document.getElementById('pac-name')?.focus());
  }
  async function savePac(event: React.FormEvent) {
    event.preventDefault();
    const draftRevision=getEnvironment().getDraftRevision('settings-pac');
    if (await act({type:'SAVE_PROFILE',draftScope:'settings-pac',profile:{
      id:editingPacId || crypto.randomUUID(),kind:'pac-inline',name:pacName,pacText,sourceId:'manual'
    }})) {if(!getEnvironment().setDraftDirty(false,'settings-pac',draftRevision))return;setPacName('');setPacText('');setEditingPacId('');}
  }
  async function saveRule(event: React.FormEvent) {
    event.preventDefault();
    if(busy||ruleMutation.current||confirmationRequest.current)return;
    setRuleSaved(false);
    const generation=ruleEditorGeneration.current;
    const draftRevision=getEnvironment().getDraftRevision('settings-rule');
    let domain: string;
    try { domain = normalizeRuleSiteInput(rule.domain); }
    catch { setRuleError(true); return; }
    if (rule.action === 'endpoint' && !rule.endpointId) {
      setErrorKey('ruleChooseProxyFirst');
      return;
    }
    const duplicate = config.rules.find(r => r.domain === domain && r.includeSubdomains === rule.includeSubdomains && r.id!==editingRuleId);
    if(duplicate){setErrorKey('apRuleAlreadyExists');return;}
    let priority = Number(rule.priority);
    if (!editingRuleId && priority === 100) {
      try {priority=priorityForSiteQuickRule(domain,config.rules);}
      catch {setErrorKey('siteRulePriorityConflict');return;}
    }
    const item: SiteRule = {
      id:editingRuleId || crypto.randomUUID(),domain,
      includeSubdomains:rule.includeSubdomains,priority,enabled:rule.enabled,
      action:rule.action,...(rule.action==='endpoint'?{endpointId:rule.endpointId}:{})
    };
    ruleMutation.current=true;
    try { if (await act({type:'SAVE_RULE',draftScope:'settings-rule',rule:item})) {
      if(generation!==ruleEditorGeneration.current||
        !getEnvironment().setDraftDirty(false,'settings-rule',draftRevision))return;
      finishRuleEditor('settings-rule-'+item.id);
      setRuleSaved(true);
    }} finally {ruleMutation.current=false;}
  }

  async function toggleRule(item:SiteRule) {
    if(busy||ruleMutation.current)return;
    ruleMutation.current=true;setRuleSaved(false);
    try {if(await act({type:'SAVE_RULE',draftScope:'settings-rule-list',rule:{...item,enabled:!item.enabled},ifMatch:state.configEtag}))setRuleSaved(true);}
    finally {ruleMutation.current=false;}
  }

  async function saveRulePriority(item:SiteRule,input:HTMLInputElement) {
    const priority=Number(input.value);
    if(!input.value.trim()||!input.checkValidity()||busy||ruleMutation.current){input.value=String(item.priority);return;}
    if(priority===item.priority)return;
    ruleMutation.current=true;setRuleSaved(false);
    try {
      if(await act({type:'SAVE_RULE',draftScope:'settings-rule-list',rule:{...item,priority},ifMatch:state.configEtag}))setRuleSaved(true);
      else input.value=String(item.priority);
    } finally {ruleMutation.current=false;}
  }

  function finishRuleEditor(focusId=ruleListPosition.current.focusId) {
    const generation=++ruleEditorGeneration.current;
    setRuleEditorOpen(false);setEditingRuleId('');setRuleError(false);setError('');
    ruleDialog.current?.close();
    setRule({domain:'',includeSubdomains:true,enabled:true,action:'endpoint',
      endpointId:config.endpoints[0]?.id||'',priority:'100'});
    requestAnimationFrame(()=>{
      if(generation!==ruleEditorGeneration.current||parseOptionsHash(navigation.getRoute())!=='rules')return;
      sectionContent.current?.closest('.proxy-route')?.scrollTo({top:ruleListPosition.current.top});
      const target=document.getElementById(focusId)||document.getElementById('settings-rule-add');
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'nearest'});
    });
  }
  async function requestCloseRuleEditor() {
    if(busy)return;
    const environment=getEnvironment(),generation=ruleEditorGeneration.current;
    const revision=environment.getDraftRevision('settings-rule');
    if(environment.isDraftDirty('settings-rule')&&!await confirmIntent(t('apDiscardHelp')))return;
    if(generation!==ruleEditorGeneration.current||!environment.setDraftDirty(false,'settings-rule',revision))return;
    setRuleSaved(false);finishRuleEditor();
  }
  function editRule(item?: SiteRule) {
    getEnvironment().beginDraft('settings-rule',state.configEtag);
    ruleListPosition.current={
      top:sectionContent.current?.closest('.proxy-route')?.scrollTop??0,
      focusId:item?'settings-rule-'+item.id:'settings-rule-add'
    };
    const generation=++ruleEditorGeneration.current;
    setError('');setRuleSaved(false);setEditingRuleId(item?.id||'');setRuleError(false);
    setRule(item?{domain:item.domain,includeSubdomains:item.includeSubdomains,
      enabled:item.enabled,action:item.action,endpointId:item.endpointId||'',priority:String(item.priority)}:
      {domain:'',includeSubdomains:true,enabled:true,action:'endpoint',endpointId:config.endpoints[0]?.id||'',priority:'100'});
    setRuleEditorOpen(true);
    requestAnimationFrame(()=>{
      if(generation!==ruleEditorGeneration.current)return;
      sectionContent.current?.closest('.proxy-route')?.scrollTo({top:0});
      document.getElementById('rule-domain')?.focus({preventScroll:true});
    });
  }
  async function removeRule(item: SiteRule) {
    if(busy)return;
    const environment=getEnvironment();
    const generation=ruleEditorGeneration.current;
    const revision=environment.getDraftRevision('settings-rule');
    const index=config.rules.findIndex(rule=>rule.id===item.id);
    const neighbor=config.rules[index+1]||config.rules[index-1];
    const position={
      top:sectionContent.current?.closest('.proxy-route')?.scrollTop??0,
      focusId:neighbor?'settings-rule-'+neighbor.id:'settings-rule-add'
    };
    const ifMatch=state.configEtag;
    if (!await confirmIntent(t('confirmDeleteRule',{
      domain:item.domain,
      scope:t(item.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')
    }))) return;
    if(generation!==ruleEditorGeneration.current||environment.getDraftRevision('settings-rule')!==revision)return;
    if(parseOptionsHash(navigation.getRoute())!=='rules')return;
    if (await act({type:'DELETE_RULE',id:item.id,ifMatch})) {
      if(generation!==ruleEditorGeneration.current)return;
      if(!environment.setDraftDirty(false,'settings-rule',revision))return;
      ruleListPosition.current=position;
      setRuleSaved(false);
      finishRuleEditor();
    }
  }
  async function loadBackupFile(file: File) {
    const environment = getEnvironment();
    const generation = ++backupReadGeneration.current;
    const etag=latestEtag.current;
    stageBackup(null);
    const revision = environment.getDraftRevision('settings-backup');
    const current = () => {
      try { return generation === backupReadGeneration.current &&
        getEnvironment() === environment && latestEtag.current===etag && environment.getDraftRevision('settings-backup') === revision; }
      catch { return false; } // The trusted portal may have been disposed while reading.
    };
    setBackupImported(false);
    setError('');
    if (file.size > BACKUP_MAX_BYTES) {
      setErrorKey('errBackupTooLarge');
      return;
    }
    try {
      const text = await file.text();
      if (!current()) return;
      parseBackupForImport(text);
      if (backup.trim()) {
        // Reading and validation finish first; only the explicit button asks UI.
        stageBackup({text,generation,revision,etag,environment});return;
      }
      if (!current()) return;
      setBackup(text);
      environment.setDraftDirty(true,'settings-backup');
    } catch (cause) {
      if (!current()) return;
      setErrorKey(cause instanceof BackupImportValidationError ? cause.key : 'backupFileFailed');
    }
  }
  async function acceptBackupCandidate() {
    const candidate=backupCandidate.current;
    if(!candidate||busy||confirmationRequest.current)return;
    const current=()=>mounted.current&&backupCandidate.current===candidate&&
      candidate.generation===backupReadGeneration.current&&candidate.etag===latestEtag.current&&
      candidate.environment===getEnvironment()&&
      candidate.revision===candidate.environment.getDraftRevision('settings-backup');
    try {
      if(!current()){if(backupCandidate.current===candidate)stageBackup(null);return;}
      // Start before the first await, in the new trusted click/key dispatch.
      if(!await confirmIntent(t('apReplaceBackupDraft'))||!current())return;
      stageBackup(null);setBackup(candidate.text);setBackupPreview(null);setBackupImported(false);
      candidate.environment.setDraftDirty(true,'settings-backup');
    } catch { /* Rejection retains the original draft and candidate; never replay. */ }
  }
  async function importBackup() {
    const draftRevision=getEnvironment().getDraftRevision('settings-backup');
    setBackupImported(false);
    let incoming: unknown;
    try { incoming = parseBackupForImport(backup); }
    catch (cause) {
      setErrorKey(cause instanceof BackupImportValidationError ? cause.key : 'backupInvalidFormat');
      return;
    }
    // Confirmation only follows format validation. Background checks Chrome
    // proxy control and validates again before replacing any configuration.
    if (!await confirmIntent(t('importWillReplaceYourCurrentConfigurationWithoutEnablingIt'))) return;
    if(getEnvironment().getDraftRevision('settings-backup')!==draftRevision)return;
    if (await act({type:'IMPORT',draftScope:'settings-backup',config:incoming})) {
      if(!getEnvironment().setDraftDirty(false,'settings-backup',draftRevision))return;
      setBackup('');setBackupPreview(null);
      setBackupImported(true);
    }
  }
  async function exportConfig() {
    setBackupExported(false);
    const response = await act({type:'EXPORT'});
    if (!response?.share) return;
    const data = new Blob([JSON.stringify(response.share,null,2)],{type:'application/json'});
    const href = URL.createObjectURL(data);
    const a = document.createElement('a');a.href=href;a.download='ai-proxy-share-v2.json';a.click();
    setBackupExported(true);
    setTimeout(()=>URL.revokeObjectURL(href),3000);
  }
  return <main className={'options' + (tab==='subscriptions' ? ' sourcesOptions' : '')}>
    <header className={'optionsHead'+(presentation==='sidebar'&&proxyNotice?' hasProxyFeedback':'')}>
      {presentation==='management'?<div className="managementIdentity">
        <span className="managementAppIcon" aria-hidden="true">AI</span>
        <div className="managementBrandCopy">
          <h2 className="managementTitle">AI Proxy</h2>
          <p>{t('settings')} · {t('browserProxyManager')}</p>
        </div>
      </div>:<nav className="settingsSectionNav" aria-label={t('settingsSections')}>
        <label htmlFor="settings-section" className="settingsSectionLabel">{t('settingsSections')}</label>
        <select id="settings-section" aria-label={t('settingsSections')} value={pendingSection?.section??tab} disabled={busy}
          onChange={event=>chooseSection(event.target.value as Page)}>
          <optgroup label={t('proxyManagement')}>
            {tabs.filter(item=>item.id!=='official').map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
          </optgroup>
          <optgroup label={t('optionalServices')}><option value="official">{t('officialNetwork')} · {t('officialOptional')}</option></optgroup>
        </select>
        {pendingSection&&<span className="actions">
          <Button id="settings-section-activate" type="button" disabled={busy} onClick={activateSection}>
            {t('apConfirm')} · {tabs.find(item=>item.id===pendingSection.section)?.name}
          </Button>
          <Button type="button" disabled={busy} onClick={()=>setPendingSection(null)}>{t('apKeepEditing')}</Button>
        </span>}
      </nav>}
      {presentation==='management'?<>
        {proxyNotice&&<p className="managementFeedback" role="status">{t(proxyNotice)}</p>}
        <div className="managementHeaderActions"><span className="subtleTag managementFreeTag">{t('pcFreeNoAccount')}</span>
          <Button className="settingsRefresh" disabled={busy||navigationBusy} onClick={()=>onClose?.()}><ProxyIcon name="back"/>{t('backToProxyProfiles')}</Button>
        </div>
      </>:<>
      <details className="settingsMore"><summary title={t('copyPageLink')+' / '+t('refreshStatus')} aria-label={t('copyPageLink')+' / '+t('refreshStatus')}><ProxyIcon name="more"/></summary><div className="optionsHeadActions">
        <Button type="button" className="optionsCopyLink" aria-label={copiedPageLink?t('pageLinkCopied'):t('copyPageLink')}
          title={t('copyPageLink')} onClick={() => void copyCurrentPageLink()}>
          <ProxyIcon name="copy"/>{t('copyPageLink')}
        </Button>
        <Button className="settingsRefresh" disabled={busy} aria-label={t('refreshStatus')} title={t('refreshStatus')} onClick={() => void refresh()}>
          <ProxyIcon name="refresh"/>{t('refreshStatus')}
        </Button>
      </div></details>
      {presentation!=='management'&&!headerNavigation&&<Button id="settings-close" className="settingsClose proxyIconButton" disabled={busy||navigationBusy}
        title={t('apBackToPanel')} aria-label={t('apBackToPanel')} onClick={()=>onClose?.()}><ProxyIcon name="close"/></Button>}
      {proxyNotice&&<p className="settingsProxyFeedback" role="status">{t(proxyNotice)}</p>}
      </>}
    </header>
    {presentation==='management'&&tab!=='profiles'&&<div className="managementConnectionBar" role="status" aria-label={t('browserStatus')}>
      <span className="managementConnectionLabel">{t('browserStatus')}</span>
      <strong className={'controlChip ' + (statusTone(state.runtime)==='ok'?'isApplied':statusTone(state.runtime)==='danger'?'isError':statusTone(state.runtime)==='pending'?'isPending':'')}>
        {t(statusLabelKey(state.runtime))}
      </strong>
      {state.runtime.applied && state.runtime.activeSelection && <span className="managementSelectionLabel">
        {t('sideCurrentRoute')}{routeName(state.runtime.activeSelection)}</span>}
      {state.runtime.managedIntent && state.runtime.pendingChanges && <span className="managementSelectionLabel">
        {t('connectionPendingRoute',{route:routeName(config.selection)})}</span>}
      {tab !== 'diagnostic' && recoveryAction && routeLabel
        ? <ConnectionButton className="textAction" disabled={operationBusy} syncing={syncing} onClick={handleRouteAction}>{t(routeLabel)}</ConnectionButton>
        : <Button className="textAction" disabled={busy||navigationBusy} onClick={()=>getEnvironment().navigate(diagnosticHash('proxy'))}>{t('viewActualControlStatus')}</Button>}
    </div>}
    <div className="layout">
      {presentation==='management'&&<nav className="managementNav" aria-label={t('settingsSections')}>
        <p className="managementNavLabel">{t('apManagementCenter')}</p>
        {tabs.map(item=><Button key={item.id} disabled={busy||navigationBusy}
          className={item.id==='official'?'managementOptional':''} aria-current={tab===item.id?'page':undefined}
          onClick={()=>navigate(item.id)}><OptionsNavIcon section={item.id}/><span>{item.name}</span>
          </Button>)}
      </nav>}
      <section ref={sectionContent} className={'panel optionsContent optionsContent--' + tab}>
        {pageLinkCopyFailed && <p className="notice error" role="alert">{t('pageLinkCopyFailed')}</p>}
        {copiedPageLink && <p className="settingsCopyFeedback" role="status">{t('pageLinkCopied')}</p>}
        {tab!=='profiles' && error && !editorOpen && !(tab==='rules' && ruleEditorOpen) && <p className="notice error" role="alert">{error}</p>}
        {tab!=='profiles' && <ConnectionSyncStatus show={slowSync}/>}
        {tab!=='profiles' && routeFeedback && <p className="hint" role="status">{t(routeFeedback)}</p>}
        {tab!=='official' && tab!=='rules' && !(tab==='subscriptions' && parseSubscriptionRoute(locationHash).kind==='official') &&
          <OptionsPageHeader
          title={tab==='profiles'&&presentation==='management'?t('pcProfilesTitle'):tabs.find(item=>item.id===tab)?.name ?? ''}
          eyebrow={presentation==='management'?t('settings'):undefined}
          description={tab==='profiles'?t(presentation==='management'?'pcProfilesIntro':'apProfileIntro'):tab==='general'&&presentation==='management'?t('pcGeneralIntro'):tab==='diagnostic'&&presentation==='management'?'':tabs.find(item=>item.id===tab)?.caption ?? ''}
          className={tab==='profiles'?'profilePanelHead':''}
          actions={tab==='subscriptions'&&presentation==='management'?<Button variant="primary" className="primary" disabled={busy||navigationBusy} onClick={()=>navigateAction('subscriptions','new')}><ProxyIcon name="plus"/>{t('pcAddSubscription')}</Button>:tab==='profiles'&&!(routeAction==='choose'&&profiles.length===0)?<>
            <Button variant="primary" className="primary" onClick={()=>openEditor()}>{t('addProxy2')}</Button>
            {presentation!=='management'&&<Button id="settings-import" className="settingsImport" title={presentation==='management'?t('backupImportTitle'):t('importSettings')} aria-label={presentation==='management'?t('backupImportTitle'):t('importSettings')}
              onClick={()=>navigate('backup')}><ProxyIcon name="import"/>{presentation==='management'?t('backupImportTitle'):t('importSettings')}</Button>}
          </>:undefined}
          badge={tab==='profiles'&&presentation!=='management'?endpoints.length:undefined}
        />}
        {tab==='profiles' && <>
          <section className="optionsModeBar" aria-label={t('browserRoutingMode')}>
            <div className="sectionHeading"><div><h2>{t('sideChooseRoute')}</h2></div>
              {profiles.length>0&&<ConnectionButton syncing={syncing} className="textAction" disabled={operationBusy||routeBlocked}
                onClick={focusProfileChoice}>{t('connectionBrowseProxies')} <span aria-hidden="true">↓</span></ConnectionButton>}
            </div>
            <div className="optionsModeGrid" role="group" aria-label={t('proxyMode')}>
              {modes.map(item=>{
                const actionOnly=item.mode==='rules'&&rulesNeedSetup;
                const modeLabel=({profile:'sideModeProfile',rules:'sideModeRules',direct:'sideModeDirect',system:'popupModeSystem'} as const)[item.mode];
                return <ConnectionButton syncing={syncing} key={item.mode} type="button" variant={config.selection.mode===item.mode?'primary':'secondary'} disabled={operationBusy||(routeBlocked&&!actionOnly)}
                className={config.selection.mode===item.mode?'selected':''}
                aria-pressed={actionOnly?undefined:config.selection.mode===item.mode}
                title={actionOnly?t('connectionSetUpRules'):undefined}
                aria-describedby={item.mode==='direct'?'settings-direct-scope':undefined}
                onClick={event=>void useMode(item.mode,event)}><ProxyIcon name={item.mode}/><span>{t(!actionOnly&&routeTarget?.mode===item.mode?'connectionSwitchingShort':modeLabel)}</span></ConnectionButton>;})}
            </div>
            <div className="connectionControls">
              <Status status={state.runtime} compact quiet profiles={profiles} operationErrorShown={Boolean(error) && !editorOpen}
                labelOverride={routeAction === 'choose' && profiles.length === 0 ? 'sideProxyNotConfigured' : undefined}/>
              {routeLabel && <ConnectionButton syncing={syncing} type="button" variant={routeAction === 'apply' || routeAction === 'enable' || routeAction === 'choose' ? 'primary' : 'secondary'}
                className={'connectionButton'+(routeAction === 'apply' || routeAction === 'enable' || routeAction === 'choose' ? ' primary' : '')}
                disabled={operationBusy} onClick={handleRouteAction}>{t(routeLabel)}</ConnectionButton>}
              {stopLabel && <ConnectionButton syncing={syncing} type="button" className="connectionButton" disabled={operationBusy}
                onClick={event=>void performRouteAction(event,()=>act({type:'STOP'}))}>{t(stopLabel)}</ConnectionButton>}
            </div>
            <ConnectionSyncStatus show={slowSync}/>
            <p id="settings-direct-scope" className="hint connectionDirectHint">
              {t(activeMode==='direct'?'sideDirectAppliedHint':'apDirectScope')}
            </p>
            {routeFeedback && <p className="hint" role="status">{t(routeFeedback)}</p>}
            {error && !editorOpen && <p className="notice error" role="alert">{error}</p>}
          </section>
          <section className="listSection">
            {presentation==='management'&&<div className="sectionHeading"><div><h2>{t('apProxyServers')} <span className="countTag">{endpoints.length}</span></h2><p className="hint">{t('apProxyServersHelp')}</p></div><Button className="textAction" onClick={()=>navigate('subscriptions')}>{t('pcImportSubscription')}</Button></div>}
            {presentation==='management'&&profileFavorites.error&&<p className="notice error" role="alert">{t('pcFavoriteFailure')}</p>}
            {endpoints.length===0 ? (presentation==='management'
              ? <div className="managementEmptyState" role="status"><p className="hint">{t('sideNoProxiesHelp')}</p></div>
              : <p className="hint">{t('sideNoProxiesHelp')}</p>) : <div className="records profileRecords">{endpoints.map(p=>{
              const refs=endpointRefs(p.id);
              const profile=refs[0];
              const source=config.sources.find(s=>s.id===p.sourceId);
              const chosen=config.selection.mode==='profile'&&refs.some(ref=>ref.id===config.selection.profileId);
              const applied=state.runtime.applied&&state.runtime.activeSelection?.mode==='profile'&&refs.some(ref=>ref.id===state.runtime.activeSelection.profileId);
              const switching=routeTarget?.mode==='profile'&&routeTarget.profileId===profile?.id;
              const connectLabel=t('connectionSelectNamed',{name:p.name});
              return <article className={'record proxyRecord'+(chosen?' isChosen':'')} key={p.id}>
                {presentation==='management'&&<span className="managementProtocolLetter proxyProtocolBadge" aria-hidden="true">{p.scheme.startsWith('socks')?'S':'H'}</span>}
                <div className="proxyRecordMain">
                  <div className="proxyRecordText"><div className="proxyRecordTitle"><strong title={p.name}>{p.name}</strong>
                    {source?.kind==='local-client'&&<span role="img" aria-label={t('localClientPortNotTested')} title={t('localClientPortNotTested')}><ProxyIcon name="system"/></span>}
                    {p.credentialRef&&<span role="img" aria-label={t('sessionAuthenticationRequired')} title={t('sessionAuthenticationRequired')}><ProxyIcon name="lock"/></span>}
                    {applied&&presentation!=='management'&&<span className="proxyApplied" role="img" aria-label={t('appliedToChrome2')} title={t('appliedToChrome2')}><ProxyIcon name="play"/></span>}
                  </div><small className="mono" title={p.scheme.toUpperCase()+' · '+p.host+':'+p.port}>{p.scheme.toUpperCase()} · {p.host}:{p.port}</small></div>
                </div>
                <div className="recordActions">
                  {presentation==='management'&&<Button className="proxyIconButton proxyFavorite" disabled={busy||!profileFavorites.ready||profileFavorites.busy} aria-pressed={profileFavorites.ids.includes(p.id)} aria-label={t(profileFavorites.ids.includes(p.id)?'pcUnfavorite':'pcFavorite',{name:p.name})} title={t(profileFavorites.ids.includes(p.id)?'pcUnfavorite':'pcFavorite',{name:p.name})} onClick={()=>void profileFavorites.toggle(p.id)}><ProxyIcon name="star"/></Button>}
                  <ConnectionButton syncing={syncing} type="button" className="proxySelect connectionUse" disabled={operationBusy||routeBlocked||!profile}
                    aria-label={connectLabel} aria-pressed={chosen} aria-busy={switching||undefined} title={connectLabel}
                    onClick={event=>{if(profile&&!chosen)void useProfile(profile,event);}}>{t(switching?'connectionSwitchingShort':applied?'sideUsing':chosen?'selected':'sideProxyChooseAction')}</ConnectionButton>
                  <Button id={'settings-proxy-'+p.id} className="proxyIconButton" disabled={busy} onClick={()=>source?.kind==='local-client'?editLocal(p):openEditor(p)}
                    title={t('editNamedProxy',{name:p.name})} aria-label={t('editNamedProxy',{name:p.name})}><ProxyIcon name="edit"/></Button>
                  <Button className="proxyIconButton quietDanger" disabled={busy||config.managed} title={config.managed?t('stopManagingTheProxyBeforeDeletingIt'):t('deleteNamedProxy',{name:p.name})}
                    onClick={async()=>{setProxyNotice('');const ifMatch=state.configEtag;
                      if(await confirmIntent(t('confirmDeleteProxy',{name:p.name}))){
                        if(await act({type:'DELETE_ENDPOINT',id:p.id,ifMatch}))setProxyNotice('apProxyDeletedNotice');
                      }}}
                    aria-label={t('deleteNamedProxy',{name:p.name})}><ProxyIcon name="trash"/></Button>
                </div>
              </article>;
            })}</div>}
            {presentation!=='management'&&<div className="profileSourceLinks">
              <Button className="textAction" disabled={busy} onClick={()=>navigateAction('subscriptions','new')}><ProxyIcon name="link"/>{t('recordSubscriptionSource')}</Button>
              <Button className="textAction" disabled={busy} onClick={()=>navigateAction('subscriptions','local')}><ProxyIcon name="system"/>{t('addLocalProxyClient')}</Button>
            </div>}
            {presentation==='management'&&<p className="hint pcProxyLimit">{t('pcSocksAuthLimit')}</p>}
          </section>
          <details className="pacDetails" ref={pacDetails}>
            <summary>{presentation==='management'?<><span className="pcPacHeading"><span><strong>{t('pcPacTitle')}</strong><small>{t('pcPacIntro')}</small></span><span className="summaryAction">{t('pcNewPac')}</span></span><span className="notice pcPacNotice">{t('pcPacBoundary')}</span></>:<><span><strong>{t('localPacProfiles')}</strong><small>{t('pacCount',{count:profiles.filter(p=>p.kind==='pac-inline').length})}</small></span><span className="summaryAction">{t('expandSettings')}</span></>}</summary>
            <div className="pacContent">
              <p className="hint">{t('onlyUserSuppliedLocalPacScriptsAreSupportedNot')}</p>
              <section data-draft-scope="settings-pac" className="pacStarterGuide" aria-label={t('pacStarterTitle')}>
                <h3>{t('pacStarterTitle')}</h3>
                <p className="hint">{t('pacStarterIntro')}</p>
                {endpoints.length===0 ? <div className="pacStarterEmpty">
                  <p>{t('pacStarterNoEndpoints')}</p>
                  <Button type="button" onClick={()=>openEditor()}>{t('addProxy2')}</Button>
                </div> : <>
                  <div className="pacStarterFields">
                    <div>
                      <label htmlFor="pac-starter-mode">{t('pacStarterModeLabel')}</label>
                      <select id="pac-starter-mode" value={pacStarterMode}
                        onChange={e=>{setPacStarterMode(e.target.value as PacStarterMode);setPacStarterError('');}}>
                        <option value="site">{t('pacStarterSiteMode')}</option>
                        <option value="all">{t('pacStarterAllMode')}</option>
                      </select>
                    </div>
                    <FormField id="pac-starter-endpoint" label={t('pacStarterEndpointLabel')}
                      error={pacStarterError==='pacStarterChooseEndpoint' ? t(pacStarterError) : undefined}>
                      {controlProps => <select {...controlProps} value={pacStarterEndpoint}
                        onChange={e=>{setPacStarterEndpoint(e.target.value);setPacStarterError('');}}>
                        <option value="">{t('pacStarterChooseEndpoint')}</option>
                        {endpoints.map(endpoint=><option key={endpoint.id} value={endpoint.id}>
                          {endpoint.name} · {endpoint.scheme.toUpperCase()} · {endpoint.host}:{endpoint.port}
                        </option>)}
                      </select>}
                    </FormField>
                    {pacStarterMode==='site' && <FormField id="pac-starter-site" className="pacStarterSite"
                      label={t('pacStarterSiteLabel')} hint={t('pacStarterSiteHelp')}
                      error={pacStarterError==='pacStarterInvalidDomain' ? t(pacStarterError) : undefined}>
                      {controlProps => <ClearableInput {...controlProps} type="text" spellCheck={false} fieldLabel={t('pacStarterSiteLabel')} value={pacStarterSite}
                         onValueChange={value=>{setPacStarterSite(value);setPacStarterError('');}}
                         placeholder={t('pacStarterSitePlaceholder')}/>}
                    </FormField>}
                  </div>
                  <div className="actions">
                    <Button type="button" disabled={busy} onClick={insertPacStarter}>{t('pacStarterInsert')}</Button>
                  </div>
                </>}
                <p className="hint">{t('pacStarterNoAutoApply')}</p>
                <p className="hint">{t('pacStarterPreferRules')}</p>
              </section>
              <div className="records">{profiles.filter(p=>p.kind==='pac-inline').map(p=><article className="record pacRecord" key={p.id}>
                <div><strong title={p.name}>{p.name}</strong><small title={t('localPacScriptConnectivityUnverified')}>{t('localPacScriptConnectivityUnverified')}</small></div>
                <div className="recordActions">
                  <ConnectionButton syncing={syncing} type="button" className="proxySelect connectionUse" disabled={operationBusy||routeBlocked}
                    aria-label={t('connectionSelectNamed',{name:p.name})}
                    aria-pressed={config.selection.mode==='profile'&&config.selection.profileId===p.id}
                    onClick={event=>void useProfile(p,event)}>{t('sideProxyChooseAction')}</ConnectionButton>
                  <Button className="proxyIconButton" disabled={busy} title={t('editNamedProxy',{name:p.name})} aria-label={t('editNamedProxy',{name:p.name})} onClick={()=>void editPac(p)}><ProxyIcon name="edit"/></Button>
                  <Button className="proxyIconButton quietDanger" disabled={busy||config.managed} title={config.managed?t('stopManagingTheProxyBeforeDeletingIt'):t('deleteNamedProxy',{name:p.name})} aria-label={t('deleteNamedProxy',{name:p.name})} onClick={async()=>{
                    const ifMatch=state.configEtag;
                    if (await confirmIntent(t('confirmDeletePac',{name:p.name}))) void act({type:'DELETE_PROFILE',id:p.id,ifMatch});
                  }}><ProxyIcon name="trash"/></Button>
                </div>
              </article>)}</div>
              <form className="pacEditorForm" data-draft-scope="settings-pac" onSubmit={e=>void savePac(e)}>
                <div className="pacEditorFields">
                  <FormField id="pac-name" label={t('pacName')}>{controlProps=><ClearableInput {...controlProps} fieldLabel={t('pacName')} required value={pacName} onValueChange={setPacName} placeholder={t('myLocalPac')}/>}</FormField>
                  <FormField id="pac-text" label={t('findproxyforurlScript')}>{controlProps=><textarea {...controlProps} required spellCheck={false} value={pacText} onChange={e=>setPacText(e.target.value)}
                    placeholder={'function FindProxyForURL(url, host) { return "DIRECT"; }'}/>}</FormField>
                </div>
                <div className="actions"><Button variant="primary" className="primary" disabled={busy} type="submit">{editingPacId?t('savePacChanges'):t('saveLocalPac')}</Button>
                  {editingPacId&&<Button type="button" onClick={()=>{getEnvironment().setDraftDirty(false,'settings-pac');setEditingPacId('');setPacName('');setPacText('')}}>{t('cancelEditing')}</Button>}</div>
              </form>
            </div>
          </details>
          {presentation==='management'?<details className="profileSecondary"><summary>{t('apAdvancedProxy')}</summary>
            <RotationSettings endpoints={endpoints}/>
            <aside className="serviceNote"><div><strong>{t('noProxyService')}</strong><p>{t('aiProxyManagesYourProxiesItDoesNotProvide')}</p></div><Button onClick={()=>navigate('official')}>{t('learnAboutTheOfficialNetwork')}</Button></aside>
          </details>:<><RotationSettings endpoints={endpoints}/>
          <aside className="serviceNote"><div><strong>{t('noProxyService')}</strong><p>{t('aiProxyManagesYourProxiesItDoesNotProvide')}</p></div><Button onClick={()=>navigate('official')}>{t('learnAboutTheOfficialNetwork')}</Button></aside></>}
        </>}
        {tab==='rules' && <div className="rulesPage">
          {ruleEditorOpen&&presentation!=='management'?<header className="ruleEditorHeader"><h2>{t(editingRuleId?'editRule':'addRule')}</h2></header>:
          <OptionsPageHeader title={t('websiteRules2')} eyebrow={presentation==='management'?t('settings'):undefined}
            description={t(presentation==='management'?'pcRulesIntro':'routeByDomainThroughAProxyOrDirect')}
            badge={presentation==='management'?undefined:config.rules.length}
            actions={<Button id="settings-rule-add" variant="primary" className="primary"
              disabled={busy} onClick={()=>editRule()}>{presentation==='management'&&<ProxyIcon name="plus"/>}{t('addRule')}</Button>}/>}
          {presentation!=='management'&&!ruleEditorOpen && <div className="rulesModeHint">
            <span className="hint">{t('apRuleSaveNote')}</span>
            {config.rules.some(r=>r.enabled) && (activeMode!=='rules'||state.runtime.pendingChanges) &&
              <ConnectionButton syncing={syncing} type="button" variant="secondary" disabled={operationBusy||routeBlocked} aria-busy={routeTarget?.mode==='rules'||undefined}
                onClick={event=>void performRouteAction(event,()=>applyRoute({mode:'rules'}))}>
                {t(routeTarget?.mode==='rules'?'connectionSwitchingShort':activeMode==='rules'?'connectionApplyChanges':'apSwitchToRulesMode')}
              </ConnectionButton>}
          </div>}
          <div className="rulesGrid">
            {(!ruleEditorOpen||presentation==='management')&&<section className="rulesList" aria-label={t('websiteRules2')}>
              {ruleSaved&&<p className="r86Notice" role="status">{t('apRuleSavedNotice')}</p>}
              {presentation!=='management'&&<p className="hint">{t('apRuleSaveNote')}</p>}
              {presentation==='management' && config.rules.length>0 && <div className="managementRulesHeader" aria-hidden="true">
                <span>{t('pcRuleEnabled')}</span><span>{t('pcRuleScopeColumn')}</span><span>{t('pcRuleRouteColumn')}</span><span>{t('priority')}</span><span>{t('pcRuleActions')}</span>
              </div>}
              {config.rules.length === 0 ? <div className="sourceEmpty rulesEmpty">{t('rulesEmpty')}</div> :
                <div className="records">{[...config.rules].sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id)).map(r=>{
              const routeName=r.action==='direct'?t('directConnection2'):endpoints.find(e=>e.id===r.endpointId)?.name || t('missingProxy2');
               const detail=routeName+' · '+t('priority')+' '+r.priority;
              return <article className="record ruleRecord" key={r.id} data-details-dismissed={dismissedRuleDetail===r.id||undefined}
                onFocusCapture={()=>setDismissedRuleDetail('')} onMouseEnter={()=>setDismissedRuleDetail('')}
                onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setDismissedRuleDetail(r.id);}}}>
            <input className="ruleEnabledToggle" type="checkbox" checked={r.enabled} disabled={busy}
              aria-label={t('apRuleToggle',{domain:r.domain,scope:t(r.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')})}
              title={t(r.enabled?'apRuleEnabled':'apRuleDisabled')} onChange={()=>void toggleRule(r)}/>
            <div className="ruleRecordText"><strong title={r.domain+t(r.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')}>{r.domain}{presentation!=='management'&&r.includeSubdomains?t('subdomains'):''}</strong>
            <small id={'settings-rule-detail-'+r.id} title={detail}>{presentation==='management'?t(r.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope'):detail}</small></div>
             {presentation==='management'&&<><span className="managementRuleTarget" title={routeName}>{routeName}</span>
               <input key={r.id+':'+r.priority} className="managementRulePriority" type="number" min="0" max="99999" step="1" disabled={busy}
                 defaultValue={r.priority} aria-label={r.domain+' '+t('priority')}
                 onBlur={event=>void saveRulePriority(r,event.currentTarget)}
                 onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}
                   else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();event.currentTarget.value=String(r.priority);event.currentTarget.blur();}}}/></>}
            <div className="actions"><Button className="proxyIconButton" id={'settings-rule-'+r.id} aria-describedby={'settings-rule-detail-'+r.id} disabled={busy} title={t('editNamedRule',{domain:r.domain,scope:t(r.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')})} aria-label={t('editNamedRule',{domain:r.domain,
              scope:t(r.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')})} onClick={()=>editRule(r)}><ProxyIcon name="edit"/></Button>
              <Button className="proxyIconButton quietDanger" aria-describedby={'settings-rule-detail-'+r.id} disabled={busy} title={t('deleteNamedRule',{domain:r.domain,scope:t(r.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')})} aria-label={t('deleteNamedRule',{domain:r.domain,
                scope:t(r.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')})} onClick={()=>void removeRule(r)}><ProxyIcon name="trash"/></Button></div></article>;})}</div>}
            </section>}
            {ruleEditorOpen&&<RuleEditorShell ref={presentation==='management'?ruleDialog:undefined} className={presentation==='management'?'rulesEditor ruleEditorDialog':'rulesEditor'}
              aria-labelledby={presentation==='management'?'rule-editor-title':undefined}
              onCancel={event=>{event.preventDefault();void requestCloseRuleEditor();}} aria-label={editingRuleId?t('editRule'):t('addRule')}
              onKeyDown={event=>{
                if(event.key==='Escape'){event.preventDefault();event.stopPropagation();void requestCloseRuleEditor();return;}
                if(presentation!=='management'||event.key!=='Tab')return;
                const controls=[...event.currentTarget.querySelectorAll<HTMLElement>(
                  'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])'
                )].filter(control=>control.getClientRects().length>0);
                const first=controls[0],last=controls[controls.length-1];
                if(!first){event.preventDefault();return;}
                if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
                else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
              }}>
              {presentation==='management'&&<header className="ruleDialogHeader"><h2 id="rule-editor-title">{t(editingRuleId?'editRule':'addRule')}</h2>
                <Button type="button" className="proxyIconButton" disabled={busy} aria-label={t('apCloseRuleEditor')} onClick={()=>void requestCloseRuleEditor()}><ProxyIcon name="close"/></Button></header>}
              <p className="siteRuleOrigin">{t(editingRuleId?'apExistingRuleSource':'apRulesListSource')}
                {editingRuleId&&<strong className="mono"> {config.rules.find(item=>item.id===editingRuleId)?.domain}</strong>}</p>
              <form data-draft-scope="settings-rule" className="ruleEditorForm" aria-busy={busy}
                aria-describedby={error?'settings-rule-error':undefined} onSubmit={saveRule}>
              <fieldset className="rulesEditorFields" disabled={busy}>
            <div className="ruleInputFields">
            <FormField id="rule-domain" label={t('ruleWebsiteInput')} hint={t('ruleWebsiteHelp')}
              error={ruleError ? t('ruleWebsiteInvalid') : undefined}>
              {controlProps => <ClearableInput {...controlProps} fieldLabel={t('ruleWebsiteInput')} required value={rule.domain}
                 onValueChange={value=>{
                   setRuleError(false);
                   clearErrorKey('apRuleAlreadyExists');
                   setRule({...rule,domain:value});
                 }}
                 onBlur={()=>{
                   if (!rule.domain.trim()) return;
                   try {
                     const domain = normalizeRuleSiteInput(rule.domain);
                     setRule(prev=>({...prev,domain}));
                     setRuleError(false);
                   }
                   catch {setRuleError(true);}
                 }}
                 placeholder={t('ruleWebsitePlaceholder')}/>}
            </FormField>
            {presentation==='management'?<div className="ruleEditorPair">
              <FormField id="rule-scope" label={t('apRuleScope')}>
                {props=><select {...props} value={rule.includeSubdomains?'subdomains':'exact'} onChange={e=>{
                  clearErrorKey('apRuleAlreadyExists');setRule({...rule,includeSubdomains:e.target.value==='subdomains'});
                }}><option value="subdomains">{t('apRuleSubdomainScope')}</option><option value="exact">{t('apRuleExactScope')}</option></select>}
              </FormField>
              <FormField id="rule-route" label={t('ruleWebsiteUse')}>
                {props=><select {...props} value={rule.action==='direct'?'direct':rule.endpointId} required
                  onChange={e=>setRule({...rule,action:e.target.value==='direct'?'direct':'endpoint',endpointId:e.target.value==='direct'?'':e.target.value})}>
                  <option value="">{t('pleaseSelect')}</option><option value="direct">{t('directConnection2')}</option>
                  {endpoints.map(p=><option key={p.id} value={p.id}>{p.name} · {p.scheme.toUpperCase()}</option>)}
                </select>}
              </FormField>
            </div>:<>            <label className="ruleCheckbox"><input id="rule-subdomains" type="checkbox" checked={rule.includeSubdomains}
              onChange={e=>{
                clearErrorKey('apRuleAlreadyExists');
                setRule({...rule,includeSubdomains:e.target.checked});
              }}/>{t('includeSubdomains')}</label>
            <fieldset className="ruleTargetChoices"><legend>{t('ruleWebsiteUse')}</legend>
              <label><input id="rule-target-endpoint" type="radio" name="settings-rule-target" value="endpoint"
                checked={rule.action==='endpoint'} onChange={()=>setRule({...rule,action:'endpoint'})}/>{t('specificProxy')}</label>
              <label><input id="rule-target-direct" type="radio" name="settings-rule-target" value="direct"
                checked={rule.action==='direct'} onChange={()=>setRule({...rule,action:'direct'})}/>{t('directConnection2')}</label>
            </fieldset>
            {rule.action==='endpoint' && <FormField id="rule-endpoint" label={t('specificProxy')}
              hint={!endpoints.length?t('ruleChooseProxyFirst'):undefined}>
              {controlProps=><select {...controlProps} required value={rule.endpointId} onChange={e=>setRule({...rule,endpointId:e.target.value})}>
                <option value="">{t('pleaseSelect')}</option>
                {endpoints.map(p=><option key={p.id} value={p.id}>{p.name} · {p.scheme.toUpperCase()}</option>)}
              </select>}
            </FormField>}
            </>}
            {ruleDomain&&<div className="ruleMatchPreview" aria-label={t('apRulePreview')}>
              <span>{t('apRulePreview')}</span><strong>{ruleDomain}{rule.includeSubdomains?t('subdomains'):''}</strong>
              <span>{t('ruleWebsiteUse')} <strong>{rule.action==='direct'?t('directConnection2'):
                endpoints.find(ep=>ep.id===rule.endpointId)?.name||t('ruleChooseProxyFirst')}</strong></span>
            </div>}
            <div className="ruleEditorPair">
              <FormField id="rule-priority" label={t('priority')} hint={t('rulePriorityHelp')}>
                {controlProps=><input {...controlProps} type="number" min="0" max="99999" required
                  value={rule.priority} onChange={e=>setRule({...rule,priority:e.target.value})}/>}
              </FormField>
              <label className="ruleCheckbox"><input id="rule-enabled" type="checkbox" checked={rule.enabled}
                onChange={e=>setRule({...rule,enabled:e.target.checked})}/>{t('apEnableRule')}</label>
            </div>
            {error&&<p id="settings-rule-error" className="notice error" role="alert">{error}</p>}
            <p className="hint ruleSaveNote">{t('apRuleSaveNote')}</p>
            </div>
            <div className="actions">
              <Button variant="primary" className="primary" disabled={busy || rule.action==='endpoint'&&!rule.endpointId}
                type="submit">{t('saveRule')}</Button>
              <Button type="button" disabled={busy} onClick={requestCloseRuleEditor}>{t('cancel')}</Button>
            </div>
              </fieldset>
              </form>
            </RuleEditorShell>}
          </div>
          {(!ruleEditorOpen||presentation==='management')&&<section className="rulesDefault" data-draft-scope="settings-default">
            <h2 id="default-route-title">{t(presentation==='management'?'pcDefaultRouteTitle':'whenNoRuleMatches')}</h2>
            <p className="hint" title={presentation==='management'?t('apDefaultRouteHelp'):undefined}>{t(presentation==='management'?'pcDefaultRouteHelp':'directByDefaultTrafficUsesAProxyOnlyWhen')}</p>
          <div className="defaultRouteControl">{presentation!=='management'&&<label htmlFor="default-route">{t('defaultRoute')}</label>}
            <select id="default-route" aria-labelledby="default-route-title" value={defaultAction==='direct'?'direct':defaultEndpointId}
              onChange={e=>{setDefaultSaved(false);setDefaultAction(e.target.value==='direct'?'direct':'endpoint');setDefaultEndpointId(e.target.value==='direct'?'':e.target.value);}}>
              <option value="direct">{presentation==='management'?t('directConnection2'):'DIRECT'}</option>{endpoints.map(p=><option key={p.id} value={p.id}>{p.name} · {p.scheme.toUpperCase()}</option>)}
            </select></div>
          <div className="actions"><Button disabled={busy || (defaultAction==='endpoint' && !defaultEndpointId)} onClick={async()=>{const revision=getEnvironment().getDraftRevision('settings-default');if(await act({type:'SET_DEFAULT',draftScope:'settings-default',target:defaultAction==='direct'?
            {action:'direct'}:{action:'endpoint',endpointId:defaultEndpointId}})){if(getEnvironment().setDraftDirty(false,'settings-default',revision))setDefaultSaved(true);}}}>{t('saveDefaultRoute')}</Button>
            {presentation!=='management'&&<small>{t('current')}{config.defaultTarget.action==='direct'?'DIRECT':endpoints.find(e=>e.id===config.defaultTarget.endpointId)?.name}</small>}</div>
            {defaultSaved&&<p role="status" className="r86Notice">{t('apDefaultSaved')}</p>}
          </section>}
          {(!ruleEditorOpen||presentation==='management')&&<section className="routeTester" aria-label={t('apTestRules')}>
            <form onSubmit={event=>{event.preventDefault();try{const result=explainRulesRoute(config,ruleTestInput);setRuleTestHost(result.host);setRuleTestError(false);}catch{setRuleTestHost(null);setRuleTestError(true);}}}>
              <FormField id="rule-test-domain" label={t('apTestRules')} error={ruleTestError?t('ruleWebsiteInvalid'):undefined}>
                {props=><input {...props} value={ruleTestInput} maxLength={2048} required placeholder="example.com" onChange={e=>{setRuleTestInput(e.target.value);setRuleTestHost(null);setRuleTestError(false);}}/>}
              </FormField><Button type="submit">{t('apCalculate')}</Button>
            </form>
            {ruleTest&&<div className="ruleTestResult" role="status">
              <strong>{ruleTest.target.action==='direct'?t('directConnection2'):endpoints.find(e=>e.id===ruleTest.target.endpointId)?.name}</strong>
              <span>{ruleTest.host} · {ruleTest.rule?ruleTest.rule.domain+' · '+t(ruleTest.rule.includeSubdomains?'apRuleSubdomainScope':'apRuleExactScope')+' · '+t('priority')+' '+ruleTest.rule.priority:t('whenNoRuleMatches')}</span>
            </div>}
            <p className="hint">{t('apRuleTestLocal')}</p>
            {presentation==='management'&&<div className="rulesModeHint">
              <span className="hint">{t('apRuleSaveNote')}</span>
              {config.rules.some(r=>r.enabled) && (activeMode!=='rules'||state.runtime.pendingChanges) &&
                <ConnectionButton syncing={syncing} type="button" disabled={operationBusy||routeBlocked||ruleEditorOpen} aria-busy={routeTarget?.mode==='rules'||undefined}
                  onClick={event=>void performRouteAction(event,()=>applyRoute({mode:'rules'}))}>
                  {t(routeTarget?.mode==='rules'?'connectionSwitchingShort':activeMode==='rules'?'connectionApplyChanges':'apSwitchToRulesMode')}
                </ConnectionButton>}
            </div>}
          </section>}
          {presentation==='management'&&<p className="hint">{t('pcRuleScopeHelp')}</p>}
        </div>}
        {tab==='subscriptions' && <SourcesPage presentation={presentation} config={config} configEtag={state.configEtag} runtime={state.runtime}
          busy={busy} act={act} setError={setError} setErrorKey={setErrorKey} navigate={navigate}
          useProfile={useProfile} syncing={syncing} routeBlocked={routeBlocked} routeTarget={routeTarget}
          route={parseSubscriptionRoute(locationHash)} navigateSubscription={navigateSubscription}
          quickEntry={parseSubscriptionRoute(locationHash).kind==='local'?'local':locationHash==='#/subscriptions/new'?'subscription':null}/>}
        {tab==='backup' && <div className="backupPage">
          <div className="backupGrid">
            <section className="backupCard backupImport" data-draft-scope="settings-backup">
              
              <h2>{t('backupImportTitle')}</h2>
              {presentation==='management'&&<p className="hint backupConsequence">{t('apBackupReplaceHelp')}</p>}
              <div className="backupInputGroup">
              <label htmlFor="import-data">{t('pasteJsonBackup')}</label>
              <textarea id="import-data" value={backup} disabled={busy} onChange={e=>{
                backupReadGeneration.current++;stageBackup(null);
                setBackup(e.target.value);setBackupPreview(null);
                setBackupImported(false);
                setError('');
              }} placeholder='{"schemaVersion":2,...}' spellCheck={false}/>
              </div>
              {presentation==='management'&&<div className="actions"><Button disabled={busy||Boolean(backup.trim())} onClick={()=>{
                backupReadGeneration.current++;stageBackup(null);setBackupPreview(null);setBackupImported(false);setError('');
                getEnvironment().setDraftDirty(true,'settings-backup');
                setBackup(JSON.stringify({schemaVersion:1,proxies:[{id:'example',name:'示例代理',protocol:'http',host:'192.0.2.10',port:8080}],rules:[],mode:'direct'},null,2));
              }}>{t('pcBackupExample')}</Button><Button variant="primary" className="primary" disabled={busy||!backup.trim()} onClick={previewBackup}>{t('pcParsePreview')}</Button></div>}
              {backupPreview&&<p className="notice" role="status">{t('pcBackupPreview',{version:backupPreview.version,proxies:backupPreview.proxies,rules:backupPreview.rules})}</p>}
              {(presentation!=='management'||backupPreview)&&<Button disabled={busy||!backup.trim()} onClick={()=>void importBackup()}>
                {t('validateAndImportStopManagingFirst')}
              </Button>}
              <details className="backupFileDetails"><summary>{t('backupChooseFile')}</summary>              <div className="backupInputGroup">
              <label htmlFor="backup-file">{t('backupChooseFile')}</label>
              <input id="backup-file" type="file" accept=".json,application/json" disabled={busy}
                aria-describedby="backup-file-hint" onChange={e=>{
                  // File selection is not a changed backup until validation and
                  // replacement review succeed. Avoid a later bubble revision.
                  e.stopPropagation();
                  const file=e.currentTarget.files?.[0];
                  e.currentTarget.value='';
                  if (file) void loadBackupFile(file);
                }}/>
              <p id="backup-file-hint" className="hint">{t('backupFileSizeHelp')}</p>
              {pendingBackup&&<div className="actions">
                <Button id="backup-replace-candidate" type="button" disabled={busy} onClick={()=>void acceptBackupCandidate()}>
                  {t('apConfirm')} · {t('backupChooseFile')}
                </Button>
                <Button type="button" disabled={busy} onClick={()=>stageBackup(null)}>{t('apKeepEditing')}</Button>
              </div>}
              </div>
</details>
              {backupImported&&<p role="status" className="backupSuccess">{t('backupImportSucceeded')}</p>}
            </section>
            <section className="backupCard backupExport">
              
              <h2>{t('backupExportTitle')}</h2>
              <p className="hint">{t('shareBackupsContainNonSecretSettingsOnlyExcludingPac')}</p>
              <Button variant={presentation==='management'?'secondary':'primary'} className={presentation==='management'?undefined:'primary'} onClick={()=>void exportConfig()}>{presentation==='management'&&<ProxyIcon name="import"/>}{t('exportShareableBackupV2NoPasswords')}</Button>
              {backupExported&&<p role="status" className="backupSuccess">{t('apBackupGenerated')}</p>}
              <div className="backupCompatibility"><h2>{t('pcCompatibility')}</h2><p className="hint">{t('aShareableBackupCannotFullyRestoreLocalPacScripts')}</p></div>
            </section>
          </div>
        </div>}
        {tab==='diagnostic' && <DiagnosticsPage presentation={presentation} state={state} busy={busy}
          onRefresh={refresh}
          onStop={() => act({type:'STOP'})} onProfiles={() => navigate('profiles')} />}
        {tab==='general' && <div className="generalPage">
          <section className="generalPreferences" aria-label={t('apNetworkRecovery')}>
            <h3>{t('apNetworkRecovery')}</h3>
            <p className="hint">{t('apRestoreSystemHelp')}</p>
            <div className="actions">
              {recoveryAction && routeLabel
                ? <Button type="button" disabled={busy} onClick={handleRouteAction}>{t(routeLabel)}</Button>
                : <Button type="button" disabled={busy || routeBlocked || (systemReleased && config.selection.mode==='system')}
                    onClick={()=>act({type:'SWITCH_ROUTE',selection:{mode:'system'},ifMatch:state.configEtag,ifRoute:state.runtime.routeVersion})}>{t('apRestoreSystem')}</Button>}
              <Button type="button" disabled={busy || !systemReleased || !hasSavedRoutes} onClick={clearRoutes}>{t('apClearRoutes')}</Button>
            </div>
            {systemReleased ? <p role="status" className="hint">{t('apSystemTroubleshooting')}</p>
              : <p className="hint">{t('apClearRoutesHelp')}</p>}
          </section>
          <div className="generalGrid">
            {presentation==='management'&&<div className="generalPreferences"><h3>{t('pcBasicPreferences')}</h3><p className="hint">{t('pcPreferenceScope')}</p><PcPreferences/><article className="record"><ProxyIcon name="shield"/><div><strong>{t('pcPrivacySecurity')}</strong><small>{t('settingsAreStoredLocallyInTheBrowserProxyPasswords')}</small></div><span className="subtleTag pcMaintained">{t('pcMaintained')}</span></article><article className="record"><ProxyIcon name="system"/><div><strong>{t('pcAppearance')}</strong><small>{t('pcAppearanceHelp')}</small></div><span className="subtleTag pcHostTheme">{t('pcHostTheme')}</span></article></div>}
            {presentation!=='management'&&<article className="record languageRecord"><div>
              <strong>{t('interfaceLanguage')}</strong>
              <small>{t('languageHelp')}</small>
            </div><label htmlFor="ui-locale" className="languageSelect">
              <select id="ui-locale" aria-label={t('interfaceLanguage')} value={preference} onChange={e => {
                void setPreference(e.target.value as UiLocalePreference).catch(() => setErrorKey('languageSettingFailure'));
              }}>
                <option value="auto">{t('autoBrowserLanguage')}</option>
                <option value="zh-CN">{t('simplifiedChinese')}</option>
                <option value="en">{t('englishLanguage')}</option>
                <option value="zh-TW">{t('traditionalChinese')}</option>
              </select>
            </label></article>}
            <details className="generalSecondary" open={presentation!=='management'}><summary>{t('apHeaderTitle')} · {t('apDataAndHelp')}</summary>
            <HeaderActionsEditor store={headerActionsStore} disabled={busy||Boolean(state?.runtime?.outcomeUnknown)}/>
            {presentation==='management'&&<h3 className="generalGroupHeading">{t('apDataAndHelp')}</h3>}
            <article className="record generalInfoCard"><div><strong>{t('freeThirdPartyProxyManagement')}</strong><small>{t('noSignUpPurchaseOrTopUpRequiredNo')}</small></div></article>
            <article className="record generalInfoCard"><div><strong>{t('privacyAndData')}</strong><small>{t('settingsAreStoredLocallyInTheBrowserProxyPasswords')}</small></div></article>
            <article className="record generalInfoCard"><div><strong>{t('helpAndFeedback')}</strong><small>{t('theRepositoryIsPrivateAPublicCommunityIsNot')}</small></div>
              <a href="https://github.com/shopable-ai/ai-proxy" target="_blank" rel="noreferrer">{t('projectRepository')}</a></article></details>
          </div>
          <p className="hint">{t('thisExtensionDoesNotGuaranteeProxyCoverageForDns')}</p>
        </div>}
        {tab==='official' && <OfficialServicePage presentation={presentation} onBack={()=>navigate('profiles')}
          chromeApplied={state.runtime.applied} />}
      </section>
    </div>
    {editorOpen && <ProxyEditor endpoint={editingEndpoint} openingEtag={proxyOpeningEtag} onClose={closeEditor}/>}
  </main>;
}

