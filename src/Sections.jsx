import React,{useState} from 'react';
import {ChevronLeft,ChevronRight,Search,ArrowUpRight,ScanQrCode,History,User,Settings,Car,Landmark,House,ShieldCheck,ShoppingBag,Plane,Ticket,ChartNoAxesCombined,Plus,Check,MessageCircle,Bell,Phone,Coins,Globe,Send,Percent,Gift,Hand} from 'lucide-react';
import {menus} from './navigation';
import {money} from './payment';
import {MiniCard} from './BankScreens';
export function Sections({section,onExit,onAction,initialPath=[],onOpenPath,cardBlocked,onToggleCard}){
 const path=initialPath;
 const [search,setSearch]=useState(''),[values,setValues]=useState({}),[done,setDone]=useState(false);
 let node=menus[section];for(const i of path)node=node.children[i];
 const icons=[Car,Landmark,House,ShieldCheck,ShoppingBag,Plane,Ticket,ChartNoAxesCombined];
 function open(i){onOpenPath([...path,i]);}
 function back(){onExit();}
 function submit(e){e.preventDefault();console.info('[MBANK] Menu action stub',{section,path,title:node.title,values});setDone(true);}
 return <div className="section-browser screen"><header className="header"><button className="icon-button" aria-label="Назад" onClick={back}><ChevronLeft/></button><h1>{node.title}</h1><span/></header><div className="padded">
 {node.children&&<><div className="search-field"><Search size={18}/><input aria-label="Поиск по разделу" placeholder="Поиск" value={search} onChange={e=>setSearch(e.target.value)}/></div>{section==='services'&&path.length===0&&<><div className="section-heading"><h3>Популярные</h3><button onClick={()=>document.getElementById('all-services').scrollIntoView({behavior:'smooth'})}>Все сервисы</button></div><div className="service-tiles">{menus.services.children.slice(0,4).map((n,i)=>{const I=icons[i];return <button key={n.title} onClick={()=>open(i)}><strong>{n.title}</strong><I/></button>})}</div><div className="ecosystem">{['MProfi','Market','MInvest','MTicket'].map((t,i)=><button key={t} onClick={()=>open([5,6,9,8][i])}>{t}</button>)}</div><h3 id="all-services">Все сервисы</h3></>}{section==='more'&&path.length===0&&<button className="profile-row" onClick={()=>open(0)}><div className="profile">М</div><span>Профиль MBANK<small>Демонстрационный аккаунт</small></span><ChevronRight/></button>}
 <div className="grouped-menu">{node.children.map((n,i)=>n.title.toLowerCase().includes(search.toLowerCase())&&<button key={n.title} className="grouped-row" onClick={()=>n.action?onAction(n.action):open(i)}><span className={'menu-symbol color-'+i%6}>{section==='more'?<User size={20}/>:section==='payments'?<ArrowUpRight size={20}/>:React.createElement(icons[i%icons.length],{size:20})}</span><span>{n.title}</span><ChevronRight size={18}/></button>)}</div>{!node.children.some(n=>n.title.toLowerCase().includes(search.toLowerCase()))&&<p className="empty-state">Ничего не найдено</p>}</>}
 {!node.children&&<form onSubmit={submit}><div className="detail-symbol"><ShieldCheck size={32}/></div><h2>{node.title}</h2>{node.fields?.map(f=><label key={f}>{f}<input required placeholder={f} value={values[f]||''} onChange={e=>setValues({...values,[f]:e.target.value})}/></label>)}{node.choices&&<div className="grouped-menu">{node.choices.map(c=><button type="button" className="grouped-row" key={c} onClick={()=>{setValues({choice:c});if(node.title==='Сменить тему приложения'){const theme=c==='Темная'?'dark':c==='Системная'?'system':'light';document.documentElement.dataset.theme=theme==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):theme;try{localStorage.setItem('mbank-theme',JSON.stringify(theme));}catch{}}}}><span>{c}</span>{values.choice===c&&<Check size={20}/>}</button>)}</div>}{node.toggle&&<button type="button" className="grouped-row toggle-row" role="switch" aria-checked={section==='card'&&path[0]===0?!!cardBlocked:!!values.enabled} onClick={()=>section==='card'&&path[0]===0?onToggleCard():setValues({enabled:!values.enabled})}><span>{node.title}</span><span className={'toggle '+((section==='card'&&path[0]===0?cardBlocked:values.enabled)?'on':'')}/></button>}{node.info&&<div className="empty-state">Здесь пока нет данных</div>}<p className="hint">Тестовый экран. Действие выполняется локально, без обращения в банк.</p><button className="primary">{node.fields?'Продолжить':'Готово'}</button>{done&&<p className="action-result" role="status"><Check size={20}/> Тестовое действие выполнено</p>}</form>}
 </div></div>
}
export function Dashboard({onBank, onOpen, onScan, onQR, onTransfer, onMPay, card, showFavorite, onCard}) {
 const currentMonth = new Intl.DateTimeFormat('ru-RU', {month:'long'}).format(new Date());
 const monthName = currentMonth[0].toUpperCase() + currentMonth.slice(1);
 return <div className="dashboard screen">
  <div className="dashboard-top">
   <button className="customer" onClick={() => onOpen('more',[0])}><span className="customer-avatar"><User size={15}/></span><strong>Демо</strong><ChevronRight size={18}/></button>
   <button aria-label="Позвонить" onClick={() => onOpen('more',[3,2])}><Phone size={19}/></button>
   <button aria-label="Поддержка" onClick={() => onOpen('more',[3])}><MessageCircle size={20}/></button>
   <button aria-label="Уведомления" onClick={() => onOpen('more',[10])}><Bell size={20}/></button>
  </div>
  <div className="dashboard-content">
   <div className="dashboard-tabs"><button onClick={() => onOpen('services',[6])}>MMarket <small>NEW</small></button><strong>MBank</strong></div>
   <div className="stories">
    <button onClick={() => onOpen('products',[4])}><Coins/><strong>Обменивайте валюту</strong></button>
    <button onClick={onTransfer}><Send/><strong>Обновление реквизитов для SWIFT</strong></button>
    <button onClick={() => onOpen('products',[1])}><Gift/><strong>Деньги на ваши планы</strong></button>
    <button onClick={() => onOpen('products',[3])}><Globe/><strong>Акция SWIFT</strong></button>
   </div>
   <div className="dashboard-metrics">
    <button className="panel" onClick={() => onOpen('products',[7])}><strong>За {monthName}</strong><small>Финансовый анализ</small><span className="analysis-bar"/></button>
    <button className="panel" onClick={() => onOpen('products',[6])}><strong>Мои бонусы</strong><small>Бонусы и партнёры</small><Gift size={19}/></button>
   </div>
   <div className="promos">
    <button className="promo promo-swift" onClick={onTransfer}><strong>Низкая комиссия<br/>на SWIFT</strong><span>от 50¥<span className="swift-art"><Globe size={37}/><Coins size={22}/></span></span></button>
    <button className="promo promo-loan" onClick={() => onOpen('products',[1])}><strong>Онлайн-кредит<br/>Решение за 7 секунд!</strong><Percent size={43}/></button>
   </div>
   {showFavorite && <button className="panel dashboard-favorite" onClick={() => onCard(card)}>
    <span className="account-currency">{card.currency}</span>
    <span className="stacked"><span>{card.name}</span><strong>{money(card.balance)} {card.currency}</strong><MiniCard card={card}/></span>
    <span className="favorite-mark">★</span>
   </button>}
   <button className="bank-shortcut" onClick={onBank}><span><Landmark size={20}/></span><div><strong>Мой банк</strong><small>Счета и карты</small></div><ChevronRight size={18}/></button>
   <button className="promo promo-market panel" onClick={() => onOpen('services',[6])}>
    <span><strong>Эксклюзив:</strong><small>Щедрая пятница на MMarket!</small><small>Скидки до 80%</small><em>Подробнее</em></span><span className="market-art" aria-hidden="true"><b>25.11<br/>30.11</b><ShoppingBag size={44}/></span>
   </button>
   <div className="dashboard-ecosystem">{[
    ['MMarket', ShoppingBag, 6], ['MTravel', Plane, 7], ['MProfi', Settings, 5], ['MInvest', ChartNoAxesCombined, 9], ['Mashina.kg', Car, 0],
   ].map(([title, Icon, index]) => <button key={title} onClick={() => onOpen('services',[index])}><Icon/><span>{title}</span></button>)}</div>
   <div className="product-grid">{menus.products.children.slice(0,6).map((item,index) => <button key={item.title} onClick={() => onOpen('products',[index])}>
    <span className={'product-dot color-' + index}>{['M+','%','▣','▤','◆','♧'][index]}</span><span>{['Рассрочка','Кредиты'][index] || item.title}</span>
   </button>)}</div>
   <div className="dashboard-quick">
    <button onClick={onMPay}><SmartMPay/><span>MPay</span></button>
    <button onClick={onMPay}><Hand/><span>MPay Alakan</span></button>
    <button onClick={() => onOpen('more',[0,1])}><Landmark/><span>Переход в MIslamic</span></button>
    <button onClick={onQR}><ScanQrCode/><span>Мой QR</span></button>
    <button onClick={onTransfer}><ArrowUpRight/><span>Перевести</span></button>
   </div>
   <div className="section-heading"><h3>Популярные сервисы</h3><button onClick={() => onOpen('services')}>Все</button></div>
   <div className="quick-actions"><button onClick={onScan}><ScanQrCode/><span>Оплата по QR</span></button><button onClick={() => onOpen('services',[2])}><House/><span>Мой дом</span></button></div>
  </div>
 </div>;
}
function SmartMPay(){return <img src="./mbank-icon.png" alt=""/>;}
