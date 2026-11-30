import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ChevronLeft, Home, ArrowUpRight, LayoutGrid, Ellipsis, ScanQrCode, QrCode, X, ZapOff, Zap, Image as ImageIcon, Minus, Plus} from 'lucide-react';
import QRCode from 'qrcode';
import {cards as defaultCards, parseQR, validAmount} from './payment';
import {Dashboard, Sections} from './Sections';
import {BalanceSettings, BankScreen, CardScreen} from './BankScreens';
import {OperationHistory, PaymentReview, Receipt, TransactionResult, TransferForm} from './TransactionFlow';
import './style.css';
import './mbank.css';
import './reference.css';

const IconButton = ({label, children, ...props}) => <button className="icon-button" aria-label={label} {...props}>{children}</button>;
const storage = {
 read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
 },
 write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Continue in memory. */ }
 },
};
const operationsKey = 'mbank-demo-operations';
const operationLimit = 5;

function recentOperations(operations) {
 return Array.isArray(operations) ? operations.slice(0, operationLimit) : [];
}

const ledgerKey = 'mbank-ledger';
function readLedger() {
 return storage.read(ledgerKey, {
  balances:{}, operations:recentOperations(storage.read(operationsKey, [])),
 });
}

const defaultFavorite = defaultCards[1].id;
const defaultTheme = storage.read('mbank-theme', 'dark');
document.documentElement.dataset.theme = defaultTheme === 'system'
 ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')
 : defaultTheme;

