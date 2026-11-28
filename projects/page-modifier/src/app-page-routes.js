// Display route only. The Host owns installation identity and navigation.
export function acceptAppPage(page) {
  return page?.view === 'rules' && !Object.hasOwn(page, 'section') ? page : null;
}
