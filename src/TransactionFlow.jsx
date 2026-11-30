import React, {useEffect, useRef, useState} from 'react';
import {Check, ChevronLeft, ChevronRight, CreditCard, FileText, ScanQrCode, Share, X} from 'lucide-react';
import {money, validAmount} from './payment';
import {MiniCard} from './BankScreens';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'short', timeStyle: 'short'});
const dayFormat = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'short'});

export function AccountRow({card, onClick}) {
 const content = <>
  <span className="account-currency" aria-hidden="true">{card.currency}</span>
  <span className="stacked"><span>{card.name}</span><strong>{money(card.balance)} {card.currency}</strong></span>
  <span className="account-thumbnail"><MiniCard card={card}/></span>
 </>;
 return onClick
  ? <button type="button" className="account-row panel" aria-label="Откуда" onClick={onClick}>{content}</button>
  : <div className="account-row panel">{content}</div>;
}

export function Sheet({title, children, onClose}) {
 const dialog = useRef(null);
 useEffect(() => { dialog.current.showModal(); }, []);
 return <dialog ref={dialog} className="sheet" aria-label={title}
  onCancel={event => {event.preventDefault(); onClose();}}
  onClick={event => {if (event.target === event.currentTarget) onClose();}}>
  <section className="sheet-content">
   <div className="sheet-handle"/>
   <header><h2>{title}</h2><button type="button" aria-label="Закрыть" onClick={onClose}><X size={20}/></button></header>
   {children}
  </section>
 </dialog>;
}

export function TransferForm({cards, payment, setPayment, selected, setSelected, onReview}) {
 const [showAccounts, setShowAccounts] = useState(false);
 const [error, setError] = useState('');
 function submit(event) {
  event.preventDefault();
  if (!payment.recipient.trim()) return setError('Укажите получателя');
  if (!validAmount(payment.amount, selected)) return setError('Введите сумму в пределах доступного остатка (до двух знаков после запятой)');
  onReview();
 }
 return <form className="screen flow" onSubmit={submit}>
  <h2 className="accessible-heading">{payment.raw ? 'Оплата по QR' : 'Новый перевод'}</h2>
  <AccountRow card={selected} onClick={() => setShowAccounts(true)}/>
  {payment.reference && <Field label="Реквизит" value={payment.reference}/>}
  <label className="panel flow-field">{payment.raw ? 'Услуга' : 'Получатель'}
   <input aria-label="Получатель" required maxLength={120} placeholder="Имя, телефон или номер карты"
    value={payment.recipient} onChange={event => setPayment({...payment, recipient:event.target.value})}/>
  </label>
  <div className="panel amount-panel">
   <label className="accessible-heading" htmlFor="transfer-amount">Сумма, {selected.currency}</label>
   <div className="amount-entry" style={{'--amount-width': Math.max(1, String(payment.amount).length) + 0.4 + 'ch'}}><input id="transfer-amount" inputMode="decimal" placeholder="0" value={payment.amount}
    onChange={event => setPayment({...payment, amount:event.target.value})}/><strong>{selected.currency}</strong></div>
   <small>Комиссия {money(0)} {selected.currency}</small>
  </div>
  {error && <p className="flow-error" role="alert">{error}</p>}
  <button type="submit" className="payment-button" aria-label="Продолжить">{payment.raw ? 'Оплатить' : 'Продолжить'}</button>
  {showAccounts && <Sheet title="Счет для списания" onClose={() => setShowAccounts(false)}>
   {cards.map(card => <button key={card.id} type="button" className="account-choice"
    aria-pressed={card.id === selected.id}
    onClick={() => {setSelected(card); setShowAccounts(false);}}>
    <AccountRow card={card}/>
   </button>)}
  </Sheet>}
 </form>;
}

function Field({label, value}) {
 return <div className="panel flow-field"><small>{label}</small><strong>{value}</strong></div>;
}

function DetailRows({rows}) {
 return <dl className="transaction-rows">
  {rows.filter(([, value]) => value != null && value !== '').map(([label, value, dateTime]) =>
   <div key={label}><dt>{label}</dt><dd>{dateTime ? <time dateTime={dateTime}>{value}</time> : value}</dd></div>)}
 </dl>;
}

