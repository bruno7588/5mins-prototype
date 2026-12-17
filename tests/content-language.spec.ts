import { expect, test, type Page } from '@playwright/test'

/* DES-383: learners choose their content language; admins preview a course in it. */

const KEY = '5mins-content-language-v2'

type Switches = { enabled?: boolean; askInOnboarding?: boolean; learnerLanguage?: string; failNextTranslation?: boolean }

/** Set the tenant switches one time, then open the route. */
async function open(page: Page, route: string, switches: Switches = {}) {
  const state = { enabled: true, askInOnboarding: false, learnerLanguage: 'en', failNextTranslation: false, ...switches }
  await page.goto('/workspace')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(state)])
  await page.goto(route)
}

const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), KEY)

/** The admin preview reads its title from router state, so open it as the Preview button does. */
async function openAdminPreview(page: Page) {
  await page.evaluate(() => {
    history.pushState({ usr: { adminPreview: { title: 'Food Safety Basics' } }, key: 'e2e' }, '', '/courses/admin-preview')
    window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }))
  })
  await expect(page.locator('.pcd-preview-banner')).toBeVisible()
}

async function selectPreviewLanguage(page: Page, scope: string, name: string) {
  await page.locator(`${scope} .pvl-dropdown button`).click()
  await page.getByRole('option', { name: new RegExp(name) }).click()
}

test.describe('account menu (web)', () => {
  test('the item is hidden when the tenant has no content languages', async ({ page }) => {
    await open(page, '/workspace', { enabled: false })
    await page.getByRole('button', { name: 'Account menu' }).click()
    await expect(page.getByRole('menuitem', { name: 'Edit Profile' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /Content Language/ })).toHaveCount(0)
  })

  test('Save changes the language and shows the toast', async ({ page }) => {
    await open(page, '/workspace')
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: /Content Language/ }).click()
    const modal = page.locator('.clm')
    await expect(modal.locator('.confirm-modal-title')).toHaveText('Content language')
    await expect(modal.getByRole('radio', { name: /English/ })).toBeChecked()
    await modal.locator('.lang-list__row', { hasText: 'Español' }).click()
    await modal.getByRole('button', { name: 'Save' }).click()
    await expect(modal).toHaveCount(0)
    await expect(page.getByText('Language changed to Español')).toBeVisible()
    await page.getByRole('button', { name: 'Account menu' }).click()
    await expect(page.getByRole('menuitem', { name: /Content Language/ })).toContainText('Español')
  })

  for (const way of ['Cancel', 'Escape'] as const) {
    test(`${way} closes the modal with no change`, async ({ page }) => {
      await open(page, '/workspace')
      await page.getByRole('button', { name: 'Account menu' }).click()
      await page.getByRole('menuitem', { name: /Content Language/ }).click()
      const modal = page.locator('.clm')
      await modal.locator('.lang-list__row', { hasText: 'Polski' }).click()
      if (way === 'Cancel') await modal.getByRole('button', { name: 'Cancel' }).click()
      else await page.keyboard.press('Escape')
      await expect(modal).toHaveCount(0)
      expect((await stored(page)).learnerLanguage).toBe('en')
    })
  }

  test('keyboard: arrow keys move the selection and Save is reachable', async ({ page }) => {
    await open(page, '/workspace')
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: /Content Language/ }).click()
    const modal = page.locator('.clm')
    await modal.getByRole('radio', { name: /English/ }).focus()
    await page.keyboard.press('ArrowDown')
    await expect(modal.getByRole('radio', { name: /Français/ })).toBeChecked()
    await modal.getByRole('button', { name: 'Save' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('Language changed to Français')).toBeVisible()
  })

  test('dark mode shows the modal', async ({ page }) => {
    await open(page, '/workspace')
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: /Content Language/ }).click()
    await expect(page.locator('.clm').getByRole('button', { name: 'Save' })).toBeVisible()
  })
})

test.describe('More menu (under 600px)', () => {
  test.use({ viewport: { width: 375, height: 667 } })

  test('the modal and the toast stay inside the viewport', async ({ page }) => {
    await open(page, '/workspace')
    await page.locator('.lmn-more > .lmn-tab').click()
    const items = page.locator('.lmn-more__menu .profile-menu__item')
    const texts = await items.allTextContents()
    const at = texts.findIndex((t) => t.includes('Content Language'))
    expect(at).toBeGreaterThan(-1)
    expect(texts[at + 1]).toContain('Dark Mode')
    await items.nth(at).click()
    const modal = page.locator('.clm')
    await modal.locator('.lang-list__row', { hasText: 'Português' }).click()
    const save = modal.getByRole('button', { name: 'Save' })
    await expect(save).toBeInViewport()
    await save.click()
    const toast = page.getByText('Language changed to Português')
    await expect(toast).toBeInViewport()
  })
})

test.describe('onboarding (web)', () => {
  test('five steps when the tenant does not ask for the language', async ({ page }) => {
    await open(page, '/onboarding', { askInOnboarding: false })
    await expect(page.locator('.onboarding__dot')).toHaveCount(5)
  })

  test('six steps when the tenant asks for the language', async ({ page }) => {
    await open(page, '/onboarding', { askInOnboarding: true })
    await expect(page.locator('.onboarding__dot')).toHaveCount(6)
  })
})

