/*==================================================================
  РОУТЕР И НАВИГАЦИЯ: Путь · Карточки · Поиск; старые маршруты для продолжения сохранены
==================================================================*/
const TAB_OF={path:'path',play:'path',practice:'practice',cards:'cards',study:'cards',session:'practice',decomp:'practice',sent:'practice',addsent:'practice',
  classroom:'path',notebook:'practice',memory:'practice',exam:'exam',dictation:'exam',grammar:'practice',mock:'exam',tests:'practice',test:'practice',keys:'dict',radical:'dict',reports:'practice',
  dict:'dict',list:'dict',lessons:'dict',lesson:'dict',extra:'dict',strokes:'dict',progress:'progress',settings:'settings',knownCheck:'settings'};
function go(name,params){
  State.route={name,...params}; if(TAB_OF[name]) State.tab=TAB_OF[name];
  closeSheet(); hideFB(); clearTimeout(playT); Speech.stop(); if(typeof stopClassListening==='function') stopClassListening(); render(); window.scrollTo(0,0);
}
// One same-page history entry keeps Android Back inside the installed app.
function startAppBack(){
  const key='hanziBack';
  const arm=()=>{
    if(history.state?.[key]==='active')return;
    history.replaceState({...history.state,[key]:'base'},'');
    history.pushState({[key]:'active'},'');
  };
  window.addEventListener('popstate',e=>{
    if(e.state?.[key]!=='base')return;
    arm();
    if(!$('#sheet').hidden){closeSheet();return;}
    const menu=$('#screen .app-menu[open], #screen .recall-lesson-picker[open]');
    if(menu){menu.open=false;menu.querySelector('summary').focus({preventScroll:true});return;}
    const back=$('#screen button.back');
    if(back){back.click();return;}
    if(State.route.name==='path')return;
    const tab=TAB_OF[State.route.name];
    go(tab&&tab!==State.route.name?tab:'path');
  });
  arm();
}
// Keep the select as the form value and use the app's menu for interaction.
function styleSelect(select){
  if(select.multiple||select.size>1)return;
  const menu=el('details','app-menu'),summary=el('summary','menu-trigger'),options=el('div','app-menu-options');
  const label=select.getAttribute('aria-label')||select.closest('label')?.querySelector('b')?.textContent||'Выбрать';
  const caption=el('span','',''),value=el('small','','');
  caption.textContent=label;summary.append(caption,value);
  const buttons=Array.from(select.options,(option,index)=>{
    const b=el('button','app-menu-option');b.type='button';b.textContent=option.text; b.disabled=option.disabled;
    b.onclick=()=>{
      menu.open=false;summary.focus();
      if(select.selectedIndex===index)return;
      select.selectedIndex=index;select.dispatchEvent(new Event('change',{bubbles:true}));
    };
    options.appendChild(b);return b;
  });
  const update=()=>{
    value.textContent=select.selectedOptions[0]?.text||'';
    buttons.forEach((b,index)=>b.setAttribute('aria-pressed',String(index===select.selectedIndex)));
    if(select.disabled)menu.open=false;
    summary.tabIndex=select.disabled?-1:0;summary.setAttribute('aria-disabled',String(select.disabled));
  };
  summary.onclick=e=>{
    if(select.disabled){e.preventDefault();return;}
    if(!menu.open)document.querySelectorAll('.app-menu[open]').forEach(other=>{if(other!==menu)other.open=false;});
  };
  menu.onkeydown=e=>{
    if(e.key==='Escape'&&menu.open){e.stopPropagation(); menu.open=false; summary.focus();}
  };
  select.addEventListener('change',update);
  menu.append(summary,options);select.after(menu);select.hidden=true;update();
}
document.addEventListener('click',e=>{
  document.querySelectorAll('.app-menu[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false;});
});
function render(){
  if(State.meta.day!==todayStr()){ State.meta.day=todayStr(); applyFreezes(); save('meta'); }
  if(State.route.name==='cards'||State.route.name==='study'){
    if(State.route.free)prepareFreeDeck(State.route);
    else if(State.route.staged||State.route.run)State.route={name:'cards'};
  }
  document.body.classList.toggle('focus',['play','session'].includes(State.route.name));
  document.body.classList.toggle('recall-writing',['cards','study'].includes(State.route.name)&&State.route.free&&State.route.practice?.current?.skill==='write'&&!State.route.practice.revealed);
  document.body.classList.toggle('notebook-focus',State.route.name==='notebook'&&!!State.route.practice);
  document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.nav===State.tab));
  renderTop();
  const V={path:viewPath,exam:viewExam,classroom:viewClassroom,notebook:viewNotebook,play:viewPlay,practice:viewPractice,memory:viewMemory,dictation:viewDictation,grammar:viewGrammar,cards:viewRecallCards,study:viewRecallCards,decomp:viewDecomp,sent:viewSent,addsent:viewAddSent,mock:viewMock,reports:viewReports,
    lessons:viewLessons,lesson:viewLesson,extra:viewExtra,strokes:viewStrokes,card:viewCard,session:viewSession,draw:viewDraw,
    tests:viewTests,test:viewTest,keys:viewKeys,radical:viewRadical,dict:viewDict,list:viewList,progress:viewProgress,settings:viewSettings,knownCheck:viewKnownCheck};
  const s=$('#screen'); s.innerHTML=''; (V[State.route.name]||viewPath)(s);
  s.querySelectorAll('select').forEach(styleSelect);
  Resume.later();
}
$('#nav').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) go(b.dataset.nav); });
$('#stStreak').onclick=$('#stFreeze').onclick=$('#stRing').onclick=()=>go('progress');
$('#logo').onclick=()=>go('path');
document.querySelectorAll('[data-ic]').forEach(e=>{ e.innerHTML=IC(e.dataset.ic,28); });
// Клавиатура: Пробел/Enter — показать/дальше, 1/← и 2/→ — оценка, 1–4 — варианты, Backspace — отменить
document.addEventListener('keydown',e=>{
  if(e.target&&(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.closest?.('.app-menu,.recall-lesson-picker'))) return;
  if(!$('#sheet').hidden){ if(e.key==='Escape') closeSheet(); return; }
  const fb=$('#fb'), scr=fb.hidden?$('#screen'):fb; let b=null;
  if(/^[1-4]$/.test(e.key)) b=scr.querySelector('[data-ch="'+e.key+'"]');
  if(!b){ const k={' ':'space','Enter':'space','1':'1','2':'2','ArrowLeft':'1','ArrowRight':'2','Backspace':'undo'}[e.key];
    if(k) b=scr.querySelector('[data-key="'+k+'"]'); }
  if(b&&!b.disabled){ e.preventDefault(); if(document.activeElement&&document.activeElement.blur) document.activeElement.blur(); b.click(); }
});
