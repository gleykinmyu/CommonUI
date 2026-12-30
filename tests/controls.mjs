import assert from 'node:assert/strict';

export async function checkControls(page) {
  const role = (type, name) => page.getByRole(type, { name, exact: true });
  const button = name => role('button', name);
  const focused = locator => locator.evaluate(el => document.activeElement === el);
  const first = role('tab', 'First');
  const third = role('tab', 'Third');
  await first.focus();
  for (const [key, target] of [
    ['ArrowRight', third], ['ArrowRight', first], ['ArrowLeft', third],
    ['Home', first], ['End', third]
  ]) {
    await page.keyboard.press(key);
    assert(await focused(target));
    assert.equal(await target.getAttribute('aria-selected'), 'true');
    assert.equal(await page.getByRole('tabpanel').count(), 1);
    assert.equal(await page.getByRole('tabpanel').getAttribute('aria-labelledby'),
      await target.getAttribute('id'));
  }

  const toggle = role('switch', 'Allow edits');
  const select = role('combobox', 'Mode');
  await toggle.focus();
  await page.keyboard.press('Space');
  assert(await select.isDisabled());
  await toggle.click();
  assert(await select.isEnabled());
  const count = role('spinbutton', 'Count');
  const last = () => page.locator('#last').textContent();
  for (const raw of ['5', '12', '', '0', '1.5']) {
    await count.fill(raw);
    await count.press('Tab');
    assert.equal(await last(), 'first / 5');
  }
  await select.selectOption('third');
  assert.equal(await count.getAttribute('aria-invalid'), 'true');
  assert.equal(await count.evaluate(el => document.getElementById(
    el.getAttribute('aria-describedby')).textContent), 'Unavailable');
  await count.fill('7');
  await count.press('Tab');
  assert.equal(await last(), 'third / 5');

  const slider = role('slider', 'Level');
  await slider.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await slider.boundingBox();
  const read = async () => (await page.locator('#range').textContent()).split(' / ').map(Number);
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width * .85, y + height / 2, { steps: 10 });
  const [previews, commits, saved] = await read();
  assert(previews > 1);
  assert.equal(commits, 0);
  assert.equal(saved, 50);
  await page.mouse.up();
  const final = Number(await slider.inputValue());
  assert(final > 70);
  assert.deepEqual((await read()).slice(1), [1, final]);
  assert.equal(await slider.getAttribute('aria-valuetext'), final + '%');
  await slider.press('ArrowLeft');
  assert.deepEqual((await read()).slice(1), [2, final - 1]);

  const meter = role('meter', 'Reading');
  assert.equal(await meter.getAttribute('aria-valuetext'), '75 units');
  await slider.press('Home');
  assert.equal(await meter.getAttribute('aria-valuetext'), '0 units');
  await toggle.click();
  assert.equal(await meter.count(), 0);
  assert(await page.getByText('No data').isVisible());
  await toggle.click();
  await role('radio', 'Ocean').focus();
  await page.keyboard.press('ArrowRight');
  assert(await role('radio', 'Sand').isChecked());
  assert(await role('radio', 'List').isChecked());
  assert(await role('radio', 'Lime').isDisabled());
  await button('Dismiss').click();
  assert.equal(await page.getByText('Example warning').count(), 0);
  await button('Details').click();
  await role('dialog', 'Details').waitFor();
  await button('Close').click();
  assert(await focused(button('Details')));
  for (const action of ['Escape', 'Cancel', 'Proceed']) {
    await button('Remove').click();
    await role('dialog', 'Remove item?').waitFor();
    assert(await focused(button('Cancel')));
    if (action === 'Escape') await page.keyboard.press('Escape');
    else await button(action).click();
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    assert(await focused(button('Remove')));
    const result = await page.locator('#result').textContent();
    assert.equal(result, { Escape: '0 / 1', Cancel: '0 / 2', Proceed: '1 / 2' }[action]);
  }
}
