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

  test('keepOrder submits enabled values in selection order', async ({ page }) => {
    await page.evaluate(() => {
      const form = document.createElement('form')
      form.innerHTML = `
        <input type="hidden" name="items" value="">
        <select name="items" multiple>
          <optgroup label="First"><option>A</option><option>B</option></optgroup>
          <option>C</option>
        </select>`
      document.body.append(form)
      const select = form.querySelector('select')!
      const slim = new (window as any).SlimSelect({ select, settings: { keepOrder: true } })
      slim.setSelected(['B', 'C', 'A'])
    })
    const select = page.locator('select[name=items]')
    const values = () => select.evaluate((el: HTMLSelectElement) => new FormData(el.form!).getAll('items'))
    expect(await values()).toEqual(['', 'B', 'C', 'A'])
    await select.evaluate((el: HTMLSelectElement) => (el.options[1].disabled = true))
    expect(await values()).toEqual(['', 'C', 'A'])
    await select.evaluate((el: any) => el.slim.destroy())
    expect(await values()).toEqual(['', 'A', 'C'])
  })

  test('keepOrder leaves other form fields in place', async ({ page }) => {
    const entries = await page.evaluate(() => {
      const form = document.createElement('form')
      form.innerHTML = `
        <input name="rows[][name]" value="a">
        <select name="rows[][tags][]" multiple><option>1</option><option>2</option></select>
        <input name="rows[][name]" value="b">
        <input name="rows[][tags][]" value="3">`
      document.body.append(form)
      const select = form.querySelector('select')!
      const slim = new (window as any).SlimSelect({ select, settings: { keepOrder: true } })
      slim.setSelected(['2', '1'])
      return Array.from(new FormData(form), ([name, value]) => `${name}=${value}`)
    })
    expect(entries).toEqual([
      'rows[][name]=a',
      'rows[][tags][]=2',
      'rows[][tags][]=1',
      'rows[][name]=b',
      'rows[][tags][]=3'
    ])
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
