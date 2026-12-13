// Only the Gate owns transactions and admission. A check can advance the
// original ledger watermark, never grant authority to the frozen command.
export const coverageKey='web-task-coverage:webflow';
export const checkTag='web-task-coverage-check';

export function reviewInvocationCoverage({entries,coverage,keys,indexed,invocationKeys,budget,staleLedger}){
  const [candidateKey,turnKey]=keys;
  const checks=entries.filter(entry=>entry?.tag===checkTag);
  const owners=entries.filter(entry=>entry?.tag==='web-task-request'&&entry.invocation);
  if((coverage?.count??0)!==owners.length||(coverage?.checks??0)!==checks.length||
    (coverage&&coverage.tag!=='web-task-coverage'))throw staleLedger();

  const prior=checks.find(check=>check.candidateKey===candidateKey||check.turnKey===turnKey);
  // Indexed hits go through the original exact-owner replay checks.
  if(!prior&&(indexed||owners.length<=budget))return null;
  if(prior&&(prior.candidateKey!==candidateKey||prior.turnKey!==turnKey||prior.state!=='pending'))
    throw staleLedger();

  // The original invocation set is append-only. Pre-revision ledgers have
  // one generation per original, including completed and revoked requests.
  const revision=coverage.revision??coverage.count;
  if(!Number.isSafeInteger(revision)||revision<coverage.count)throw staleLedger();
  if(prior&&(!Number.isSafeInteger(prior.revision)||prior.revision>revision||
    !Number.isSafeInteger(prior.rechecks)||prior.rechecks<0))throw staleLedger();
  const changed=prior&&prior.revision!==revision;
  const start=prior&&!changed?prior.scanned:0;
  if(!Number.isSafeInteger(start)||start<0||start>=owners.length)throw staleLedger();
  let scanned=start;
  let state='pending';
  // tx.all has stable primary-key order within one ledger revision.
  const end=Math.min(owners.length,start+budget);
  while(scanned<end){
    const [candidate,turn]=invocationKeys(owners[scanned++]);
    if(candidate===candidateKey||turn===turnKey){
      state='conflict';
      break;
    }
  }
  if(state==='pending'&&scanned===owners.length)state='verified';
  return {tag:checkTag,candidateKey,turnKey,state,revision,scanned,
    rechecks:(prior?.rechecks??0)+(changed?1:0)};
}
