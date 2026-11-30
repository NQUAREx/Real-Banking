import React, {useRef, useState} from 'react';
import {
 ArrowDownToLine, ArrowRight, ArrowUp, CheckCircle2, ChevronDown, ChevronRight, CreditCard,
 Eye, EyeOff, FileText, History, Info, Lock, Plus, RefreshCw, Settings, Star, XCircle
} from 'lucide-react';
import {money} from './payment';

export function MiniCard({card}) {
 return <div className={'mini-card ' + card.color} aria-hidden="true">
  <span>Mbank</span>
  {card.color === 'teal' ? <><div className="card-pattern">▪ ▪<br/> ▪</div><b className="elcard">◆◆<small>ЭЛКАРТ</small></b></>
   : card.network === 'mastercard' ? <b className="mastercard-mark"/> : <b>VISA{card.color === 'gold' && <small>Gold</small>}</b>}
 </div>;
}

export function Favorite({card, favorite, setFavorite}) {
 const active = card.id === favorite;
 return <button type="button" className="icon-button" aria-label={'Основная карта ' + card.id} aria-pressed={active}
  onClick={() => setFavorite(card.id)}>
  <Star className={'star' + (active ? ' active' : '')} fill={active ? 'currentColor' : 'none'}/>
 </button>;
}

function MenuRow({icon: Icon, title, description, onClick, danger}) {
 return <button className={'bank-menu-row' + (danger ? ' danger' : '')} onClick={onClick}>
  <Icon size={22}/>
  <span className="stacked"><strong>{title}</strong>{description && <small>{description}</small>}</span>
  <ChevronRight size={18}/>
 </button>;
}

export function BankScreen({orderedCards, favorite, setFavorite, onCard, onProduct}) {
 const [expanded, setExpanded] = useState(true);
 return <div className="screen bank-screen">
  <section className="accounts panel"><h2>Счета и карты</h2>
   <button className="account-heading" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
    MBANK <ChevronDown size={17}/>
   </button>
   {expanded && <div className="card-list">{orderedCards.map(card => <article className="account-card" key={card.id}>
    <button className="card-open" aria-label={`Открыть ${card.name} ${card.id}`} onClick={() => onCard(card)}/>
    <div className="card-info"><span className="card-name">{card.name}</span><span className="card-number">*{card.id}</span>
     <strong>{money(card.balance)} <span>{card.currency}</span></strong>
    </div>
    <Favorite card={card} favorite={favorite} setFavorite={setFavorite}/>
    <MiniCard card={card}/>
   </article>)}</div>}
   <details className="metals">
    <summary>Драгоценные металлы <small>NEW</small><ChevronDown size={17}/></summary>
    <MenuRow icon={Plus} title="Купить металлы" onClick={() => onProduct(4)}/>
   </details>
  </section>
  <section className="panel bank-menu"><h2>Мои продукты</h2>
   <MenuRow icon={CreditCard} title="Кредиты" onClick={() => onProduct(1)}/>
   <MenuRow icon={ArrowUp} title="Рассрочки" onClick={() => onProduct(0)}/>
  </section>
 </div>;
}

