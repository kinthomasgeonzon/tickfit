# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.ts >> TickFit auth >> AC-6: session should persist across a full page reload
- Location: e2e\auth.spec.ts:86:8

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: 'Log out' })
Expected: visible
Timeout: 3000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 3000ms
  - waiting for getByRole('button', { name: 'Log out' })

```

```yaml
- main:
  - text: 🏃 TickFit Move a little, often.
  - heading "Create your account" [level=1]
  - paragraph: Save your streak and pick it back up on any device.
  - button "Sign up"
  - button "Log in"
  - text: Email
  - textbox "Email":
    - /placeholder: you@example.com
  - text: Password
  - textbox "Password":
    - /placeholder: ••••••••
  - button "Show"
  - paragraph: At least 8 characters, with a letter and a number.
  - text: Confirm password
  - textbox "Confirm password":
    - /placeholder: ••••••••
  - button "Create account"
  - paragraph:
    - text: Already have an account?
    - button "Log in"
```

# Test source

```ts
  1   | // E2E: TickFit auth flow against the real app (Vite + BFF + SQLite).
  2   | // AIDD Phase 4 · Step 2 — drives the browser through the spec's auth acceptance
  3   | // criteria: register (AC-1), client password policy (AC-2), duplicate email (AC-3),
  4   | // invalid login (AC-4), and logout returning to the gate (AC-9).
  5   | import { test, expect, type Page } from '@playwright/test';
  6   | 
  7   | // Unique email per run so re-runs don't collide on the shared dev DB.
  8   | const stamp = Date.now();
  9   | let seq = 0;
  10  | const freshEmail = () => `kin+e2e-${stamp}-${seq++}@example.com`;
  11  | const GOOD_PASSWORD = 'Move1234';
  12  | 
  13  | async function fillCredentials(page: Page, email: string, password: string, confirm = password) {
  14  |   await page.fill('#email', email);
  15  |   await page.fill('#password', password);
  16  |   if (await page.locator('#confirm').isVisible()) {
  17  |     await page.fill('#confirm', confirm);
  18  |   }
  19  | }
  20  | 
  21  | test.describe('TickFit auth', () => {
  22  |   test('AC-1: a visitor can register and lands in the app hub', async ({ page }) => {
  23  |     await page.goto('/');
  24  |     await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  25  | 
  26  |     await fillCredentials(page, freshEmail(), GOOD_PASSWORD);
  27  |     await page.getByRole('button', { name: 'Create account' }).click();
  28  | 
  29  |     // Routed into the hub: greeting + logout + progress ring.
  30  |     await expect(page.getByText(/Hi, .* 👋/)).toBeVisible();
  31  |     await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  32  |     await expect(page.getByText('0/6')).toBeVisible();
  33  |   });
  34  | 
  35  |   test('AC-2: weak password is blocked client-side with an inline policy message', async ({ page }) => {
  36  |     await page.goto('/');
  37  |     await fillCredentials(page, freshEmail(), 'move'); // too short, no number
  38  |     await page.getByRole('button', { name: 'Create account' }).click();
  39  | 
  40  |     // Stays on the form; an inline error appears; no hub.
  41  |     await expect(page.locator('.field .error').first()).toBeVisible();
  42  |     await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0);
  43  |   });
  44  | 
  45  |   test('AC-3: registering an existing email shows a specific duplicate message', async ({ page }) => {
  46  |     const email = freshEmail();
  47  | 
  48  |     // First registration succeeds and lands in the hub.
  49  |     await page.goto('/');
  50  |     await fillCredentials(page, email, GOOD_PASSWORD);
  51  |     await page.getByRole('button', { name: 'Create account' }).click();
  52  |     await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  53  | 
  54  |     // Second registration with the same email is rejected.
  55  |     await page.goto('/');
  56  |     await fillCredentials(page, email, GOOD_PASSWORD);
  57  |     await page.getByRole('button', { name: 'Create account' }).click();
  58  |     await expect(page.getByText(/already registered/i)).toBeVisible();
  59  |   });
  60  | 
  61  |   test('AC-4: invalid login credentials show the incorrect-credentials message', async ({ page }) => {
  62  |     await page.goto('/');
  63  |     await page.locator('.tabs button', { hasText: 'Log in' }).click(); // switch to login tab
  64  |     await fillCredentials(page, freshEmail(), GOOD_PASSWORD); // unknown account
  65  |     await page.locator('button.btn').click(); // submit
  66  | 
  67  |     await expect(page.getByText(/incorrect/i)).toBeVisible();
  68  |   });
  69  | 
  70  |   test('AC-11: the register response never leaks the password or its hash', async ({ page }) => {
  71  |     await page.goto('/');
  72  |     const responsePromise = page.waitForResponse(
  73  |       (r) => r.url().includes('/api/auth/register') && r.request().method() === 'POST',
  74  |     );
  75  |     await fillCredentials(page, freshEmail(), GOOD_PASSWORD);
  76  |     await page.getByRole('button', { name: 'Create account' }).click();
  77  | 
  78  |     const body = JSON.stringify(await (await responsePromise).json());
  79  |     expect(body).not.toContain(GOOD_PASSWORD); // raw password absent
  80  |     expect(body).not.toMatch(/passwordHash|"hash"/i); // hash absent
  81  |   });
  82  | 
  83  |   // AC-6 (stay logged in across reload) is NOT implemented: app.tsx holds the access
  84  |   // token in memory only (no persistence / refresh-on-boot), so a reload logs the user
  85  |   // out. Marked test.fail so the suite tracks this gap and flags us if it ever changes.
  86  |   test.fail('AC-6: session should persist across a full page reload', async ({ page }) => {
  87  |     await page.goto('/');
  88  |     await fillCredentials(page, freshEmail(), GOOD_PASSWORD);
  89  |     await page.getByRole('button', { name: 'Create account' }).click();
  90  |     await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  91  | 
  92  |     await page.reload();
  93  |     // Expected by the spec, but currently fails — token was only in memory.
> 94  |     await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible({ timeout: 3000 });
      |                                                                 ^ Error: expect(locator).toBeVisible() failed
  95  |   });
  96  | 
  97  |   test('AC-9: logout returns to the auth gate and can log back in', async ({ page }) => {
  98  |     const email = freshEmail();
  99  | 
  100 |     // Register → hub.
  101 |     await page.goto('/');
  102 |     await fillCredentials(page, email, GOOD_PASSWORD);
  103 |     await page.getByRole('button', { name: 'Create account' }).click();
  104 |     await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  105 | 
  106 |     // Logout → back to the gate with a notice.
  107 |     await page.getByRole('button', { name: 'Log out' }).click();
  108 |     await expect(page.getByText(/logged out/i)).toBeVisible();
  109 |     await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0);
  110 | 
  111 |     // Log back in with the same credentials.
  112 |     await page.locator('.tabs button', { hasText: 'Log in' }).click();
  113 |     await fillCredentials(page, email, GOOD_PASSWORD);
  114 |     await page.locator('button.btn').click();
  115 |     await expect(page.getByText(/Hi, .* 👋/)).toBeVisible();
  116 |   });
  117 | });
  118 | 
```