test.describe('course preview (Admin)', () => {
  test('a translated language shows at once and the report line shows', async ({ page }) => {
    await open(page, '/workspace', { learnerLanguage: 'es' })
    await openAdminPreview(page)
    await selectPreviewLanguage(page, '.pcd-preview-banner', 'Français')
    const banner = page.locator('.pcd-preview-banner')
    await expect(banner).toContainText('To report a translation problem, contact 5Mins support.')
    await expect(banner).not.toContainText('is in progress')
    expect((await stored(page)).learnerLanguage).toBe('es')
  })

  test('a new translation shows the notice, then the ready toast', async ({ page }) => {
    await open(page, '/workspace')
    await openAdminPreview(page)
    await selectPreviewLanguage(page, '.pcd-preview-banner', 'Polski')
    const banner = page.locator('.pcd-preview-banner')
    await expect(banner).toContainText('The translation into Polski is in progress.')
    await expect(page.getByText('The Polski translation is ready')).toBeVisible({ timeout: 6000 })
    await expect(banner).not.toContainText('is in progress')
  })

  test('a failed translation goes back to the earlier language; Try Again starts it again', async ({ page }) => {
    await open(page, '/workspace', { failNextTranslation: true })
    await openAdminPreview(page)
    await selectPreviewLanguage(page, '.pcd-preview-banner', 'Polski')
    const banner = page.locator('.pcd-preview-banner')
    await expect(banner).toContainText('The preview did not change to Polski', { timeout: 6000 })
    await expect(banner).toContainText('The preview is still in English.')
    await expect(banner.locator('.pvl-dropdown button')).toContainText('English')
    await banner.getByRole('button', { name: 'Try Again' }).click()
    await expect(banner).toContainText('The translation into Polski is in progress.')
    await expect(page.getByText('The Polski translation is ready')).toBeVisible({ timeout: 6000 })
    await expect(banner.locator('.pvl-dropdown button')).toContainText('Polski')
  })

  test('the player keeps the preview language and the subtitles menu changes one lesson', async ({ page }) => {
    await open(page, '/workspace')
    await openAdminPreview(page)
    await selectPreviewLanguage(page, '.pcd-preview-banner', 'Français')
    await page.locator('.pcd-lesson--openable', { hasText: 'Why Innovation Starts with Leadership' }).click()
    await expect(page.locator('.cf-previewbar .pvl-dropdown button')).toContainText('Français')
    const caption = page.locator('.cf-caption')
    await expect(caption).toHaveText('Dans cette leçon, vous apprendrez les étapes clés.')

    const more = page.getByRole('button', { name: 'More' })
    await more.click()
    await page.locator('.cf-subs__menu button').first().click()
    await page.getByRole('menuitemradio', { name: 'Español' }).click()
    await expect(caption).not.toHaveText('Dans cette leçon, vous apprendrez les étapes clés.')
    await expect(page.locator('.cf-previewbar .pvl-dropdown button')).toContainText('Français')

    // Open the next lesson from the course outline (Next opens the lesson quiz first).
    const nextLesson = page.locator('.cf-panel li button', { hasText: 'The Mindset of Innovative Leaders' })
    await page.getByRole('button', { name: 'Course outline' }).click()
    await nextLesson.click()
    await expect(caption).toHaveText('Dans cette leçon, vous apprendrez les étapes clés.')

    await more.click()
    await page.locator('.cf-subs__menu button').first().click()
    await page.getByRole('menuitemradio', { name: 'Off' }).click()
    await expect(caption).toHaveCount(0)
  })
})

test.describe('Content tab', () => {
  test('lists the tenant languages with no control', async ({ page }) => {
    await open(page, '/account?tab=content-access')
    const section = page.getByRole('tabpanel').or(page.locator('main')).last()
    await expect(section).toContainText('Original')
    await expect(section).toContainText('French')
    await expect(section).toContainText('To add a language, contact 5Mins support.')
  })

  test('shows the card only when the tenant has no content languages', async ({ page }) => {
    await open(page, '/account?tab=content-access', { enabled: false })
    await expect(page.getByText('Allow content download')).toBeVisible()
    await expect(page.getByText('Content languages')).toHaveCount(0)
  })
})

test.describe('app', () => {
  test('a tap saves the language and the row shows it', async ({ page }) => {
    await open(page, '/mobile')
    await page.getByRole('button', { name: /My Learning/ }).first().click()
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.locator('.m-acct__row--button', { hasText: 'Content Language' }).click()
    await page.locator('.m-radiolist').getByText('Português').click()
    await expect(page.getByText('Language changed to Português')).toBeVisible()
    expect((await stored(page)).learnerLanguage).toBe('pt')
  })

  test('onboarding asks for the language only when the tenant asks', async ({ page }) => {
    await open(page, '/mobile?onboarding=1', { askInOnboarding: true })
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByText('Content language').first()).toBeVisible()
  })
})
