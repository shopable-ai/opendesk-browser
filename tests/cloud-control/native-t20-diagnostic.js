async function main() {
  return await page.locator('script[data-opendesk-proof]').getAttribute('data-opendesk-proof');
}