export function CardScreen({card, orderedCards, onCard, favorite, setFavorite, onHistory, onTransfer, onPay, onTopUp, onSetting, onBalance, blocked}) {
 const [reveal, setReveal] = useState(false);
 const swipeStart = useRef(null);
 const position = orderedCards.indexOf(card);
 function choose(next) {
  setReveal(false);
  onCard(orderedCards[(next + orderedCards.length) % orderedCards.length]);
 }
 return <div className="screen card-screen">
  <div className="card-carousel" onTouchStart={event => {swipeStart.current = event.touches[0].clientX;}}
   onTouchEnd={event => {
    const offset = event.changedTouches[0].clientX - swipeStart.current;
    if (Math.abs(offset) > 42) choose(position + (offset < 0 ? 1 : -1));
   }}>
   <MiniCard card={card}/>
   <button className="icon-button card-visibility" aria-label={reveal ? 'Скрыть номер' : 'Показать номер'} onClick={() => setReveal(!reveal)}>
    {reveal ? <Eye size={21}/> : <EyeOff size={21}/>}
   </button>
   {reveal && <span className="card-visible-number">•••• •••• •••• {card.id}</span>}
  </div>
  <div className="card-dots" aria-label="Выбрать карту">
   {orderedCards.map((item, index) => <button key={item.id} aria-label={item.name + ' ' + item.id}
    aria-pressed={card.id === item.id} onClick={() => choose(index)}><span/></button>)}
  </div>
  {card.color === 'gold' && <div className="panel wallet-panel">
   <span><CheckCircle2 size={19}/> Добавлено в Apple Wallet</span>
   <button onClick={() => onSetting(11)}>Как использовать Apple Pay</button>
  </div>}
  <div className="panel card-actions">
   <button onClick={() => onSetting(0)}><Lock/><span>{blocked ? 'Разблокировать' : 'Заблокировать'}<br/>карту</span></button>
   <button onClick={() => onSetting(1)}><Settings/><span>Сменить<br/>PIN-код</span></button>
   <button onClick={() => onSetting(2)}><RefreshCw/><span>Перевыпустить<br/>карту</span></button>
  </div>
  <section className="panel card-balance-panel">
   <div className="card-balance-header">
    <div className="stacked"><small>•••• {card.id}</small><strong>{money(card.balance)} {card.currency}</strong></div>
    <Favorite card={card} favorite={favorite} setFavorite={setFavorite}/>
   </div>
   <div className="card-actions">
    <button onClick={onPay}><ArrowRight/><span>Оплатить</span></button>
    <button onClick={onTransfer}><ArrowUp/><span>Перевести</span></button>
    <button onClick={onTopUp}><Plus/><span>Пополнить</span></button>
   </div>
  </section>
  <section className="panel bank-menu">
   <MenuRow icon={History} title="История операций" onClick={onHistory}/>
   <MenuRow icon={XCircle} title="Закрыть счет" danger onClick={() => onSetting(12)}/>
  </section>
  <details className="panel bank-menu" open>
   <summary>Настройки карты <ChevronDown size={18}/></summary>
   <MenuRow icon={Settings} title="Изменить баланс" onClick={onBalance}/>
   <MenuRow icon={Plus} title="Подписки Visa" onClick={() => onSetting(3)}/>
   <MenuRow icon={Settings} title="Лимиты" onClick={() => onSetting(4)}/>
   <MenuRow icon={CreditCard} title="Visa+" onClick={() => onSetting(5)}/>
   <MenuRow icon={Info} title="Информация по карте" onClick={() => onSetting(6)}/>
  </details>
  <details className="panel bank-menu" open>
   <summary>Информация по счету <ChevronDown size={18}/></summary>
   <MenuRow icon={CreditCard} title="Реквизиты" onClick={() => onSetting(9)}/>
  </details>
  <details className="panel bank-menu" open>
   <summary>Справки <ChevronDown size={18}/></summary>
   <MenuRow icon={ArrowDownToLine} title="Электронная справка по счёту" description="Скачать готовый PDF-файл" onClick={() => onSetting(10)}/>
   <MenuRow icon={FileText} title="Заказ бумажной справки" description="Заказать оригинал с печатью" onClick={() => onSetting(13)}/>
   <MenuRow icon={History} title="Мои справки" onClick={() => onSetting(14)}/>
  </details>
 </div>;
}

export function BalanceSettings({card, onSave}) {
 const [balance, setBalance] = useState(String(card.balance).replace('.', ','));
 const [error, setError] = useState('');
 function submit(event) {
  event.preventDefault();
  const value = balance.trim();
  const cents = Math.round(Number(value.replace(',', '.')) * 100);
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value) || !Number.isSafeInteger(cents)) {
   setError('Введите неотрицательную сумму с точностью до двух знаков после запятой');
   return;
  }
  onSave(cents);
 }
 return <form className="flow screen" onSubmit={submit}>
  <label>{card.name} • {card.id} · Баланс, {card.currency}
   <input inputMode="decimal" value={balance} onChange={event => {
    setBalance(event.target.value);
    setError('');
   }}/>
  </label>
  {error && <p className="flow-error" role="alert">{error}</p>}
  <button className="payment-button">Сохранить</button>
 </form>;
}