export function PaymentReview({payment, card, busy, onConfirm}) {
 const amount = total(payment.amount, card.currency);
 if (busy) return <div className="transaction-result payment-pending" role="status">
  <div className="result-summary">
   <div className="success-check"><span className="payment-progress" aria-hidden="true"/></div>
   <h2>Платеж обрабатывается</h2>
   <strong>− {amount}</strong>
   <p>{payment.raw ? 'Перевод по QR' : 'Перевод'}</p>
  </div>
 </div>;
 return <div className="screen flow">
  <AccountRow card={card}/>
  <Field label="Услуга" value={payment.raw ? 'Перевод по QR' : 'Перевод'}/>
  <section className="panel review-fields">
   <h2>Реквизиты</h2>
   {payment.provider && <Field label="Поставщик услуги" value={payment.provider}/>}
   {payment.reference && <Field label="Реквизит" value={payment.reference}/>}
   <Field label="Получатель" value={payment.recipient}/>
   {payment.operationId && <Field label="ID ELQR" value={payment.operationId}/>}
  </section>
  <section className="panel review-totals"><DetailRows rows={[
   ['Сумма платежа', amount], ['Комиссия', total(0, card.currency)]
  ]}/></section>
  <section className="panel review-totals"><DetailRows rows={[['Сумма списания', amount]]}/></section>
  <button className="payment-button" onClick={onConfirm}>
   Подтвердить перевод
  </button>
 </div>;
}

function total(amount, currency) {
 return money(Number(String(amount).replace(',', '.'))) + ' ' + currency;
}

function receiptNumber(operation) {
 return operation.id.replace(/^DEMO-/, 'P');
}

function transactionRows(operation, receipt = false) {
 const timestamp = ['Дата и время', dateFormat.format(operation.date), new Date(operation.date).toISOString()];
 const details = [
  ['Поставщик услуги', operation.provider === 'MBANK · Демо QR' ? undefined : operation.provider],
  ['Реквизит', operation.reference],
  ['Получатель', operation.recipient],
  ['ID ELQR', operation.operationId?.startsWith('DEMO-') ? undefined : operation.operationId],
 ];
 return receipt ? [
  ['Услуга', operation.type], ...details, timestamp,
 ] : [
  timestamp,
  ['Номер квитанции', receiptNumber(operation)],
  ['Оплачено со счета', operation.account],
  ...(!operation.qr ? [['Получатель', operation.recipient]] : []),
  ['Итого', total(operation.amount, operation.currency)],
  ...(operation.qr ? details : details.filter(([key]) => key !== 'Получатель')),
  ['Назначение платежа', operation.purpose],
 ];
}

