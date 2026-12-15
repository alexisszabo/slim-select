import { test, expect } from '@playwright/test'
import { content, getSelected, gotoFixture, main, openContent, openSelect, option } from './helpers'

test.describe('multi select', () => {
  test.beforeEach(async ({ page }) => {
    await gotoFixture(page)
  })

  test('selects multiple values with modifier clicks', async ({ page }) => {
    await openSelect(page, 'multi')
    await option(page, 'multi', 'Red').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Blue').click({ modifiers: ['ControlOrMeta'] })

    expect(await getSelected(page, 'multi')).toEqual(expect.arrayContaining(['red', 'blue']))
    await expect(main(page, 'multi').locator('.ss-value')).toHaveCount(2)
  })

  test('keepOrder submits the chip order without rearranging the catalog', async ({ page }) => {
    await page.evaluate(() => {
      const form = document.createElement('form')
      form.id = 'ordered-form'
      form.innerHTML = `
        <input type="hidden" name="items[]" value="">
        <select name="items[]" multiple>
          <optgroup label="First"><option>A</option><option>B</option></optgroup>
          <option>C</option>
        </select>`
      document.body.prepend(form)
      const SlimSelect = (window as any).e2e.instances.multi.constructor
      new SlimSelect({
        select: form.querySelector('select'),
        settings: { keepOrder: true, closeOnSelect: false }
      })
    })
    const form = page.locator('#ordered-form')
    const values = () => form.evaluate((el: HTMLFormElement) => new FormData(el).getAll('items[]'))
    await form.locator('.ss-main').click()
    for (const text of ['C', 'A', 'B']) {
      await page.locator('.ss-content.ss-open').getByText(text, { exact: true }).click()
    }
    await expect(form.locator('.ss-value-text')).toHaveText(['C', 'A', 'B'])
    expect(await values()).toEqual(['', 'C', 'A', 'B'])
    const select = form.locator('select')
    await select.evaluate((el: any) => el.slim.setSelected(['B', 'C', 'A']))
    await expect(form.locator('.ss-value-text')).toHaveText(['B', 'C', 'A'])
    expect(await values()).toEqual(['', 'B', 'C', 'A'])
    await expect(select.locator('option')).toHaveText(['A', 'B', 'C'])
    await select
      .locator('option')
      .nth(1)
      .evaluate((el: HTMLOptionElement) => (el.disabled = true))
    expect(await values()).toEqual(['', 'C', 'A'])
    await select
      .locator('option')
      .nth(1)
      .evaluate((el: HTMLOptionElement) => (el.disabled = false))
    await select.evaluate((el: any) => el.slim.destroy())
    expect(await values()).toEqual(['', 'A', 'B', 'C'])
  })

  test('stays open when closeOnSelect is false', async ({ page }) => {
    await openSelect(page, 'multi')
    await option(page, 'multi', 'Green').click()
    await expect(openContent(page, 'multi')).toBeVisible()
  })

  test('toggles option off with modifier click', async ({ page }) => {
    await openSelect(page, 'multi')
    await option(page, 'multi', 'Yellow').click({ modifiers: ['ControlOrMeta'] })
    expect(await getSelected(page, 'multi')).toContain('yellow')

    await option(page, 'multi', 'Yellow').click({ modifiers: ['ControlOrMeta'] })
    expect(await getSelected(page, 'multi')).not.toContain('yellow')
  })

  test('syncs multiple native selected options', async ({ page }) => {
    await openSelect(page, 'multi')
    await option(page, 'multi', 'Red').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Green').click({ modifiers: ['ControlOrMeta'] })

    const selectedValues = await page.evaluate(() => {
      const select = (window as any).e2e.selects.multi as HTMLSelectElement
      return Array.from(select.selectedOptions).map((o) => o.value)
    })
    expect(selectedValues).toEqual(expect.arrayContaining(['red', 'green']))
  })

  test('ArrowLeft on empty search highlights last selected value', async ({ page }) => {
    await openSelect(page, 'multi')
    await option(page, 'multi', 'Red').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Green').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Blue').click({ modifiers: ['ControlOrMeta'] })

    await content(page, 'multi').locator('.ss-search input').fill('')
    await content(page, 'multi').locator('.ss-search input').focus()
    await page.keyboard.press('ArrowLeft')

    await expect(main(page, 'multi').locator('.ss-value.ss-highlighted .ss-value-text')).toHaveText('Blue')
  })

  test('Backspace on an empty search highlights before removing', async ({ page }) => {
    await openSelect(page, 'multi')
    await option(page, 'multi', 'Red').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Green').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Blue').click({ modifiers: ['ControlOrMeta'] })

    await content(page, 'multi').locator('.ss-search input').fill('')
    await content(page, 'multi').locator('.ss-search input').focus()
    await page.keyboard.press('Backspace')

    expect(await getSelected(page, 'multi')).toEqual(['red', 'green', 'blue'])
    await expect(main(page, 'multi').locator('.ss-value.ss-highlighted .ss-value-text')).toHaveText('Blue')

    await page.keyboard.press('Backspace')

    expect(await getSelected(page, 'multi')).toEqual(['red', 'green'])
    await expect(main(page, 'multi').locator('.ss-value.ss-highlighted .ss-value-text')).toHaveText('Green')
  })

  test('Backspace removes highlighted selected value', async ({ page }) => {
    await openSelect(page, 'multi')
    await option(page, 'multi', 'Red').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Green').click({ modifiers: ['ControlOrMeta'] })
    await option(page, 'multi', 'Blue').click({ modifiers: ['ControlOrMeta'] })

    await content(page, 'multi').locator('.ss-search input').fill('')
    await content(page, 'multi').locator('.ss-search input').focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Backspace')

    expect(await getSelected(page, 'multi')).toEqual(['red', 'green'])
    await expect(main(page, 'multi').locator('.ss-value.ss-highlighted .ss-value-text')).toHaveText('Green')
  })
})