function App() {
 const [route, setRoute] = useState({name:'home'});
 const [favorite, setFavorite] = useState(() => storage.read('mbank-favorite', defaultFavorite));
 const [blocked, setBlocked] = useState(() => storage.read('mbank-blocked', {}));
 const [cardId, setCard] = useState(defaultCards[0].id);
 const [selectedId, setSelectedId] = useState(defaultCards[0].id);
 const [payment, setPayment] = useState({recipient:'', amount:'', raw:null});
 const [busy, setBusy] = useState(false);
 const [ledger, setLedger] = useState(readLedger);
 const [period, setPeriod] = useState(null);
 const [toast, setToast] = useState('');
 const timer = useRef();
 const confirmation = useRef();
 const page = route.name;
 const cards = defaultCards.map(card => ({...card, balance:(ledger.balances[card.id] ?? Math.round(card.balance * 100)) / 100}));
 const card = cards.find(item => item.id === cardId) || cards[0];
 const selected = cards.find(item => item.id === selectedId) || cards[0];
 const setSelected = item => setSelectedId(item.id);
 const preferredCard = cards.find(item => item.id === favorite) || cards[1];
 const orderedCards = [preferredCard, ...cards.filter(item => item.id !== preferredCard.id)];
 const routeRef = useRef(route);
 const pendingUpdate = useRef(false);

 useEffect(() => {
  function pop(event) {
   if (confirmation.current) {
    history.pushState(routeRef.current, '');
    return;
   }
   setRoute(event.state?.name ? event.state : {name:'home'});
  }
  history.replaceState({name:'home'}, '');
  window.addEventListener('popstate', pop);
  return () => {
   window.removeEventListener('popstate', pop);
   clearTimeout(timer.current);
   clearTimeout(confirmation.current);
  };
 }, []);
 useEffect(() => {
  routeRef.current = route;
  if (route.name === 'home' && pendingUpdate.current) window.location.reload();
  window.scrollTo(0, 0);
 }, [route]);
 useEffect(() => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const worker = navigator.serviceWorker;
  let controller = worker.controller;
  const registration = worker.register(`${import.meta.env.BASE_URL}sw.js`, {updateViaCache:'none'}).catch(console.error);
  function checkForUpdate() {
   if (document.visibilityState === 'visible') {
    registration.then(current => current?.update()).catch(console.error);
   }
  }
  function applyUpdate() {
   const previous = controller;
   controller = worker.controller;
   if (!previous || !controller || previous === controller) return;
   pendingUpdate.current = true;
   if (routeRef.current.name === 'home') window.location.reload();
  }
  document.addEventListener('visibilitychange', checkForUpdate);
  worker.addEventListener('controllerchange', applyUpdate);
  return () => {
   document.removeEventListener('visibilitychange', checkForUpdate);
   worker.removeEventListener('controllerchange', applyUpdate);
  };
 }, []);
 useEffect(() => {
  function syncLedger(event) {
   if (event.key === ledgerKey || event.key === null) setLedger(readLedger());
  }
  window.addEventListener('storage', syncLedger);
  return () => window.removeEventListener('storage', syncLedger);
 }, []);
 useEffect(() => storage.write('mbank-favorite', favorite), [favorite]);
 useEffect(() => storage.write('mbank-blocked', blocked), [blocked]);

 function go(name, params = {}, replace = false) {
  const next = {...params, name};
  history[replace ? 'replaceState' : 'pushState'](next, '');
  setRoute(next);
 }
 function back() {
  if (!confirmation.current) history.back();
 }
 function openSection(section, path = []) {
  go('section', {section, path});
 }
 function notify(message) {
  setToast(message);
  clearTimeout(timer.current);
  timer.current = setTimeout(() => setToast(''), 2500);
 }
 function scanned(raw) {
  const result = parseQR(raw);
  console.info('[MBANK] QR scanned', result);
  setPayment(result);
  setSelected(cards.find(item => item.id === route.cardId) || orderedCards.find(item => item.currency === cards[0].currency && validAmount(result.amount, item) && !blocked[item.id]) || preferredCard);
  go('transfer');
 }
 function start(source = cards[0]) {
  setPayment({recipient:'', amount:'', raw:null});
  setSelected(source);
  go('transfer');
 }
 function saveLedger(next) {
  try {
   localStorage.setItem(ledgerKey, JSON.stringify(next));
   setLedger(next);
   return true;
  } catch {
   notify('Не удалось сохранить изменения на устройстве');
   return false;
  }
 }
 function confirm() {
  if (confirmation.current) return;
  if (!validAmount(payment.amount, selected)) return notify('Недостаточно средств на карте');
  if (blocked[selected.id]) return notify('Выбранная карта заблокирована');
  setBusy(true);
  confirmation.current = setTimeout(() => {
   confirmation.current = undefined;
   setBusy(false);
   const current = readLedger();
   const balance = current.balances[selected.id] ?? Math.round(defaultCards.find(item => item.id === selected.id).balance * 100);
   if (!validAmount(payment.amount, {...selected, balance:balance / 100})) {
    setLedger(current);
    return notify('Недостаточно средств на карте');
   }
   const debit = Math.round(Number(payment.amount.replace(',', '.')) * 100);
   const date = Date.now();
   const transactionId = globalThis.crypto?.randomUUID?.() ?? date.toString(36);
   const qr = Boolean(payment.raw);
   const operation = {
    ...payment,
    id:'P' + transactionId.slice(0, 12).toUpperCase(),
    raw:undefined,
    qr,
    type:qr ? 'Перевод по QR' : 'Перевод',
    purpose:payment.purpose || (qr ? 'Перевод по QR. Получатель: ' : 'Перевод. Получатель: ') + payment.recipient,
    currency:selected.currency, cardId:selected.id, account:'•••• ' + selected.id, date,
   };
   if (!saveLedger({
    balances:{...current.balances, [selected.id]:balance - debit},
    operations:recentOperations([operation, ...current.operations]),
   })) return;
   console.info('[MBANK] Transfer stub', operation);
   go('success', {operation, fresh:true}, true);
  }, 900);
 }
 function showHistory(cardId, category) {
  setPeriod(null);
  go('history', {cardId, category});
 }
 function sectionAction(action) {
  if (action === 'transfer') start();
  else if (action.startsWith('history')) showHistory(null, action.split('-')[1]);
  else go(action);
 }
 function openCard(item) {
  setCard(item.id);
  go('card', {cardId:item.id});
 }
 const currentCard = cards.find(item => item.id === route.cardId) || card;
 const tab = ['home', 'bank', 'payments', 'services', 'more'].includes(page);
 const headerTitle = {
  bank:'Мой банк', transfer:payment.raw ? 'Перевод по QR' : 'Перевод',
  review:'Подтверждение платежа', card:currentCard.name, balance:'Изменить баланс', history:'История операций', myqr:'Мой QR', mpay:'MPay',
 }[page];
 const historyItems = ledger.operations
  .filter(item => !route.cardId || item.cardId === route.cardId)
  .sort((first, second) => second.date - first.date);

 return <div className={'app ' + (page === 'scan' ? 'scanner-app' : '')}>
  {headerTitle && !busy && <header className="header app-header">
   <IconButton label="Назад" onClick={back} disabled={busy}><ChevronLeft/></IconButton>
   <h1>{headerTitle}</h1><span/>
  </header>}
  <main className={tab ? 'with-nav' : ''}>
   {page === 'home' && <Dashboard onBank={() => go('bank')} onOpen={openSection} onScan={() => go('scan')}
    onQR={() => go('myqr')} onTransfer={() => start()} onMPay={() => go('mpay')}
    card={orderedCards[0]} showFavorite={favorite !== defaultFavorite} onCard={openCard}/>}
   {['section', 'payments', 'services', 'more'].includes(page) &&
    <Sections key={page + route.section + (route.path || []).join('-')} section={page === 'section' ? route.section : page}
     initialPath={route.path} onExit={back} onAction={sectionAction} onOpenPath={path => go(page, {...route, path})}
     cardBlocked={blocked[card.id]} onToggleCard={() => setBlocked(previous => ({...previous, [card.id]:!previous[card.id]}))}/>}
   {page === 'bank' && <BankScreen orderedCards={orderedCards} favorite={favorite} setFavorite={setFavorite}
    onCard={openCard} onProduct={index => openSection('products', [index])}/>}
   {page === 'card' && <CardScreen card={currentCard} orderedCards={orderedCards} onCard={item => {
    setCard(item.id);
    go('card', {cardId:item.id}, true);
   }} favorite={favorite} setFavorite={setFavorite} blocked={Boolean(blocked[currentCard.id])}
    onHistory={() => showHistory(currentCard.id)} onTransfer={() => start(currentCard)} onPay={() => go('scan', {cardId:currentCard.id})}
    onBalance={() => go('balance', {cardId:currentCard.id})}
    onTopUp={() => go('myqr', {cardId:currentCard.id})} onSetting={index => openSection('card', [index])}/>}
   {page === 'balance' && <BalanceSettings card={currentCard} onSave={cents => {
    const current = readLedger();
    if (saveLedger({...current, balances:{...current.balances, [currentCard.id]:cents}})) back();
   }}/>}
   {page === 'scan' && <Scanner onClose={back} onResult={scanned} onMyQR={() => go('myqr')}/>}
   {page === 'myqr' && <MyQR card={route.cardId ? currentCard : orderedCards[0]}/>}
   {page === 'mpay' && <div className="mpay-screen screen"><div className="mpay-radar"><img src="./mbank-icon.png" alt="MPay"/></div>
    <p>Поиск пользователей</p><button className="secondary" onClick={() => notify('Подключение к терминалу недоступно')}>Оплатить через MPay</button>
   </div>}
   {page === 'transfer' && <TransferForm cards={cards} payment={payment} setPayment={setPayment} selected={selected} setSelected={setSelected}
    onReview={() => go('review')}/>}
   {page === 'review' && <PaymentReview payment={payment} card={selected} busy={busy} onConfirm={confirm}/>}
   {page === 'history' && <OperationHistory operations={historyItems} period={period} setPeriod={setPeriod}
    category={route.category} onOpen={operation => go('success', {operation})}/>}
   {page === 'success' && route.operation && <TransactionResult operation={route.operation} fresh={route.fresh}
    onDone={() => route.fresh ? go('home') : back()} onBack={back}
    onReceipt={() => go('receipt', {operation:route.operation})}/>}
   {page === 'receipt' && <Receipt operation={route.operation} onBack={back}/>}
  </main>
  {tab && <nav className="bottom-nav" aria-label="Основное меню">
   <button className={['home', 'bank'].includes(page) ? 'current' : ''} onClick={() => page !== 'home' && go('home')}><Home fill={page === 'home' ? 'currentColor' : 'none'}/><span>Главная</span></button>
   <button className={page === 'payments' ? 'current' : ''} onClick={() => go('payments')}><ArrowUpRight className="round-icon"/><span>Платежи</span></button>
   <div className="qr-dock"><button className="voice" aria-label="MPay" onClick={() => go('mpay')}><img className="mpay-logo" src="./mbank-icon.png" alt=""/></button>
    <button className="scan-button" aria-label="Сканировать QR" onClick={() => go('scan')}><ScanQrCode/></button>
   </div>
   <button className={page === 'services' ? 'current' : ''} onClick={() => go('services')}><LayoutGrid fill="currentColor"/><span>Сервисы</span></button>
   <button className={page === 'more' ? 'current' : ''} onClick={() => go('more')}><Ellipsis/><span>Еще</span></button>
  </nav>}
  {toast && <div className="toast" role="status">{toast}</div>}
 </div>;
}

