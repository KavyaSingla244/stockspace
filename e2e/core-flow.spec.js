import { test, expect } from '@playwright/test';

// The main path through the app, against the emulators with the real
// security rules: an admin signs up (founding an org), adds a product,
// records a sale, sees it in the audit log, and invites a manager who
// joins the same org through the invite link.

const run = Date.now();
const admin = { name: 'Asha Admin', email: `admin-${run}@example.com`, org: `Asha Stores ${run}` };
const manager = { name: 'Manoj Manager', email: `manager-${run}@example.com` };
const PASSWORD = 'correct-horse-battery';

async function signUp(page, { name, email, org }) {
  await page.getByLabel('Your name').fill(name);
  if (org) await page.getByLabel('Business name').fill(org);
  const emailBox = page.getByLabel('Email address');
  // An invite pre-fills the email and locks it.
  if (await emailBox.isEditable()) await emailBox.fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: /Create Free Account/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function signOut(page) {
  await page.evaluate(async () => {
    // Clear Firebase's persisted session so the next sign-up starts fresh.
    const dbs = await indexedDB.databases();
    await Promise.all(dbs.map(d => new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = r; })));
    localStorage.clear();
  });
}

test('admin onboards, records a sale, and invites a manager', async ({ page }) => {
  const consoleErrors = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });

  // 1. Sign up founds a new organisation.
  await page.goto('/signup');
  await signUp(page, admin);

  // 2. Add a product.
  await page.goto('/stock');
  await page.getByRole('button', { name: '+ Add Product' }).click();
  await page.getByLabel('Product Name').fill('Blue Pen');
  await page.getByLabel('Group / Category').fill('Stationery');
  await page.getByLabel('Current Stock').fill('40');
  await page.getByLabel('MOQ (min. order quantity)').fill('10');
  await page.getByRole('button', { name: 'Add Product', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Blue Pen' })).toBeVisible();

  // 3. Record a sale of 7 (the rules require a matching audit entry).
  await page.getByRole('button', { name: 'Sale', exact: true }).click();
  const qty = page.getByLabel('Quantity for Blue Pen');
  await qty.fill('7');
  await qty.press('Enter');
  await expect(page.getByRole('cell', { name: '33', exact: true })).toBeVisible();

  // 4. The audit log shows the sale with old and new stock.
  await page.goto('/log');
  const saleRow = page.getByRole('row').filter({ hasText: 'Blue Pen' }).filter({ hasText: 'Sale' });
  await expect(saleRow).toContainText('40');
  await expect(saleRow).toContainText('33');

  // 5. Invite a manager and copy the link.
  await page.goto('/users');
  await page.getByRole('button', { name: '+ Invite User' }).click();
  await page.getByLabel('Invitee email').fill(manager.email);
  await page.getByLabel('Invitee role').selectOption('manager');
  await page.getByRole('button', { name: 'Create Invite Link' }).click();
  const link = await page.getByLabel('Invite link').inputValue();
  expect(link).toContain('/signup?invite=');

  // 6. The manager accepts the invite and lands in the same org.
  await signOut(page);
  await page.goto(new URL(link).pathname + new URL(link).search);
  await expect(page.getByText('Join your team')).toBeVisible();
  await expect(page.getByLabel('Email address')).toHaveValue(manager.email);
  await signUp(page, manager);
  await page.goto('/stock');
  await expect(page.getByRole('cell', { name: 'Blue Pen' })).toBeVisible();

  // 7. The invite was single-use.
  await signOut(page);
  await page.goto(new URL(link).pathname + new URL(link).search);
  await expect(page.getByText(/invalid or has already been used/)).toBeVisible();

  expect(consoleErrors.filter(e => !/favicon|Download the React DevTools/.test(e))).toEqual([]);
});
