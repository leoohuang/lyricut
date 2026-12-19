const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
async function test() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(pathToFileURL('Lyricut.html').href)
    await page.waitForSelector('.verse.active')
    assert.equal(await page.locator('#motion').inputValue(), 'Rhythm 自动分镜')
    assert.equal(await page.locator('#clips div').count(), 10)
    await page.selectOption('#ratio','9:16')
    assert.equal(await page.locator('#screen').evaluate(c => c.height > c.width), true)
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
}
test().catch(error => { console.error(error); process.exitCode = 1 })
