/* Постоянные карточки по учебнику и пособию. */
function deckWords(lesson,keys){
  if(!keys)return textbookWords(lesson);
  return recallLessonKeys(lesson).map(key=>{
    const info=recallInfo(key);
    return {key,d:info.hz,p:info.py,ru:info.ru};
  });
}
function startFreeCards(lessons,radicals=false){
  const cards=lessons.flatMap(lesson=>deckWords(lesson,radicals).map(w=>({lesson,key:w.key})));
  openFreeDeck(cards,radicals);
}
function openFreeDeck(cards,radicals,facing=recallState().facing){
  if(!cards.length)return;
  go('cards',{free:true,radicals,deck:recallState().mix?shuffle(cards):cards,facing});
}
function setFreeCardTask(route){
  const position=route.retryOrder?route.retryOrder[route.index]:route.index;
  const entry=route.deck[position];
  if(!entry||route.round>2){route.practice=null;return;}
  const writing=route.round===1?route.facing==='ru':route.facing==='han';
  route.practice={
    free:true,lesson:entry.lesson,radicals:route.radicals,facing:writing?'ru':'han',
    current:{k:entry.key,skill:writing?'write':'flip'},revealed:false
  };
}
function advanceFreeCard(session,grade){
  const route=State.route;
  if(session!==route.practice)return;
  if(!route.retryOrder){
    if(grade===3)route.remembered++;
    if(grade===1)route.forgotten++;
  }
  if(grade===0)route.skipped++;
  if(grade===1)route.missed.push(route.retryOrder?route.retryOrder[route.index]:route.index);
  route.index++;
  if(route.index===(route.retryOrder||route.deck).length){
    route.index=0;
    route.retryOrder=route.missed.length?route.missed:null;
    route.missed=[];
    if(!route.retryOrder)route.round++;
  }
  setFreeCardTask(route);
  render();window.scrollTo(0,0);
}
function prepareFreeDeck(route){
  if(route.format!==3){
    route.deck ||= route.keys?.map(key=>({lesson:route.lesson,key}))||[];
    route.facing=route.facing==='ru'?'ru':'han';
    Object.assign(route,{format:3,round:1,index:0,retryOrder:null,missed:[],remembered:0,forgotten:0,skipped:0,practice:null});
  }
  if(!route.practice)setFreeCardTask(route);
}
function viewFreeCards(view){
  const route=State.route;
  if(route.practice)return recallSessionView(view);
  const back=el('button','back','‹ К карточкам');back.onclick=()=>go('cards');view.appendChild(back);
  if(!route.deck.length)return;
  const result=el('section','hero');
  result.append(el('h1','','Оба круга пройдены'),
    el('p','note',`С первой попытки: ${route.remembered} из ${route.deck.length*2}`));
  if(route.forgotten)result.appendChild(el('p','note','Ошибок на первом проходе: '+route.forgotten));
  if(route.skipped)result.appendChild(el('p','note','Пропущено из-за недоступной проверки письма: '+route.skipped));
  const again=el('button','btn','Начать заново');
  again.onclick=()=>openFreeDeck(route.deck,route.radicals,route.facing);result.appendChild(again);view.appendChild(result);
}
function recallCycleBanner(){
  const card=el('section','hero study-cycle-banner');
  card.appendChild(el('h2','','Карточки'));
  card.appendChild(el('p','note','Выбери уроки и вспоминай слова или пиши их по переводу.'));
  const open=el('button','btn','Открыть карточки');open.onclick=()=>go('cards');card.appendChild(open);return card;
}
function viewRecallCards(screen){
  const view=el('div','view study-cards-view');screen.appendChild(view);
  if(State.route.free)return viewFreeCards(view);
  const state=recallState(),radicals=!!state.radicalDeck;
  const available=Array.from({length:NL},(_,i)=>i+1).filter(n=>!radicals||recallLessonKeys(n).length);
  const selected=radicals?(state.radicalLessons??[state.radicalLesson||1]):(state.lessons.length?state.lessons:state.wordDeckSelectionSet?[]:[1]);
  const lessons=available.filter(n=>selected.includes(n));
  view.appendChild(el('h1','','Карточки'));
  view.appendChild(el('p','note','Два круга в разных направлениях. В конце каждого круга повторишь карточки с ошибками.'));
  const decks=el('div','deck-tabs');
  for(const [isRadical,label,icon]of [[false,'Слова по урокам','books'],[true,'Ключи по урокам','split']]){
    const button=el('button','deck-tab'+(isRadical===radicals?' on':''),IC(icon,20)+'<span>'+label+'</span>');
    button.setAttribute('aria-pressed',String(isRadical===radicals));
    button.onclick=()=>{state.radicalDeck=isRadical;save('meta');render();};decks.appendChild(button);
  }
  view.appendChild(decks);
  const picker=el('details','recall-lesson-picker');picker.open=!!state.lessonPickerOpen;
  picker.ontoggle=()=>{if(picker.isConnected)state.lessonPickerOpen=picker.open;};
  const summary=el('summary','menu-trigger');
  summary.append(el('span','','Выбрать уроки'),el('small','',lessons.length?lessons.join(', '):'Уроки не выбраны'));
  picker.appendChild(summary);
  const choices=el('div','deck-lessons');picker.appendChild(choices);
  const start=el('button','btn','Начать тренировку'),count=el('p','note deck-count');
  const selectedForDeck=()=>radicals?(state.radicalLessons??selected):(state.wordDeckSelectionSet?state.lessons:selected);
  const update=()=>{
    const selection=available.filter(n=>selectedForDeck().includes(n));
    const n=selection.reduce((total,L)=>total+deckWords(L,radicals).length,0);start.disabled=n===0;
    count.textContent=n?n+' '+plural(n,'карточка','карточки','карточек'):'Выбери хотя бы один урок';
    summary.querySelector('small').textContent=selection.join(', ')||'Уроки не выбраны';
  };
  for(const number of available){
    const label=el('label','deck-lesson'),input=el('input');
    input.type='checkbox';input.checked=lessons.includes(number);
    input.setAttribute('aria-label','Урок '+number);
    input.onchange=()=>{
      const before=selectedForDeck(),selection=available.filter(n=>n===number?input.checked:before.includes(n));
      if(radicals)state.radicalLessons=selection;
      else{state.lessons=selection;state.wordDeckSelectionSet=true;}
      state.lessonPickerOpen=picker.open;
      save('meta');update();
    };
    label.append(input,el('span','',String(number)));choices.appendChild(label);
  }
  view.appendChild(picker);
  const facing=el('select');facing.setAttribute('aria-label','Начать с');
  for(const [value,label]of [['han','Начать с иероглифов'],['ru','Начать с перевода']]){
    const option=el('option','',label);option.value=value;facing.appendChild(option);
  }
  facing.value=state.facing==='ru'?'ru':'han';facing.onchange=()=>{state.facing=facing.value;save('meta');};view.appendChild(facing);
  const label=el('label','deck-switch'),mix=el('input');mix.type='checkbox';mix.checked=!!state.mix;
  mix.onchange=()=>{state.mix=mix.checked;save('meta');};
  label.append(el('span','','Перемешать карточки'),mix,el('i'));view.appendChild(label);
  start.onclick=()=>{state.lessonPickerOpen=false;save('meta');startFreeCards(available.filter(n=>selectedForDeck().includes(n)),radicals);};
  update();view.append(count,start);
}