async function shareText(title, body, filename) {
 if (navigator.share) {
  try {
   await navigator.share({title, text: body});
   return;
  } catch (error) {
   if (error.name === 'AbortError') return;
  }
 }
 const url = URL.createObjectURL(new Blob([body], {type:'text/plain;charset=utf-8'}));
 const link = document.createElement('a');
 link.href = url;
 link.download = filename;
 link.click();
 setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function shareReceipt(operation) {
 const rows = [...transactionRows(operation, true), ['Итого', total(operation.amount, operation.currency)]];
 return shareText('Квитанция MBANK',
  ['Квитанция MBANK', receiptNumber(operation), ...rows.filter(([, value]) => value)
   .map(([label, value]) => label + ' — ' + value)].join('\n'), receiptNumber(operation) + '.txt');
}

export function TransactionResult({operation, fresh, onDone, onReceipt, onBack}) {
 const [expanded, setExpanded] = useState(false);
 const dragStart = useRef(null);
 return <div className={'screen transaction-result' + (fresh ? ' payment-completed' : '') + (expanded ? ' result-expanded' : '')}>
  {!fresh && <button className="result-back icon-button" aria-label="Назад" onClick={onBack}><ChevronLeft/></button>}
  <div className="result-summary">
   <div className="success-check"><Check size={38} strokeWidth={4}/></div>
   <h2 aria-label={fresh ? 'Готово!' : undefined}>Платеж успешно проведен</h2>
   <strong>− {total(operation.amount, operation.currency)}</strong>
   <p>{operation.type}</p>
  </div>
  <section className="panel result-details">
   <button className="detail-handle" aria-label={expanded ? 'Свернуть детали' : 'Развернуть детали'}
    aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
    onTouchStart={event => {dragStart.current = event.touches[0].clientY;}}
    onTouchEnd={event => {
     const distance = event.changedTouches[0].clientY - dragStart.current;
     if (Math.abs(distance) < 24) return;
     event.preventDefault();
     setExpanded(distance < 0);
    }}><span/></button>
   <header><h3>Детали транзакции</h3><button aria-label="Поделиться" onClick={() => shareReceipt(operation)}><Share size={22}/></button></header>
   <div className="result-ledger">
    <DetailRows rows={transactionRows(operation)}/>
    <button className="receipt-link" onClick={onReceipt}><FileText size={18}/> Посмотреть квитанцию</button>
   </div>
  </section>
  <footer className="payment-footer"><button className="payment-button" onClick={onDone}>{fresh ? 'На главную' : 'Назад'}</button></footer>
 </div>;
}

export function Receipt({operation, onBack}) {
 return <div className="screen receipt-view">
  <header className="receipt-header">
   <button onClick={onBack}>Отмена</button>
   <button aria-label="Поделиться квитанцией" onClick={() => shareReceipt(operation)}><Share size={22}/></button>
  </header>
  <article className="receipt-paper">
   <div className="receipt-brand"><b><span>M</span>bank</b></div>
   <DetailRows rows={transactionRows(operation, true)}/>
   <div className="receipt-total"><strong>Итого</strong><strong>{total(operation.amount, operation.currency)}</strong></div>
   <div className="receipt-stamp">MBANK</div>
   <footer>Квитанция № {receiptNumber(operation)}<br/>Запись из локальной истории</footer>
  </article>
 </div>;
}

function inputDate(date) {
 return new Date(date - new Date(date).getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function OperationHistory({operations, period, setPeriod, onOpen, category}) {
 const [choosePeriod, setChoosePeriod] = useState(false);
 const [draft, setDraft] = useState(null);
 const today = inputDate(Date.now());
 const matching = operations.filter(operation => {
  const day = inputDate(operation.date);
  return category !== 'income' && (!period || (day >= period.start && day <= period.end));
 });
 const visible = matching;
 const groups = new Map();
 for (const operation of visible) {
  const day = dayFormat.format(operation.date);
  if (!groups.has(day)) groups.set(day, []);
  groups.get(day).push(operation);
 }
 const totals = new Map();
 for (const operation of matching) {
  const cents = Math.round(Number(String(operation.amount).replace(',', '.')) * 100);
  totals.set(operation.currency, (totals.get(operation.currency) || 0) + cents);
 }
 function exportHistory() {
  const content = matching.map(operation =>
   [dateFormat.format(operation.date), operation.type, total(operation.amount, operation.currency)].join(' — '));
  return shareText('История операций', content.join('\n'), 'mbank-history.txt');
 }
 return <div className="screen flow history-screen">
  <button className="history-share icon-button" aria-label="Поделиться операциями" onClick={exportHistory}><Share size={22}/></button>
  <section className="panel">
   <button className="history-period" onClick={() => {setDraft(period || {start:inputDate(Date.now() - 30 * 86400000), end:today}); setChoosePeriod(true);}}>
    <strong>{period ? 'Период' : 'Выбрать период'}</strong>
    {period && <span>{period.start.split('-').reverse().join('.')} – {period.end.split('-').reverse().join('.')}</span>}
    <ChevronRight size={18}/>
   </button>
   {period && <div className="review-totals"><DetailRows rows={[
    ['Количество операций', matching.length],
    ...Array.from(totals, ([currency, cents]) => ['Сумма, ' + currency, total(cents / 100, currency)])
   ]}/></div>}
  </section>
  {[...groups].map(([day, list]) => <section className="history-group" key={day}>
   <h2>{day}</h2>
   <div className="panel">{list.map(operation => <button className="history-operation" key={operation.id} onClick={() => onOpen(operation)}>
    <span className={'history-icon' + (operation.qr ? ' history-qr' : '')}>{operation.qr ? <ScanQrCode size={19}/> : <CreditCard size={19}/>}</span>
    <span className="stacked"><strong>{operation.type}</strong><small>{operation.recipient}</small></span>
    <strong>{total(operation.amount, operation.currency)}</strong>
   </button>)}</div>
  </section>)}
  {!visible.length && <p className="empty-state">За этот период операций нет</p>}
  {choosePeriod && <Sheet title="Период операций" onClose={() => setChoosePeriod(false)}>
   <form onSubmit={event => {event.preventDefault(); setPeriod(draft); setChoosePeriod(false);}}>
    <label>С<input type="date" required max={draft.end || today} value={draft.start} onChange={event => setDraft({...draft, start:event.target.value})}/></label>
    <label>По<input type="date" required min={draft.start} max={today} value={draft.end} onChange={event => setDraft({...draft, end:event.target.value})}/></label>
    <button className="payment-button">Показать операции</button>
    {period && <button className="secondary" type="button" onClick={() => {setPeriod(null); setChoosePeriod(false);}}>Сбросить период</button>}
   </form>
  </Sheet>}
 </div>;
}
