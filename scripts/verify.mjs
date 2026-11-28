import {chromium} from '@playwright/test';
import QRCode from 'qrcode';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const artifacts = await mkdtemp(join(tmpdir(), 'mbank-verify-'));
const browser=await chromium.launch({headless:true});
try{
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const errors=[],logs=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>logs.push(m.text()));
await page.goto(process.env.MBANK_TEST_URL || 'http://localhost:5173');
assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
await page.screenshot({path:join(artifacts, 'dashboard.png'), animations:'disabled'});
await page.getByRole('button',{name:'Мой банк Счета и карты'}).waitFor();
await page.getByRole('button',{name:'Мой банк Счета и карты'}).click();
await page.getByRole('heading',{name:'Счета и карты'}).waitFor();
await page.screenshot({path:join(artifacts, 'accounts.png'),fullPage:true,animations:'disabled'});
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
await page.getByRole('button',{name:'Открыть Основная 8134'}).click();
await page.getByRole('heading',{name:'Основная',exact:true}).waitFor();
await page.screenshot({path:join(artifacts, 'card.png'), animations:'disabled'});
await page.getByRole('button',{name:'История операций'}).click();
await page.getByRole('button',{name:'Выбрать период'}).click();
await page.getByRole('dialog',{name:'Период операций'}).getByRole('button',{name:'Показать операции'}).click();
await page.getByText('Количество операций').waitFor();
await page.screenshot({path:join(artifacts, 'history.png'), animations:'disabled'});
await page.getByRole('button',{name:/Оплата по QR Городской транспорт/}).first().click();
await page.getByRole('button',{name:'Посмотреть квитанцию'}).click();
await page.getByText('Демонстрационная операция',{exact:false}).waitFor();
await page.getByRole('button',{name:'Отмена'}).click();
await page.getByRole('button',{name:'Назад',exact:true}).last().click();
await page.getByRole('heading',{name:'История операций'}).waitFor();
await page.getByRole('button',{name:'Назад',exact:true}).click();
await page.getByRole('button',{name:'Назад',exact:true}).click();
await page.getByRole('button',{name:'Платежи',exact:true}).click();
await page.getByRole('button',{name:'Переводы',exact:true}).click();
await page.getByRole('button',{name:'Клиенту MBANK',exact:true}).click();
await page.getByLabel('Получатель',{exact:true}).fill('Тестовый получатель');
await page.getByLabel('Сумма, с',{exact:true}).fill('100,25');
await page.getByRole('button',{name:'Продолжить'}).click();
await page.getByRole('button',{name:'Подтвердить перевод'}).click();
await page.getByRole('heading',{name:'Готово!'}).waitFor();
assert(logs.some(l=>l.includes('Transfer stub')));
await page.getByRole('button',{name:'На главную'}).click();
await page.getByRole('button',{name:'Сканировать QR',exact:true}).click();
await page.locator('.scanner').waitFor();
for (const width of [320,390,480]) {
 await page.setViewportSize({width,height:844});
 const frame = await page.locator('.viewfinder').boundingBox();
 assert.ok(Math.abs(frame.width - frame.height) < 1, 'Viewfinder must be square');
 const buttons = await page.locator('.scanner-footer button').all();
 assert.equal(buttons.length, 2);
 const [myQR,gallery] = await Promise.all(buttons.map(button => button.boundingBox()));
 assert.ok(Math.abs(myQR.width - gallery.width) < 1 && myQR.y === gallery.y, 'Scanner buttons must align');
 assert.equal(await page.locator('input[type=file]').isVisible(), false);
}
await page.setViewportSize({width:390,height:844});
await page.screenshot({path:join(artifacts, 'scanner.png'), animations:'disabled'});
await QRCode.toFile(join(artifacts, 'demo-qr.png'),JSON.stringify({recipient:'Кофейня',amount:150,account:'DEMO-TEST',provider:'demo.example',operationId:'ELQR-DEMO',purpose:'Демонстрационный QR-перевод'}));
const [fileChooser] = await Promise.all([
 page.waitForEvent('filechooser'),
 page.getByRole('button',{name:'Из галереи'}).click(),
]);
await fileChooser.setFiles(join(artifacts, 'demo-qr.png'));
await page.getByRole('heading',{name:'Оплата по QR'}).waitFor();
assert.equal(await page.getByLabel('Получатель',{exact:true}).inputValue(),'Кофейня');
assert.equal(await page.getByLabel('Сумма, с',{exact:true}).inputValue(),'150');
assert(logs.some(l=>l.includes('QR scanned')));
await page.screenshot({path:join(artifacts, 'transfer.png'), animations:'disabled'});
await page.getByRole('button',{name:'Откуда'}).click();
await page.getByRole('dialog',{name:'Счет для списания'}).waitFor();
await page.screenshot({path:join(artifacts, 'funding-account.png'), animations:'disabled'});
await page.getByRole('button',{name:/Visa Virtual 1,03/}).click();
await page.getByRole('button',{name:'Продолжить'}).click();
await page.getByRole('alert').getByText('Введите сумму',{exact:false}).waitFor();
await page.getByRole('button',{name:'Откуда'}).click();
await page.getByRole('button',{name:/Основная 25/}).click();
await page.getByRole('button',{name:'Продолжить'}).click();
await page.getByText('Сумма списания').waitFor();
await page.screenshot({path:join(artifacts, 'review.png'), animations:'disabled'});
const beforeConfirmation = await page.evaluate(() => Date.now());
await page.getByRole('button',{name:'Подтвердить перевод'}).click();
await page.getByRole('status').getByText('Платеж обрабатывается').waitFor();
assert.equal(await page.locator('.payment-pending .success-check').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(217, 54, 72)');
await page.getByRole('heading',{name:'Готово!'}).waitFor();
await page.waitForFunction(() => getComputedStyle(document.querySelector('.payment-completed .success-check')).backgroundColor === 'rgb(8, 215, 102)');
const afterConfirmation = await page.evaluate(() => Date.now());
const timestamp = await page.locator('.result-details time').getAttribute('datetime');
assert.ok(Date.parse(timestamp) >= beforeConfirmation && Date.parse(timestamp) <= afterConfirmation);
for (const detail of ['Номер квитанции','Оплачено со счета','Получатель платежа','Итого','Поставщик услуги','Реквизит','Получатель','ID ELQR','Назначение платежа']) {
 await page.locator('.result-details dt').filter({hasText:new RegExp('^' + detail + '$')}).waitFor({state:'attached'});
}
await page.screenshot({path:join(artifacts, 'result-summary.png'), animations:'disabled'});
await page.getByRole('button',{name:'Развернуть детали'}).click();
await page.screenshot({path:join(artifacts, 'result.png'), animations:'disabled'});
await page.getByRole('button',{name:'Посмотреть квитанцию'}).click();
assert.equal(await page.locator('.receipt-paper time').getAttribute('datetime'), timestamp);
await page.screenshot({path:join(artifacts, 'receipt.png'), animations:'disabled'});
await page.getByRole('button',{name:'Отмена'}).click();
await page.getByRole('button',{name:'На главную'}).click();
for (let number = 1; number <= 4; number++) {
 await page.getByRole('button',{name:'Платежи',exact:true}).click();
 await page.getByRole('button',{name:'Переводы',exact:true}).click();
 await page.getByRole('button',{name:'Клиенту MBANK',exact:true}).click();
 if (number === 4) {
  await page.getByRole('button',{name:'Откуда'}).click();
  await page.getByRole('button',{name:/Visa Virtual 1,03/}).click();
 }
 await page.getByLabel('Получатель',{exact:true}).fill('Получатель ' + number);
 await page.getByLabel(/^Сумма,/).fill('1');
 await page.getByRole('button',{name:'Продолжить'}).click();
 await page.getByRole('button',{name:'Подтвердить перевод'}).click();
 await page.getByRole('button',{name:'На главную'}).click();
}
await page.reload();
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mbank-demo-operations')));
assert.deepEqual(saved.map(operation => operation.recipient), ['Получатель 4','Получатель 3','Получатель 2','Получатель 1','Кофейня']);
await page.getByRole('button',{name:'Мой банк Счета и карты'}).click();
await page.getByRole('button',{name:'Открыть Основная 8134'}).click();
await page.getByRole('button',{name:'История операций'}).click();
await page.getByRole('button',{name:/Перевод по QR Кофейня/}).click();
assert.equal(await page.locator('.result-details time').getAttribute('datetime'), timestamp);
await page.goBack();
assert.equal(await page.getByRole('button',{name:/Перевод Получатель 4/}).count(), 0);
await page.goBack();
await page.goBack();
await page.getByRole('button',{name:'Открыть Visa Virtual 8921'}).click();
await page.getByRole('button',{name:'История операций'}).click();
await page.getByRole('button',{name:/Перевод Получатель 4/}).click();
await page.getByText('•••• 8921',{exact:true}).waitFor();
assert.deepEqual(errors,[]);
console.log('PASS: mobile layout, card history, date filter, QR decoding, funding-account selection, confirmation, receipt and persistence');
console.log(artifacts);
}finally{await browser.close();}
