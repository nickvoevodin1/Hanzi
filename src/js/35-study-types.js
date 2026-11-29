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
function openFreeDeck(cards,radicals){
  if(!cards.length)return;
  const state=recallState();
  go('cards',{free:true,radicals,deck:state.mix?shuffle(cards):cards,index:0,facing:state.facing==='ru'?'ru':'han',format:2,remembered:0,forgotten:0});
}
function setFreeCardTask(route){
  const entry=route.deck[route.index];
  if(!entry){route.practice=null;return;}
  route.practice={
    free:true,lesson:entry.lesson,radicals:route.radicals,facing:route.facing,
    current:{k:entry.key,skill:route.facing==='ru'?'write':'flip'},revealed:false
  };
}
function advanceFreeCard(session,grade){
  const route=State.route;
  if(session!==route.practice)return;
  if(grade===3)route.remembered++;
  if(grade===1)route.forgotten++;
  route.index++;
  setFreeCardTask(route);
  render();
}
function prepareFreeDeck(route){
  if(route.format!==2){
    route.deck ||= route.keys?.map(key=>({lesson:route.lesson,key}))||[];
    route.facing=route.facing==='ru'?'ru':'han';
    route.index ||= 0;
    Object.assign(route,{format:2,remembered:0,forgotten:0,practice:null});
  }
  if(!route.practice)setFreeCardTask(route);
}
function viewFreeCards(view){
  const route=State.route;
  if(route.practice)return recallSessionView(view);
  const back=el('button','back','‹ К карточкам');back.onclick=()=>go('cards');view.appendChild(back);
  if(!route.deck.length)return;
  const result=el('section','hero');
  result.append(el('h1','','Колода пройдена'),
    el('p','note',`Вспомнил · ${route.remembered}　 Не вспомнил · ${route.forgotten}`));
  const again=el('button','btn','Начать заново');
  again.onclick=()=>openFreeDeck(route.deck,route.radicals);result.appendChild(again);view.appendChild(result);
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
