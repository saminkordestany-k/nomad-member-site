const products=[
 {id:'p1',name:'مشاورهٔ کسب‌وکار',seller:'مرکز مشاورهٔ آفتاب',kind:'خدمت',value:20,icon:'◈',deliveryTime:'حدود ۱ ساعت',detail:'جلسهٔ مشاورهٔ یک‌ساعته برای بررسی مسئلهٔ کسب‌وکار.'},
 {id:'p2',name:'سرویس تجهیزات اداری',seller:'فنی‌کاران غرب',kind:'خدمت',value:35,icon:'⚙',deliveryTime:'حدود ۲ روز کاری',detail:'سرویس اولیهٔ تجهیزات اداری با هماهنگی زمان مراجعه.'},
 {id:'p3',name:'بستهٔ پذیرایی جلسه',seller:'کافه نارنج',kind:'محصول',value:25,icon:'☕',deliveryTime:'حدود ۳۰ دقیقه',detail:'بستهٔ پذیرایی برای جلسهٔ کوچک، پس از هماهنگی تحویل.'},
 {id:'p4',name:'عکاسی محصولات',seller:'استودیو قاب',kind:'خدمت',value:50,icon:'▣',deliveryTime:'حدود ۲ روز کاری',detail:'عکاسی چند محصول با هماهنگی زمان و محل انجام.'}
];
const storageKey='nomad-member-prototype-v2';
const defaultRewardMilestones=[
 {days:100,reward:20,label:'۲۰ نماد'},
 {days:180,reward:40,label:'۴۰ نماد'},
 {days:365,reward:100,label:'۱۰۰ نماد'}
];
const cloneDefaultMilestones=()=>defaultRewardMilestones.map(m=>({...m}));
const createDefaultData=()=>({balance:0,points:0,orders:[],history:[],joinedAt:new Date().toISOString(),rewardTargetDays:100,rewardMilestones:cloneDefaultMilestones()});
const isValidDateValue=value=>typeof value==='string'&&value.trim()!==''&&!Number.isNaN(new Date(value).getTime());
const normalizeMilestones=milestones=>{
 const normalized=Array.isArray(milestones)?milestones.filter(m=>m&&Number(m.days)>0&&Number(m.reward)>=0).map(m=>({days:Math.round(Number(m.days)),reward:Math.max(0,Math.round(Number(m.reward))),label:String(m.label||`${m.reward} نماد`)})).sort((a,b)=>a.days-b.days):[];
 return normalized.length?normalized:cloneDefaultMilestones();
};
const normalizeData=saved=>{
 const source=saved&&typeof saved==='object'?saved:{};
 return {...createDefaultData(),...source,balance:Number.isFinite(Number(source.balance))?Number(source.balance):0,points:Number.isFinite(Number(source.points))?Number(source.points):0,orders:Array.isArray(source.orders)?source.orders:[],history:Array.isArray(source.history)?source.history:[],joinedAt:isValidDateValue(source.joinedAt)?source.joinedAt:new Date().toISOString(),rewardTargetDays:Number(source.rewardTargetDays)>0?Math.round(Number(source.rewardTargetDays)):100,rewardMilestones:normalizeMilestones(source.rewardMilestones)};
};
let data=createDefaultData();let shouldPersistData=true;
try{const raw=localStorage.getItem(storageKey);const saved=raw?JSON.parse(raw):null;if(saved&&typeof saved==='object'){shouldPersistData=!isValidDateValue(saved.joinedAt)||!Array.isArray(saved.rewardMilestones)||!(Number(saved.rewardTargetDays)>0);data=normalizeData(saved)}}catch{}
let page='home';const app=document.getElementById('app'),back=document.getElementById('back');const fmt=n=>Number(n||0).toLocaleString('fa-IR');const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(data))}catch{}};if(shouldPersistData)persist();const pending=()=>data.orders.filter(o=>o.status==='pending').reduce((a,o)=>a+o.value,0);const available=()=>Math.max(0,data.balance-pending());const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validPages=new Set(['home','buy','catalog','orders','club']);
const pageTitles={home:'داشبورد من',buy:'افزایش موجودی',catalog:'خدمات و محصولات',orders:'درخواست‌های من',club:'باشگاه مشتریان'};
function parseRoute(){const match=location.hash.match(/^#\/(home|buy|catalog|orders|club)\/?$/);return match?match[1]:'home'}
function updateGlobalHeader(){const title=pageTitles[page]||pageTitles.home;const titleNode=document.getElementById('headerPageTitle');const breadcrumbNode=document.getElementById('headerBreadcrumbCurrent');const badge=document.getElementById('notificationBadge');if(titleNode)titleNode.textContent=title;if(breadcrumbNode)breadcrumbNode.textContent=title;if(badge){const count=getPendingOrderCount();badge.textContent=fmt(count);badge.hidden=count===0;badge.setAttribute('aria-label',`${fmt(count)} درخواست در انتظار`)}}
function renderRoute(next){page=validPages.has(next)?next:'home';document.querySelectorAll('.nav').forEach(button=>button.classList.toggle('active',button.dataset.page===page));updateGlobalHeader();render();window.scrollTo({top:0,behavior:'smooth'})}
function initializeRoute(){const route=parseRoute();if(!validPages.has(route)){if(location.hash)history.replaceState({page:'home'},'','#/home');renderRoute('home');return}renderRoute(route)}
const oneDayMs=24*60*60*1000;
const meaningfulActivityTypes=new Set(['buy','order','receive','confirm']);
const startOfLocalDay=value=>{
 const date=value instanceof Date?new Date(value):new Date(value);
 if(Number.isNaN(date.getTime()))return null;
 return new Date(date.getFullYear(),date.getMonth(),date.getDate());
};
const localDayKey=value=>{
 const date=startOfLocalDay(value);
 if(!date)return '';
 const pad=n=>String(n).padStart(2,'0');
 return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
};
function getMembershipDays(){
 const joinedDay=startOfLocalDay(data.joinedAt);const today=startOfLocalDay(new Date());
 if(!joinedDay||!today)return 1;
 return Math.max(1,Math.floor((today.getTime()-joinedDay.getTime())/oneDayMs));
}
function getCurrentWeekActiveDays(){
 const today=startOfLocalDay(new Date());if(!today)return 0;
 const daysFromMonday=today.getDay()===0?6:today.getDay()-1;const weekStart=new Date(today);weekStart.setDate(today.getDate()-daysFromMonday);
 const activeDays=new Set();
 data.history.forEach(entry=>{
  if(!entry||!meaningfulActivityTypes.has(entry.type)||!isValidDateValue(entry.createdAt))return;
  const activityDay=startOfLocalDay(entry.createdAt);
  if(activityDay&&activityDay>=weekStart&&activityDay<=today)activeDays.add(localDayKey(activityDay));
 });
 return activeDays.size;
}
function getRewardMilestones(){return Array.isArray(data.rewardMilestones)&&data.rewardMilestones.length?data.rewardMilestones:[{days:data.rewardTargetDays||100,reward:20,label:'۲۰ نماد'}]}
function getNextRewardMilestone(){const membershipDays=getMembershipDays();return getRewardMilestones().slice().sort((a,b)=>a.days-b.days).find(milestone=>milestone.days>membershipDays)||null}
function getLoyaltyProgress(){
 const membershipDays=getMembershipDays();const milestones=getRewardMilestones();const nextReward=getNextRewardMilestone();const finalTarget=milestones[milestones.length-1]?.days||data.rewardTargetDays||100;const targetDays=nextReward?.days||finalTarget;
 return {membershipDays,targetDays,progress:nextReward?Math.min(100,Math.round((membershipDays/targetDays)*100)):100,remainingDays:nextReward?Math.max(0,nextReward.days-membershipDays):0,nextReward};
}
function renderLoyaltySummary(){
 const loyalty=getLoyaltyProgress();const nextReward=loyalty.nextReward;
 return {...loyalty,weeklyActiveDays:getCurrentWeekActiveDays(),rewardLabel:nextReward?.label||'',rewardMessage:nextReward?`هدیه بعدی: ${nextReward.label}`:'تبریک! آخرین هدیه باشگاه را دریافت کرده‌ای.',remainingMessage:nextReward?`${fmt(loyalty.remainingDays)} روز تا هدیه بعدی`:'آخرین هدیه باشگاه را دریافت کرده‌ای.'};
}
const recordHistory=entry=>{data.history.unshift({...entry,createdAt:new Date().toISOString()})};
const getPendingOrders=()=>data.orders.filter(order=>order.status==='pending');
const getPendingOrderCount=()=>getPendingOrders().length;
const getPendingAmount=()=>getPendingOrders().reduce((total,order)=>total+Number(order.value||0),0);
const clubTargetPoints=10;
function getClubProgress(){const points=Number(data.points)||0;return {points,remainingPoints:Math.max(0,clubTargetPoints-points),progress:Math.min(100,Math.round((points/clubTargetPoints)*100)),reached:points>=clubTargetPoints}}
function getNextHomeAction(){
 const pendingOrders=getPendingOrders();
 const completedOrders=data.orders.filter(order=>order.status==='done');
 const hasAvailableBalance=available()>0;
 const hasClubPoints=Number(data.points)>0;
 if(pendingOrders.length)return {key:'pending',title:'اقدام بعدی شما',message:'یک درخواست در انتظار پیگیری توست.',buttonLabel:'پیگیری درخواست',route:'orders',icon:'▤',statusText:`${fmt(pendingOrders.length)} درخواست در انتظار`};
 if(completedOrders.length&&!hasClubPoints)return {key:'club-points-pending',title:'اقدام بعدی شما',message:'دریافت انجام شد؛ امتیازت را در باشگاه ببین.',buttonLabel:'ثبت امتیاز در باشگاه',route:'club',icon:'✧',statusText:'امتیاز باشگاه در انتظار ثبت'};
 if(completedOrders.length&&hasClubPoints)return {key:'journey-complete',title:'اقدام بعدی شما',message:'مسیرت کامل شد؛ مزایای باشگاه را ببین.',buttonLabel:'مشاهده مزایای باشگاه',route:'club',icon:'✧',statusText:'مسیر استفاده تکمیل شده'};
 if(!hasAvailableBalance)return {key:'balance-empty',title:'اقدام بعدی شما',message:'برای شروع، موجودی نمادت را افزایش بده.',buttonLabel:'افزایش موجودی',route:'buy',icon:'◈',statusText:`موجودی فعلی: ${fmt(data.balance)} نماد`};
 return {key:'balance-ready',title:'اقدام بعدی شما',message:'موجودی نمادت آماده است؛ یک خدمت انتخاب کن.',buttonLabel:'مشاهده خدمات',route:'catalog',icon:'▦',statusText:`قابل استفاده: ${fmt(available())} نماد`};
}
function getUsageJourney(){
 const action=getNextHomeAction();
 const activeIndex={
  'balance-empty':0,
  'balance-ready':2,
  pending:4,
  'club-points-pending':5,
  'journey-complete':6
 }[action.key]??0;
 const steps=[
  {label:'خانه',route:'home'},
  {label:'افزایش موجودی',route:'buy'},
  {label:'انتخاب خدمت',route:'catalog'},
  {label:'ثبت درخواست',route:'orders'},
  {label:'تأیید دریافت',route:'orders'},
  {label:'باشگاه مشتریان',route:'club'}
 ];
 const next={label:action.buttonLabel,route:action.route,button:`مرحله بعد: ${action.buttonLabel}`};
 return {steps,activeIndex,next,action};
}
function renderMetricCard({type,title,icon,value,unit,details='',status='',action,href,progress}){return `<article class="summary-card summary-card--${type}" aria-label="${title}"><div class="summary-card-head"><span class="summary-card-icon" aria-hidden="true">${icon}</span><h3>${title}</h3></div><div class="summary-card-value">${value}<span>${unit}</span></div>${status?`<div class="summary-card-status ${status.tone==='amber'?'is-pending':'is-neutral'}"><span aria-hidden="true">${status.icon}</span>${status.text}</div>`:''}${details?`<p class="summary-card-details">${details}</p>`:''}${progress?`<div class="summary-card-progress" role="progressbar" aria-label="پیشرفت امتیاز باشگاه" aria-valuenow="${progress.value}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress.value}%"></span></div>`:''}<button class="btn summary-card-action ${type==='balance'?'':'light'}" data-go="${href}">${action}<span aria-hidden="true">←</span></button></article>`}
function notice(msg){const el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(notice.timer);notice.timer=setTimeout(()=>el.classList.remove('show'),3500)}
function go(next){if(!validPages.has(next))return;const targetHash=`#/${next}`;if(location.hash!==targetHash)history.pushState({page:next},'',targetHash);renderRoute(next)}
const heading=(title,sub,action='')=>`<div class="breadcrumb">پنل عضو / ${title}</div><div class="heading"><div><h1>${title}</h1><p class="muted">${sub}</p></div>${action}</div>`;
function getPendingOrderForProduct(product){return data.orders.find(order=>order.status==='pending'&&((order.productId&&order.productId===product.id)||(!order.productId&&order.name===product.name&&order.seller===product.seller)))}
function getProductCardState(product){
 const pendingOrder=getPendingOrderForProduct(product);
 if(pendingOrder)return {key:'pending',label:'درخواست در انتظار'};
 return available()>=Number(product.value)?{key:'available',label:'قابل دریافت'}:{key:'insufficient',label:'موجودی کافی نیست'};
}
function renderServiceProductCard(product){
 const state=getProductCardState(product);const currentBalance=available();let action='';
 if(state.key==='pending')action='<button class="btn outline" type="button" data-go="orders">پیگیری درخواست <span aria-hidden="true">←</span></button>';
 else if(state.key==='insufficient')action='<button class="btn service-card-disabled" type="button" disabled>دریافت این خدمت</button><button class="btn outline" type="button" data-go="buy">افزایش موجودی <span aria-hidden="true">←</span></button>';
 else action='<button class="btn" type="button" data-product="'+esc(product.id)+'">دریافت این خدمت <span aria-hidden="true">←</span></button>';
 return '<article class="card product service-card service-card--'+state.key+'" data-product-state="'+state.key+'">'+
  '<div class="service-card-header"><div class="service-card-icon" aria-hidden="true">'+esc(product.icon)+'</div><span class="service-card-status service-card-status--'+state.key+'">'+state.label+'</span></div>'+
  '<div class="meta">'+esc(product.kind)+'</div><h3>'+esc(product.name)+'</h3>'+
  '<div class="service-card-facts"><div><span>هزینه</span><strong>'+fmt(product.value)+' نماد</strong></div><div><span>موجودی شما</span><strong>'+fmt(currentBalance)+' نماد</strong></div></div>'+
  '<div class="service-card-details"><div><span>ارائه‌دهنده</span><strong>'+esc(product.seller)+'</strong></div><div><span>زمان تقریبی</span><strong>'+esc(product.deliveryTime)+'</strong></div></div>'+
  '<p class="muted">'+esc(product.detail)+'</p><div class="bottom"><div class="service-card-actions">'+action+'</div></div></article>';
}
function productCards(items,variant='compact'){return `<div class="cards ${variant==='service'?'service-cards':''}">${items.map(p=>variant==='service'?renderServiceProductCard(p):`<article class="card product"><div class="art" aria-hidden="true">${esc(p.icon)}</div><div class="meta">${esc(p.kind)} · ${esc(p.seller)}</div><h3>${esc(p.name)}</h3><p class="muted">${esc(p.detail)}</p><div class="bottom"><b>${fmt(p.value)} نماد</b><button class="btn" data-product="${esc(p.id)}">دریافت با نماد</button></div></article>`).join('')}</div>`}
function home(){
 const loyalty=renderLoyaltySummary();
 const pendingOrders=getPendingOrders();
 const completedOrders=data.orders.filter(order=>order.status==='done');
 const pendingAmount=getPendingAmount();
 const clubProgress=getClubProgress();
 const statusText=pendingOrders.length?'درخواست در انتظار تأیید':'عضویت آزمایشی (دمو)';
 const nextReward=loyalty.rewardLabel||'—';
 const usageJourney=getUsageJourney();
 const nextAction=usageJourney.action;
 const startDescription=nextAction.key==='pending'?'یک درخواست دریافت در انتظار تأیید توست؛ وضعیت آن را پیگیری کن.':nextAction.key==='balance-empty'?'برای شروع، ابتدا موجودی نمادت را افزایش بده و بعد خدمت مناسب را انتخاب کن.':nextAction.key==='balance-ready'?'موجودی نمادت آماده است؛ خدمت یا محصول مناسب را انتخاب کن.':nextAction.message;
 return '<div class="home-page">'+
  '<section class="home-heading" aria-labelledby="home-title">'+
   '<div class="breadcrumb">پنل عضو / خانه</div>'+
   '<h1 id="home-title">خانه</h1>'+
   '<h2>از کجا شروع کنیم؟</h2>'+
   '<p>برای استفاده بهتر از خدمات نماد، مسیر مناسب خود را انتخاب کنید.</p>'+
  '</section>'+
  '<section class="member-status-card" aria-labelledby="member-status-title">'+
   '<div class="member-status-heading"><div><h2 id="member-status-title">وضعیت عضویت شما</h2><p class="muted">'+esc(startDescription)+'</p></div><span class="demo-badge">'+esc(statusText)+'</span></div>'+
   '<div class="member-status-grid">'+
    '<div class="member-status-item member-status-identity"><span class="member-status-icon" aria-hidden="true">♙</span><div><small>عضویت نمایشی نماد</small><strong>عضو نمونه</strong><span>حساب آزمایشی</span></div></div>'+
    '<div class="member-status-item"><small>وضعیت عضویت</small><strong>'+esc(statusText)+'</strong><span>'+fmt(loyalty.membershipDays)+' روز همراه نماد</span></div>'+
    '<div class="member-status-item"><small>موجودی حساب</small><strong>'+fmt(data.balance)+' نماد</strong><span>قابل استفاده: '+fmt(available())+' · رزرو‌شده: '+fmt(pendingAmount)+'</span></div>'+
    '<div class="member-status-item member-status-reward"><div class="member-status-reward-head"><small>پیشرفت تا جایزه بعدی</small><strong>'+fmt(loyalty.progress)+'٪</strong></div><div class="member-status-progress" role="progressbar" aria-label="پیشرفت تا جایزه بعدی" aria-valuenow="'+loyalty.progress+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+loyalty.progress+'%"></span></div><span>'+esc(loyalty.remainingMessage)+' · هدیه بعدی: '+esc(nextReward)+'</span></div>'+
   '</div>'+
   '<div class="member-status-note"><span aria-hidden="true">i</span><p>شما در حال حاضر عضو آزمایشی (دمو) هستید. در این نسخه می‌توانید مسیر خرید نماد، استفاده از خدمات و باشگاه مشتریان را با داده‌های نمونه تجربه کنید.</p></div>'+
  '</section>'+
  '<section class="home-next-action" data-next-action="'+nextAction.key+'" aria-labelledby="home-next-action-title" aria-live="polite">'+
   '<div class="home-next-action__icon" aria-hidden="true">'+nextAction.icon+'</div>'+
   '<div class="home-next-action__content"><span class="home-next-action__label">بر اساس وضعیت حساب</span><h2 id="home-next-action-title">'+esc(nextAction.title)+'</h2><p class="home-next-action__message">'+esc(nextAction.message)+'</p><span class="home-next-action__status">'+esc(nextAction.statusText)+'</span></div>'+
   '<button class="home-next-action__button" type="button" data-go="'+nextAction.route+'" aria-label="'+esc(nextAction.buttonLabel)+'">'+esc(nextAction.buttonLabel)+' <span aria-hidden="true">‹</span></button>'+
  '</section>'+
  '<section class="usage-journey" aria-labelledby="usage-journey-title"><header class="usage-journey-header"><div><h2 id="usage-journey-title">مسیر استفاده از نماد</h2><p>مراحل اصلی از شروع تا بهره‌مندی از خدمات و امتیازات نماد</p></div><span class="usage-journey-mark" aria-hidden="true">i</span></header><ol class="usage-journey-steps" aria-label="مراحل استفاده از نماد">'+usageJourney.steps.map((step,index)=>{const state=index<usageJourney.activeIndex?'completed':index===usageJourney.activeIndex?'active':'upcoming';const canNavigate=state!=='upcoming';const indicator=state==='completed'?'✓':String(index+1).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);return '<li class="usage-journey-step is-'+state+'"'+(state==='active'?' aria-current="step"':'')+'><button class="usage-journey-step-button" type="button" aria-label="'+step.label+(state==='active'?'، مرحلهٔ فعلی':state==='completed'?'، انجام‌شده':'، هنوز در دسترس نیست')+'"'+(canNavigate?' data-go="'+step.route+'"':' disabled')+'><span class="usage-journey-indicator" aria-hidden="true">'+indicator+'</span><span class="usage-journey-label">'+step.label+'</span>'+(state==='active'?'<span class="usage-journey-current">مرحله فعلی</span>':'')+'</button></li>'}).join('')+'</ol><div class="usage-journey-next"><button type="button" class="btn light" data-go="'+usageJourney.next.route+'">'+usageJourney.next.button+' <span aria-hidden="true">‹</span></button></div></section>'+
  '<section class="journey-grid" aria-label="مسیرهای شروع کار">'+
   '<article class="journey-card"><div class="journey-card-icon" aria-hidden="true">◈</div><h3>خرید نماد</h3><p>نماد موردنظر خود را جستجو و خریداری کنید و موجودی پنل را افزایش دهید.</p><button class="btn" data-go="buy">خرید نماد</button></article>'+
   '<article class="journey-card"><div class="journey-card-icon" aria-hidden="true">▦</div><h3>انتخاب خدمات و محصولات</h3><p>از میان خدمات و محصولات متنوع نماد، گزینه مناسب را انتخاب و درخواست خود را ثبت کنید.</p><button class="btn" data-go="catalog">مشاهده خدمات و محصولات</button></article>'+
   '<article class="journey-card"><div class="journey-card-icon" aria-hidden="true">✧</div><h3>باشگاه مشتریان</h3><p>با انجام فعالیت‌ها و استفاده از خدمات، امتیاز جمع کنید و از مزایای ویژه اعضا بهره‌مند شوید.</p><button class="btn" data-go="club">ورود به باشگاه مشتریان</button></article>'+
  '</section>'+
  '<section class="recommended-section" aria-labelledby="recommended-title"><div class="section-header"><div><h2 id="recommended-title">خدمات و محصولات پیشنهادی</h2><p class="muted">بر اساس نیازهای متداول اعضا، این خدمات و محصولات را به شما پیشنهاد می‌کنیم.</p></div><button data-go="catalog">مشاهده همه ←</button></div>'+productCards(products)+'</section>'+
  '</div>';
}
function buy(){
  const packages=[
   {amount:20,title:'بسته شروع',description:'مناسب برای اولین تجربه',support:'افزایش آزمایشی موجودی'},
   {amount:50,title:'بسته محبوب',description:'انتخاب مناسب برای استفاده بیشتر',support:'پیشنهاد محبوب'},
   {amount:100,title:'بسته حرفه‌ای',description:'برای دسترسی گسترده‌تر به خدمات',support:'مناسب استفاده مداوم'}
  ];
  const timeline=[
   {number:'۱',title:'بسته را انتخاب کن',description:'مقدار مورد نیازت را از میان بسته‌های آزمایشی انتخاب کن.'},
   {number:'۲',title:'نماد به موجودی اضافه می‌شود',description:'پس از تأیید، موجودی پنل با همان مقدار به‌روزرسانی می‌شود.'},
   {number:'۳',title:'از خدمات و محصولات استفاده کن',description:'حالا می‌توانی نمادهایت را برای دریافت خدمات و محصولات به کار ببری.'}
  ];
  return '<div class="purchase-page">'+
   heading('افزایش موجودی نماد','بسته مناسب را انتخاب کن و از خدمات و محصولات نماد استفاده کن.','<span class="purchase-badge">نسخه آزمایشی</span>')+
   '<section class="purchase-status" aria-label="خلاصه وضعیت موجودی">'+
    '<div class="purchase-status-item purchase-status-item--current"><span>موجودی فعلی</span><strong>'+fmt(data.balance)+'</strong><small>نماد</small></div>'+
    '<div class="purchase-status-item purchase-status-item--reserved"><span>رزرو‌شده</span><strong>'+fmt(pending())+'</strong><small>نماد در درخواست‌های باز</small></div>'+
    '<div class="purchase-status-item purchase-status-item--available"><span>قابل استفاده</span><strong>'+fmt(available())+'</strong><small>نماد آماده برای انتخاب خدمت</small></div>'+
   '</section>'+
   '<div class="purchase-notice" role="note"><span class="purchase-info-icon" aria-hidden="true">i</span><p>این صفحه آزمایشی است؛ هیچ پرداخت واقعی انجام نمی‌شود.</p></div>'+
   '<section class="purchase-packages" aria-labelledby="purchase-packages-title">'+
    '<div class="purchase-section-heading"><div><h2 id="purchase-packages-title">انتخاب بسته</h2><p class="muted">بسته‌ای را انتخاب کن که با نیازت هماهنگ است.</p></div><span class="purchase-count">۳ بسته</span></div>'+
    '<div class="buy-grid purchase-grid">'+
     packages.map((p,index)=>
      '<article class="package purchase-package '+(index===1?'purchase-package--recommended':'')+'">'+
       '<div class="purchase-package-top"><span class="purchase-package-icon" aria-hidden="true">◈</span>'+
        (index===1?'<span class="package-badge">پیشنهاد محبوب</span>':'')+
       '</div>'+
       '<div class="purchase-package-copy"><h3>'+p.title+'</h3><strong class="package-amount">'+fmt(p.amount)+' <span>نماد</span></strong><p>'+p.description+'</p></div>'+
       '<div class="package-support"><span class="package-support-dot" aria-hidden="true"></span>'+p.support+'</div>'+
       '<button class="btn" data-buy="'+p.amount+'">افزودن '+fmt(p.amount)+' نماد</button>'+
      '</article>'
     ).join('')+
    '</div>'+
   '</section>'+
   '<section class="purchase-timeline section" aria-labelledby="purchase-timeline-title">'+
    '<div class="purchase-section-heading"><div><h2 id="purchase-timeline-title">بعد از انتخاب بسته چه می‌شود؟</h2><p class="muted">مسیر استفاده از نماد ساده و مرحله‌به‌مرحله است.</p></div></div>'+
    '<div class="timeline">'+
     timeline.map(step=>'<article class="timeline-step"><span class="timeline-number">'+step.number+'</span><div><h3>'+step.title+'</h3><p>'+step.description+'</p></div></article>').join('')+
    '</div>'+
   '</section>'+
  '</div>';
}
function catalog(){return '<div class="catalog-page">'+heading('خدمات و محصولات','نماد را برای دریافت یک محصول یا خدمت انتخاب‌شده به کار ببر.',`<span class="pill">قابل استفاده: ${fmt(available())} نماد</span>`)+`<div class="notice">ارقام و ارائه‌دهندگان این صفحه نمونه‌اند. دریافت واقعی به موجودی، تأیید ارائه‌دهنده و شرایط هر خدمت نیاز دارد.</div>${productCards(products,'service')}`+'</div>'}
function orders(){return heading('دریافت‌های من','وضعیت هر درخواست را ببین و در نمونه، دریافت را تأیید کن.')+(data.orders.length?`<div class="list">${data.orders.map(o=>`<div class="row"><div><strong>${esc(o.name)}</strong><p>${esc(o.seller)} · ${fmt(o.value)} نماد${o.code?` · کد ${esc(o.code)}`:''}</p></div><div class="row-right"><span class="state ${o.status==='done'?'done':''}">${o.status==='done'?'دریافت تأیید شد':o.code?'در انتظار تأیید':'در انتظار دریافت'}</span>${o.status==='pending'?`<button class="btn outline" data-confirm="${o.id}">تأیید دریافت</button>`:''}</div></div>`).join('')}</div>`:`<div class="empty"><strong>هنوز درخواستی ثبت نکرده‌ای</strong>از میان خدمات و محصولات یک مورد را انتخاب کن.<br><button class="btn" data-go="catalog">دیدن خدمات</button></div>`)+`<div class="notice">تا زمان تأیید دریافت، نماد مورد نیاز کنار گذاشته می‌شود؛ کسر نهایی نماد و ثبت امتیاز باشگاه در این نمونه پس از تأیید انجام می‌شود.</div>`}
function club(){return heading('باشگاه مشتریان نماد','امتیازهای فعالیتت و پیشنهادهای مخصوص اعضا را در این بخش دنبال کن.')+
 `<div class="club-hero"><div><small>امتیاز باشگاه شما</small><div><strong>${fmt(data.points)}</strong> امتیاز</div><small>پس از تأیید دریافت، به ازای هر ۱۰ نماد مصرف‌شده ۱ امتیاز نمونه ثبت می‌شود.</small></div><div style="font-size:54px">✧</div></div><div class="notice">امتیاز باشگاه، نماد نیست و ارزش نقدی یا امکان تبدیل خودکار ندارد. نرخ امتیاز فقط برای نشان‌دادن تجربهٔ این نمونه است.</div><section class="section"><h2>در باشگاه چه می‌بینم؟</h2><div class="club-grid"><div class="card"><div class="symbol">✦</div><h3>پیشنهادهای مخصوص اعضا</h3><p class="muted">جایی برای دیدن فرصت‌ها و مزایای باشگاه؛ پیشنهاد واقعی هنوز تعریف نشده است.</p></div><div class="card"><div class="symbol">◷</div><h3>سابقهٔ فعالیت و امتیاز</h3><p class="muted">پس از تأیید دریافت، امتیاز ثبت‌شده در این بخش قابل پیگیری است.</p></div></div></section><section class="section"><h2>تاریخچهٔ امتیاز</h2>${data.orders.some(o=>o.status==='done')?`<div class="list">${data.orders.filter(o=>o.status==='done').map(o=>`<div class="row"><div><strong>${esc(o.name)}</strong><p>تأیید دریافت نمونه</p></div><span class="state done">+ ${fmt(Math.floor(o.value/10))} امتیاز</span></div>`).join('')}</div>`:`<div class="empty">هنوز امتیازی ثبت نشده است.</div>`}</section>`}
function render(){app.innerHTML=({home,buy,catalog,orders,club}[page])()}
let requestWizard=null;
const requestSteps=['انتخاب زمان','اطلاعات تماس','توضیحات','خلاصه هزینه','تأیید نهایی'];
const requestTimes=['۱۰:۰۰ تا ۱۲:۰۰','۱۴:۰۰ تا ۱۶:۰۰'];
const persianNumber=value=>String(value).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
function getRequestDates(){
 const now=new Date();
 return [0,1,2].map(offset=>{
  const date=new Date(now);date.setDate(now.getDate()+offset);
  const weekday=date.toLocaleDateString('fa-IR',{weekday:'long'});
  return {key:localDayKey(date),label:offset===0?'امروز':offset===1?'فردا':weekday,dateLabel:date.toLocaleDateString('fa-IR',{weekday:'long',day:'numeric',month:'long'})};
 });
}
function createRequestWizard(product){
 const dates=getRequestDates();
 return {product,step:1,error:'',dates,form:{dateKey:dates[0].key,dateLabel:dates[0].dateLabel,time:requestTimes[0],contactName:'',phone:'',description:''}};
}
function renderRequestSummary(product){
 return '<aside class="request-summary-panel"><div class="request-summary-heading"><span class="request-summary-icon" aria-hidden="true">◈</span><div><h3>'+esc(product.name)+'</h3><p>'+esc(product.seller)+'</p></div></div><div class="request-summary-list"><div><span>هزینه</span><strong>'+fmt(product.value)+' نماد</strong></div><div><span>موجودی قابل استفاده</span><strong>'+fmt(available())+' نماد</strong></div><div><span>زمان تقریبی ارائه</span><strong>'+esc(product.deliveryTime)+'</strong></div></div><div class="request-summary-note">پس از ثبت، هزینهٔ خدمت تا زمان تأیید در موجودی شما رزرو می‌شود.</div></aside>';
}
function renderRequestStep(){
 const wizard=requestWizard,product=wizard.product,form=wizard.form;
 if(wizard.step===1)return '<section class="request-wizard-panel"><div class="request-wizard-section-heading"><h3>زمان موردنظر را انتخاب کن</h3><p>یک روز و بازهٔ زمانی مناسب برای دریافت خدمت انتخاب کن.</p></div><div class="request-date-options">'+wizard.dates.map(date=>'<button class="request-date-option '+(form.dateKey===date.key?'is-selected':'')+'" type="button" data-request-date="'+esc(date.key)+'"><strong>'+esc(date.label)+'</strong><span>'+esc(date.dateLabel)+'</span></button>').join('')+'</div><h4 class="request-field-heading">بازهٔ زمانی</h4><div class="request-time-options">'+requestTimes.map(time=>'<button class="request-time-option '+(form.time===time?'is-selected':'')+'" type="button" data-request-time="'+esc(time)+'"><span>'+esc(time)+'</span><i aria-hidden="true"></i></button>').join('')+'</div></section>';
 if(wizard.step===2)return '<section class="request-wizard-panel"><div class="request-wizard-section-heading"><h3>اطلاعات تماس</h3><p>برای هماهنگی ارائه‌دهنده، اطلاعات تماس خود را وارد کن.</p></div><div class="request-form-grid"><label>نام و نام خانوادگی<input id="request-contact-name" type="text" autocomplete="name" value="'+esc(form.contactName)+'" placeholder="نام و نام خانوادگی"></label><label>شماره تماس<input id="request-contact-phone" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" value="'+esc(form.phone)+'" placeholder="۰۹۱۲۱۲۳۴۵۶۷"></label></div><p class="request-field-hint">این اطلاعات فقط برای هماهنگی همین درخواست در نمونهٔ فعلی استفاده می‌شود.</p></section>';
 if(wizard.step===3)return '<section class="request-wizard-panel"><div class="request-wizard-section-heading"><h3>توضیحات</h3><p>اگر نکته‌ای دربارهٔ خدمت یا زمان انتخاب‌شده داری، اینجا بنویس.</p></div><label class="request-textarea-label">توضیحات درخواست<textarea id="request-description" rows="7" placeholder="مثلاً موضوع جلسه یا نکات موردنیاز را بنویس...">'+esc(form.description)+'</textarea></label><p class="request-field-hint">نوشتن توضیحات اختیاری است.</p></section>';
 if(wizard.step===4)return '<section class="request-wizard-panel"><div class="request-wizard-section-heading"><h3>خلاصه هزینه</h3><p>جزئیات درخواست را بررسی کن و سپس به تأیید نهایی برو.</p></div><div class="request-cost-list"><div><span>هزینهٔ خدمت</span><strong>'+fmt(product.value)+' نماد</strong></div><div><span>موجودی قابل استفاده</span><strong>'+fmt(available())+' نماد</strong></div><div class="request-cost-list__remaining"><span>موجودی پس از رزرو</span><strong>'+fmt(Math.max(0,available()-product.value))+' نماد</strong></div></div><div class="request-confirmation-summary"><p><span>زمان انتخاب‌شده</span><strong>'+esc(form.dateLabel)+' · '+esc(form.time)+'</strong></p><p><span>تماس</span><strong>'+esc(form.contactName)+' · '+esc(form.phone)+'</strong></p></div></section>';
 return '<section class="request-wizard-panel"><div class="request-wizard-section-heading"><h3>تأیید نهایی</h3><p>اطلاعات زیر را بررسی کن و ثبت درخواست را نهایی کن.</p></div><div class="request-final-summary"><div><span>خدمت</span><strong>'+esc(product.name)+'</strong></div><div><span>زمان</span><strong>'+esc(form.dateLabel)+' · '+esc(form.time)+'</strong></div><div><span>اطلاعات تماس</span><strong>'+esc(form.contactName)+' · '+esc(form.phone)+'</strong></div><div><span>توضیحات</span><strong>'+esc(form.description.trim()||'توضیحی ثبت نشده است')+'</strong></div><div><span>هزینهٔ رزروشده</span><strong>'+fmt(product.value)+' نماد</strong></div></div><div class="request-final-notice">با ثبت نهایی، درخواست با وضعیت «در انتظار تأیید» ذخیره و هزینهٔ خدمت از موجودی قابل استفاده رزرو می‌شود.</div></section>';
}
function syncRequestInputs(){
 const fieldIds={contactName:'contact-name',phone:'contact-phone',description:'description'};
 ['contactName','phone','description'].forEach(key=>{const input=document.getElementById('request-'+fieldIds[key]);if(input)input.addEventListener('input',event=>{if(requestWizard)requestWizard.form[key]=event.target.value})});
}
function syncRequestFormFromInputs(){
 if(!requestWizard)return;
 const fieldIds={contactName:'contact-name',phone:'contact-phone',description:'description'};
 ['contactName','phone','description'].forEach(key=>{const input=document.getElementById('request-'+fieldIds[key]);if(input)requestWizard.form[key]=input.value});
}
function renderRequestWizard(){
 if(!requestWizard)return;
 const modal=document.querySelector('.modal');if(modal)modal.classList.add('request-modal');
 document.getElementById('modalTitle').textContent='ثبت درخواست خدمت';
 const steps=requestSteps.map((label,index)=>{const step=index+1,state=index+1===requestWizard.step?'active':index+1<requestWizard.step?'complete':'upcoming';return '<li class="request-wizard-step is-'+state+'"'+(state==='active'?' aria-current="step"':'')+'><span class="request-wizard-step-number">'+persianNumber(step)+'</span><span>'+label+'</span></li>'}).join('');
 const isLast=requestWizard.step===requestSteps.length;
 document.getElementById('modalBody').innerHTML='<div class="request-wizard"><ol class="request-wizard-steps" aria-label="مراحل ثبت درخواست">'+steps+'</ol><div class="request-wizard-layout">'+renderRequestSummary(requestWizard.product)+renderRequestStep()+'</div>'+(requestWizard.error?'<p class="request-wizard-error" role="alert">'+esc(requestWizard.error)+'</p>':'')+'<div class="request-wizard-footer"><button class="btn light" type="button" data-request-back>'+(requestWizard.step===1?'انصراف':'بازگشت')+'</button><button class="btn" type="button" '+(isLast?'data-request-submit':'data-request-next')+'>'+(isLast?'ثبت نهایی درخواست':'ادامه')+'</button></div><div class="request-wizard-help"><span aria-hidden="true">i</span><span>اطلاعات درخواست در همین مرورگر ذخیره می‌شود.</span></div></div>';
 syncRequestInputs();
}
function validateRequestStep(){
 if(!requestWizard)return false;
 syncRequestFormFromInputs();
 if(requestWizard.step===2){const form=requestWizard.form,digits=form.phone.replace(/[^0-9۰-۹]/g,'');if(!form.contactName.trim()||digits.length<7){requestWizard.error='نام و شماره تماس را کامل وارد کن.';return false}}
 if(requestWizard.step===4&&available()<requestWizard.product.value){requestWizard.error='موجودی قابل استفاده برای این خدمت کافی نیست.';return false}
 return true;
}
function nextRequestStep(){if(!requestWizard||!validateRequestStep())return renderRequestWizard();requestWizard.error='';requestWizard.step=Math.min(requestSteps.length,requestWizard.step+1);renderRequestWizard()}
function previousRequestStep(){if(!requestWizard)return;if(requestWizard.step===1){close();return}requestWizard.error='';requestWizard.step-=1;renderRequestWizard()}
function nextRequestCode(){const used=new Set(data.orders.map(order=>order.code).filter(Boolean));let serial=Math.max(1000,1000+data.orders.length),code='NM-'+serial;while(used.has(code)){serial+=1;code='NM-'+serial}return code}
function showRequestSuccess(order){
 requestWizard=null;const modal=document.querySelector('.modal');if(modal)modal.classList.add('request-modal');
 document.getElementById('modalTitle').textContent='ثبت درخواست خدمت';
 document.getElementById('modalBody').innerHTML='<div class="request-success" role="status"><div class="request-success-icon" aria-hidden="true">✓</div><h3>درخواست شما با موفقیت ثبت شد</h3><p>کد درخواست: <strong>'+esc(order.code)+'</strong></p><p>وضعیت: <strong>در انتظار تأیید</strong></p><div class="request-success-note">هزینهٔ خدمت در موجودی شما رزرو شد و می‌توانی وضعیت درخواست را از بخش دریافت‌های من پیگیری کنی.</div><button class="btn" type="button" data-request-success="orders">پیگیری درخواست</button></div>';
 back.classList.add('show');document.body.style.overflow='hidden';
}
function submitRequest(){
 if(!requestWizard||requestWizard.step!==requestSteps.length)return;
 syncRequestFormFromInputs();
 const product=requestWizard.product;if(getPendingOrderForProduct(product)){close();go('orders');return}
 if(available()<product.value){requestWizard.step=4;requestWizard.error='موجودی قابل استفاده برای این خدمت کافی نیست.';return renderRequestWizard()}
 const form=requestWizard.form,order={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),code:nextRequestCode(),productId:product.id,name:product.name,seller:product.seller,value:product.value,status:'pending',schedule:{dateKey:form.dateKey,dateLabel:form.dateLabel,time:form.time},contact:{name:form.contactName.trim(),phone:form.phone.trim()},description:form.description.trim()};
 data.orders.unshift(order);recordHistory({type:'order',value:product.value,code:order.code});persist();go('orders');showRequestSuccess(order);
}
function open(title,html){document.getElementById('modalTitle').textContent=title;document.getElementById('modalBody').innerHTML=html;document.querySelector('.modal')?.classList.remove('request-modal');back.classList.add('show');document.body.style.overflow='hidden'}function close(){back.classList.remove('show');document.querySelector('.modal')?.classList.remove('request-modal');requestWizard=null;document.body.style.overflow=''}
function openBuy(n){open('خرید آزمایشی نماد',`<p>این مرحله پرداخت ندارد و فقط رفتار پنل را نشان می‌دهد.</p><div class="summary"><div><span>مقدار انتخاب‌شده</span><b>${fmt(n)} نماد</b></div><div><span>موجودی پس از ثبت نمونه</span><b>${fmt(data.balance+n)} نماد</b></div><div><span>پرداخت واقعی</span><b>انجام نمی‌شود</b></div></div><button class="btn" id="commitBuy">افزودن آزمایشی به پنل</button>`);document.getElementById('commitBuy').onclick=()=>{data.balance+=n;recordHistory({type:'buy',value:n});persist();close();go('home');notice(`${fmt(n)} نماد آزمایشی به پنل اضافه شد.`)}}
function openRequestWizard(product){requestWizard=createRequestWizard(product);open('ثبت درخواست خدمت','');renderRequestWizard()}
function openProduct(id){
 const p=products.find(x=>x.id===id);if(!p)return;const pendingOrder=getPendingOrderForProduct(p);if(pendingOrder){go('orders');return}
 if(available()<p.value){open('دریافت با نماد',`<p>${esc(p.detail)}</p><div class="summary"><div><span>ارائه‌دهنده</span><b>${esc(p.seller)}</b></div><div><span>نیاز به نماد</span><b>${fmt(p.value)}</b></div><div><span>موجودی قابل استفاده</span><b>${fmt(available())}</b></div></div><div class="notice">موجودی کافی نیست. ابتدا نماد آزمایشی تهیه کن.</div><button class="btn" id="needBuy">رفتن به خرید نماد</button>`);const buyButton=document.getElementById('needBuy');if(buyButton)buyButton.onclick=()=>{close();go('buy')};return}
 openRequestWizard(p);
}
function confirmOrder(id){const o=data.orders.find(x=>x.id===id);if(!o||o.status!=='pending')return;open('تأیید دریافت آزمایشی',`<p>در محصول واقعی، فقط پس از دریافت و پذیرش محصول یا خدمت این مرحله انجام می‌شود.</p><div class="summary"><div><span>مورد دریافت</span><b>${esc(o.name)}</b></div><div><span>نماد مصرفی</span><b>${fmt(o.value)}</b></div><div><span>امتیاز نمونهٔ باشگاه</span><b>+ ${fmt(Math.floor(o.value/10))}</b></div></div><button class="btn" id="commitConfirm">دریافت را در نمونه تأیید کن</button>`);document.getElementById('commitConfirm').onclick=()=>{if(data.balance<o.value){close();notice('موجودی کافی نیست.');return}o.status='done';data.balance-=o.value;data.points+=Math.floor(o.value/10);recordHistory({type:'receive',value:o.value});persist();close();go('orders');notice('دریافت نمونه تأیید و امتیاز باشگاه ثبت شد.')}}
window.addEventListener('popstate',()=>renderRoute(parseRoute()));
window.addEventListener('hashchange',()=>{const route=parseRoute();if(route!==page)renderRoute(route)});
const profileButton=document.getElementById('profileButton'),profileMenu=document.getElementById('profileMenu');
function setProfileMenu(open){if(!profileButton||!profileMenu)return;profileButton.setAttribute('aria-expanded',String(open));profileMenu.hidden=!open;if(open)profileMenu.querySelector('[role="menuitem"]')?.focus()}
profileButton?.addEventListener('click',()=>setProfileMenu(profileButton.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',event=>{if(profileMenu&&!profileMenu.hidden&&!event.target.closest('.profile-control'))setProfileMenu(false)});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&profileMenu&&!profileMenu.hidden){setProfileMenu(false);profileButton?.focus()}});
profileMenu?.addEventListener('click',event=>{if(event.target.closest('[data-profile-demo]'))setProfileMenu(false)});
document.querySelector('[data-reset-demo]')?.addEventListener('click',()=>{data=createDefaultData();persist();if(location.hash!=='#/home')history.replaceState({page:'home'},'','#/home');renderRoute('home');notice('نسخهٔ نمایشی به وضعیت شروع بازگشت.')});
document.querySelector('[data-language-demo]')?.addEventListener('click',()=>notice('نسخهٔ انگلیسی در این نمونه فعال نیست.'));
document.addEventListener('click',e=>{
 const dateButton=e.target.closest('[data-request-date]');if(dateButton&&requestWizard){const selected=requestWizard.dates.find(date=>date.key===dateButton.dataset.requestDate);if(selected){requestWizard.form.dateKey=selected.key;requestWizard.form.dateLabel=selected.dateLabel;requestWizard.error='';renderRequestWizard()}return}
 const timeButton=e.target.closest('[data-request-time]');if(timeButton&&requestWizard){requestWizard.form.time=timeButton.dataset.requestTime;requestWizard.error='';renderRequestWizard();return}
 const backButton=e.target.closest('[data-request-back]');if(backButton){previousRequestStep();return}
 const nextButton=e.target.closest('[data-request-next]');if(nextButton){nextRequestStep();return}
 const submitButton=e.target.closest('[data-request-submit]');if(submitButton){submitRequest();return}
 const successButton=e.target.closest('[data-request-success]');if(successButton){close();go(successButton.dataset.requestSuccess);return}
 const b=e.target.closest('[data-page],[data-go],[data-buy],[data-product],[data-confirm]');if(!b)return;if(b.dataset.page)go(b.dataset.page);else if(b.dataset.go)go(b.dataset.go);else if(b.dataset.buy)openBuy(Number(b.dataset.buy));else if(b.dataset.product)openProduct(b.dataset.product);else if(b.dataset.confirm)confirmOrder(b.dataset.confirm)
});document.getElementById('close').onclick=close;back.onclick=e=>{if(e.target===back)close()};document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});initializeRoute();

