import {completionCounter} from './document-handlers.js';
import {declaredDocumentSubscription, isReviewFact} from './document-command.js';
import {admitsInstalledSidebarTool, requireCompleteInstalledSidebarTools, sameSidebarToolPackage} from '../ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_STORE, sidebarToolPackageHash} from '../ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE, TOOL_CLEANUP_STORE, TOOL_REVOCATION_EPOCHS_STORE,
  requirePendingToolCleanups} from '../ui/sidebar-tools/lifecycle.js';

// Worker only. The reviewed source binds the complete installed declaration.
// Never consult mutable tool data, catalog metadata or page-supplied routes.
export async function readDocumentSubscriptions(api) {
  const saved = await api.storage.local.get([SIDEBAR_TOOL_STORE, SIDEBAR_TOOL_ENABLE_STORE,
    TOOL_CLEANUP_STORE, TOOL_REVOCATION_EPOCHS_STORE]);
  const installed = saved[SIDEBAR_TOOL_STORE];
  const epochs = saved[TOOL_REVOCATION_EPOCHS_STORE];
  const pending = requirePendingToolCleanups(saved[TOOL_CLEANUP_STORE]);
  const registrations = [];
  for (const tool of requireCompleteInstalledSidebarTools(installed)) {
    const {id} = tool;
    const generation = epochs?.[id];
    let declaration = declaredDocumentSubscription(tool);
    // The original reviewed package predates explicit document actions.
    if (!declaration && tool.initialData?.documentFact && sameSidebarToolPackage(tool, completionCounter.tool))
      declaration = {subscriptionId: completionCounter.subscriptionId, subscription: completionCounter.subscription};
    if (!declaration) continue;
    if (typeof generation !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(generation) ||
        Object.hasOwn(pending, id) || !admitsInstalledSidebarTool({tool,
          installed, epochs, expectedEpoch: generation, enableRecords: saved[SIDEBAR_TOOL_ENABLE_STORE]})) continue;
    const registration = {consumerId: id, enabled: true, revision: 1, installationId: api.runtime.id + ':' + id,
      generation, ...declaration};
    if (isReviewFact(declaration.subscription)) {
      // Pin the entire installed sandbox, independently of its mutable counter data.
      try { registration.packageHash = await sidebarToolPackageHash(tool); }
      catch { continue; } // An unverifiable observer cannot block the command or its peers.
    }
    registrations.push(registration);
  }
  return registrations;
}

export async function readDocumentFactSubscriptions(api) {
  return (await readDocumentSubscriptions(api)).filter(row => row.subscription.kind === 'fact');
}