function MyQR({card}) {
 const [src, setSrc] = useState('');
 useEffect(() => {
  let active = true;
  QRCode.toDataURL(JSON.stringify({recipient:'Самир', account:card.id}), {
   width:512, margin:2, errorCorrectionLevel:'M',
  }).then(url => { if (active) setSrc(url); });
  return () => {active = false;};
 }, [card.id]);
 return <div className="screen padded centered"><h2>Перевод по QR</h2><p className="hint">Покажите код отправителю</p>
  {src && <img className="my-qr" src={src} alt="QR-код счета"/>}
  <p>Самир · {card.name}</p><p className="hint">Счет • {card.id}</p>
 </div>;
}
function Scanner({onClose,onResult,onMyQR}){
 const video=useRef(null),stream=useRef(null),file=useRef(null),accepted=useRef(false);
 const [error,setError]=useState(''),[ready,setReady]=useState(false),[torch,setTorch]=useState(false),[zoom,setZoom]=useState(1),[range,setRange]=useState(null),[tab,setTab]=useState('local'),[retry,setRetry]=useState(0);
 useEffect(() => {
  const preview = video.current;
  let cancelled = false;
  let camera;
  let scanner;
  let timeout;
  accepted.current = false;
  setReady(false);
  setError('');
  setTorch(false);
  setZoom(1);
  setRange(null);

  function stop() {
   clearTimeout(timeout);
   scanner?.stop();
   camera?.getTracks().forEach(track => track.stop());
   if (preview.srcObject === camera) preview.srcObject = null;
   if (stream.current === camera) stream.current = null;
  }

  async function connect() {
   try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Откройте приложение в Safari по HTTPS.');
    camera = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}, audio:false});
    if (cancelled) return stop();
    stream.current = camera;
    const track = camera.getVideoTracks()[0];
    preview.muted = true;
    preview.playsInline = true;
    preview.srcObject = camera;
    await Promise.race([
     preview.play(),
     new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error('Камера не начала передавать видео. Нажмите «Повторить».')), 8000);
     }),
    ]);
    clearTimeout(timeout);
    if (cancelled) return;
    const {BrowserQRCodeReader} = await import('@zxing/browser');
    if (cancelled) return;
    setRange(track.getCapabilities?.()?.zoom || null);
    track.addEventListener('ended', () => {
     if (cancelled || accepted.current) return;
     stop();
     setReady(false);
     setError('Камера отключилась. Нажмите «Повторить».');
    });
    scanner = new BrowserQRCodeReader().scan(preview, result => {
     if (!result || accepted.current || cancelled) return;
     try {
      onResult(result.getText());
      accepted.current = true;
      queueMicrotask(stop);
     } catch (error) {
      setError(error.message);
     }
    });
    setReady(true);
   } catch (error) {
    stop();
    if (cancelled) return;
    const messages = {
     NotAllowedError:'Разрешите Safari доступ к камере или выберите QR из галереи.',
     NotFoundError:'Камера не найдена. Выберите QR из галереи.',
     NotReadableError:'Камера недоступна. Закройте другие приложения с камерой и нажмите «Повторить».',
    };
    setError(messages[error?.name] || error?.message || 'Не удалось подключить камеру. Нажмите «Повторить».');
   }
  }

  connect();
  return () => {
   cancelled = true;
   stop();
  };
 }, [retry]);
 async function light(){try{const track=stream.current?.getVideoTracks()[0];if(!track?.getCapabilities?.().torch){setError('Вспышка недоступна на этом устройстве');return;}await track.applyConstraints({advanced:[{torch:!torch}]});setTorch(!torch);}catch{setError('Не удалось включить вспышку');}}
 async function changeZoom(v){setZoom(v);try{await stream.current?.getVideoTracks()[0]?.applyConstraints({advanced:[{zoom:Number(v)}]});}catch{setError('Масштабирование не поддерживается');}}
 async function upload(e){const f=e.target.files?.[0];if(!f)return;const url=URL.createObjectURL(f);try{const {BrowserQRCodeReader}=await import('@zxing/browser');const result=await new BrowserQRCodeReader().decodeFromImageUrl(url);if(!accepted.current){onResult(result.getText());accepted.current=true;}}catch{setError('QR-код не найден. Попробуйте другое изображение.');}finally{URL.revokeObjectURL(url);e.target.value='';}}
 return <div className="scanner screen"><div className="scanner-top"><IconButton label="Вспышка" onClick={light}>{torch?<Zap/>:<ZapOff/>}</IconButton><IconButton label="Закрыть сканер" onClick={onClose}><X/></IconButton></div><div className="scanner-tabs"><button className={tab==='local'?'active':''} onClick={()=>setTab('local')}>В Кыргызстане</button><button className={tab==='abroad'?'active':''} onClick={()=>setTab('abroad')}>За границей</button></div><h2>Наведите камеру<br/>на QR или штрих код</h2><div className="viewfinder"><video ref={video} muted playsInline autoPlay/>{ready&&<div className="scan-line"/>}{!ready&&<div className="camera-message">{error||'Подключаем камеру…'}</div>}</div><div className="zoom"><Minus/><input aria-label="Масштаб камеры" type="range" min={range?.min||1} max={range?.max||1} step={range?.step||0.1} value={zoom} disabled={!range} onChange={e=>changeZoom(e.target.value)}/><Plus/></div>{error&&<div className="scanner-error" role="alert">{error}<button onClick={()=>setRetry(x=>x+1)}>Повторить</button></div>}<div className="cashback">С MPay кэшбек до 10%</div><div className="scanner-footer">
  <button type="button" onClick={onMyQR}>Мой QR <QrCode aria-hidden="true"/></button>
  <button type="button" onClick={()=>file.current.click()}>Из галереи <ImageIcon aria-hidden="true"/></button>
 </div>
 <input ref={file} className="scanner-file-input" type="file" accept="image/*" hidden onChange={upload}/>
 </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
