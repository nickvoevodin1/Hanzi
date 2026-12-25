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
function repeatDecks(){return lessonExtras(18);}
function repeatDeckCards(ids){
  const seen=new Set(),cards=[];
  for(const deck of repeatDecks()){
    if(ids&&!ids.includes(deck.id))continue;
    for(const w of deck.words){
      if(seen.has(w.key))continue;
      seen.add(w.key);
      cards.push({lesson:WORD_L[w.key]||18,key:w.key,hz:w.d||w.s,py:w.p,ru:w.textbook?w.ru:meaning(w),repeatId:deck.id,label:deck.title});
    }
  }
  return cards;
}
function startRepeatCards(ids){
  openFreeDeck(repeatDeckCards(ids),false);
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
    free:true,lesson:entry.lesson,label:entry.label,radicals:route.radicals,facing:writing?'ru':'han',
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
const EXAM2021_WORDS=['告诉','回国','还','教','休息','喜欢','写字','跳舞','做','用','看朋友','明年','昨天','前','晚上','有时候','一定','那','岁半','星期','新','事儿','约会','教授','孩子','笔','古典音乐','现代音乐','大学','中文系','北京','俄罗斯','张'];
function customDeckEntry(s){
  if(!s)return null;
  s=s.trim();
  const w=BYK[s]||BYS[s];
  if(w)return {key:w.key,lesson:WORD_L[w.key]||0,hz:w.d||w.s,py:w.p,ru:w.textbook?w.ru:meaning(w)};
  if(s.startsWith('c:')&&s.length>2)return {key:s,lesson:CHAR_L[s.slice(2)]||0,hz:s.slice(2),py:charPy(s.slice(2)),ru:charRu(s.slice(2))};
  const chars=uniq(hanOf(s));
  if(chars.length===1)return {key:'c:'+chars[0],lesson:CHAR_L[chars[0]]||0,hz:chars[0],py:charPy(chars[0]),ru:charRu(chars[0])};
  if(chars.length)return {key:'custom:'+s,lesson:0,hz:s,py:'',ru:''};
  return null;
}
function exam2021Deck(){
  const deck=[];for(const s of EXAM2021_WORDS){
    if(s==='还'){deck.push(customDeckEntry('还:hái'));continue;}
    const exact=BYS[s];
    if(exact){deck.push(customDeckEntry(s));continue;}
    for(const ch of uniq(hanOf(s))){const entry=customDeckEntry('c:'+ch);if(entry)deck.push(entry);}
  }
  return uniq(deck.map(x=>x.key)).map(key=>deck.find(x=>x.key===key)).filter(Boolean);
}
function addCustomDeckEntry(entry){
  if(!entry)return;
  const state=recallState();
  if(!state.customDeck.some(x=>x.key===entry.key))state.customDeck.push(entry);
  save('meta');
}
function appendDeckControls(view,state){
  const facing=el('select');facing.setAttribute('aria-label','Начать с');
  for(const [value,label]of [['han','Начать с иероглифов'],['ru','Начать с перевода']]){
    const option=el('option','',label);option.value=value;facing.appendChild(option);
  }
  facing.value=state.facing==='ru'?'ru':'han';facing.onchange=()=>{state.facing=facing.value;save('meta');};view.appendChild(facing);
  const label=el('label','deck-switch'),mix=el('input');mix.type='checkbox';mix.checked=!!state.mix;
  mix.onchange=()=>{state.mix=mix.checked;save('meta');};
  label.append(el('span','','Перемешать карточки'),mix,el('i'));view.appendChild(label);
}
function viewRecallCards(screen){
  const view=el('div','view study-cards-view');screen.appendChild(view);
  if(State.route.free)return viewFreeCards(view);
  const state=recallState(),custom=!!state.customDeckMode,repeat=!custom&&!!state.repeatDeckMode,radicals=!custom&&!repeat&&!!state.radicalDeck;
  const available=Array.from({length:NL},(_,i)=>i+1).filter(n=>!radicals||recallLessonKeys(n).length);
  const selected=radicals?(state.radicalLessons??[state.radicalLesson||1]):(state.lessons.length?state.lessons:state.wordDeckSelectionSet?[]:[1]);
  const lessons=available.filter(n=>selected.includes(n));
  view.appendChild(el('h1','','Карточки'));
  view.appendChild(el('p','note','Два круга в разных направлениях. В конце каждого круга повторишь карточки с ошибками.'));
  const decks=el('div','deck-tabs');
  for(const [mode,label,icon]of [['words','Слова по урокам','books'],['radicals','Ключи по урокам','split'],['repeat','Тематические','cycle'],['custom','Мой набор','cards']]){
    const active=mode==='custom'?custom:mode==='repeat'?repeat:mode==='radicals'?radicals:!custom&&!repeat&&!radicals;
    const button=el('button','deck-tab'+(active?' on':''),IC(icon,20)+'<span>'+label+'</span>');
    button.setAttribute('aria-pressed',String(active));
    button.onclick=()=>{state.customDeckMode=mode==='custom';state.repeatDeckMode=mode==='repeat';state.radicalDeck=mode==='radicals';save('meta');render();};decks.appendChild(button);
  }
  view.appendChild(decks);
  if(repeat){
    const groups=repeatDecks(),allIds=groups.map(g=>g.id);
    const getSelected=()=>allIds.filter(id=>(Array.isArray(state.repeatDecks)?state.repeatDecks:[allIds[0]]).includes(id));
    const head=el('div','deck-repeat-head'),toggleAll=el('button','linkbtn','');
    head.append(el('span','note','7 колод по лексике уроков 3–18'),toggleAll);
    view.appendChild(head);
    const list=el('div','deck-repeats'),inputs=[];
    const start=el('button','btn','Начать тренировку'),count=el('p','note deck-count');
    const updateRepeat=()=>{
      const ids=getSelected(),cards=repeatDeckCards(ids),n=cards.length;
      inputs.forEach(({id,input})=>{input.checked=ids.includes(id);});
      toggleAll.textContent=ids.length===allIds.length?'Сбросить':'Выбрать все';
      start.disabled=n===0;
      count.textContent=n?n+' '+plural(n,'карточка','карточки','карточек'):'Выбери хотя бы одну колоду';
    };
    for(const g of groups){
      const row=el('label','deck-repeat'),input=el('input');
      input.type='checkbox';input.checked=getSelected().includes(g.id);
      input.setAttribute('aria-label',g.title);
      input.onchange=()=>{
        const before=getSelected();
        state.repeatDecks=allIds.filter(id=>id===g.id?input.checked:before.includes(id));
        save('meta');updateRepeat();
      };
      const body=el('span','deck-repeat-body',`<span class="deck-repeat-check" aria-hidden="true">✓</span><b>${esc(g.title)}</b><small>${g.words.length} ${plural(g.words.length,'слово','слова','слов')}</small>`);
      row.append(input,body);list.appendChild(row);inputs.push({id:g.id,input});
    }
    toggleAll.onclick=()=>{
      state.repeatDecks=getSelected().length===allIds.length?[]:allIds.slice();
      save('meta');updateRepeat();
    };
    view.appendChild(list);
    appendDeckControls(view,state);
    start.onclick=()=>startRepeatCards(getSelected());
    updateRepeat();view.append(count,start);
    return;
  }
  if(custom){
    const preset=el('button','btn','Контрольная 20–21 · добавить слова');
    preset.onclick=()=>{for(const entry of exam2021Deck())addCustomDeckEntry(entry);render();toast('Слова контрольной добавлены в мой набор');};
    view.appendChild(preset);
    const lessonRow=el('div','actionrow'),lessonSelect=el('select');
    lessonSelect.setAttribute('aria-label','Урок для добавления в набор');
    for(let L=1;L<=NL;L++){const o=el('option','',`Урок ${L}`);o.value=String(L);lessonSelect.appendChild(o);}
    for(const g of repeatDecks()){const o=el('option','',g.title);o.value=g.id;lessonSelect.appendChild(o);}
    const addLesson=el('button','btn ghost','Добавить весь урок');
    addLesson.onclick=()=>{
      const val=lessonSelect.value;
      if(val.startsWith('repeat')){
        const cards=repeatDeckCards([val]);let n=0;
        for(const c of cards)if(!state.customDeck.some(x=>x.key===c.key)){state.customDeck.push({key:c.key,lesson:c.lesson,hz:c.hz,py:c.py,ru:c.ru});n++;}
        save('meta');render();toast(n?'Добавлено слов: '+n:'Колода уже добавлена');return;
      }
      const L=+val;if(!lessonWords(L).length){toast('В этом уроке нет основных слов');return;}let n=0;
      for(const w of lessonWords(L)){const entry=customDeckEntry(w.key);if(entry&&!state.customDeck.some(x=>x.key===entry.key)){state.customDeck.push(entry);n++;}}
      save('meta');render();toast(n?'Добавлено слов: '+n:'Урок уже добавлен');
    };
    lessonRow.append(lessonSelect,addLesson);view.appendChild(lessonRow);
    const search=el('input','search');search.placeholder='Добавить отдельное слово или иероглиф…';search.setAttribute('aria-label','Поиск слова для набора');
    view.appendChild(search);
    const result=el('div','rowlist');
    const run=()=>{
      result.innerHTML='';
      const q=search.value.trim().toLowerCase();
      if(!q)return;
      const qt=studySearchText(q);
      const hits=WORDS.filter(w=>w.s.includes(q)||w.p.toLowerCase().includes(q)||(qt&&studySearchText(w.p).includes(qt))||w.ru?.toLowerCase().includes(q)).sort((a,b)=>a.s.length-b.s.length).slice(0,30);
      const chars=Object.keys(CHARS).filter(ch=>ch.includes(q)||(qt&&studySearchText(charPy(ch)).includes(qt))||charRu(ch).toLowerCase().includes(q)).slice(0,12);
      for(const w of hits){const entry=customDeckEntry(w.key);if(!entry)continue;const row=el('button','row',`<span class="ri han">${esc(entry.hz)}</span><div class="tt"><b>${esc(entry.ru)}</b><small>${pinyinHTML(entry.py)}</small></div>`);row.onclick=()=>{addCustomDeckEntry(entry);run();toast('Добавлено: '+entry.hz)};result.appendChild(row);}
      for(const ch of chars){const entry=customDeckEntry('c:'+ch);if(!entry||hits.some(w=>w.s===ch))continue;const row=el('button','row',`<span class="ri han">${esc(ch)}</span><div class="tt"><b>${esc(charRu(ch))}</b><small>${pinyinHTML(charPy(ch))}</small></div>`);row.onclick=()=>{addCustomDeckEntry(entry);run();toast('Добавлено: '+ch)};result.appendChild(row);}
    };
    search.oninput=run;view.append(search,result);
    view.appendChild(el('h2','title','Карточки в наборе'));
    const list=el('div','rowlist');
    if(!state.customDeck.length)list.appendChild(el('div','empty','Набор пуст'));
    for(const entry of state.customDeck){
      const row=el('div','row',`<span class="ri han">${esc(entry.hz)}</span><div class="tt"><b>${esc(entry.ru||'Иероглифы для повторения')}</b><small>${pinyinHTML(entry.py)}</small></div>`);
      const remove=el('button','linkbtn','Удалить');remove.onclick=()=>{state.customDeck=state.customDeck.filter(x=>x.key!==entry.key);save('meta');render();};row.appendChild(remove);list.appendChild(row);
    }
    view.appendChild(list);
    appendDeckControls(view,state);
    const start=el('button','btn','Начать мой набор');start.disabled=!state.customDeck.length;
    start.onclick=()=>openFreeDeck(state.customDeck.map(x=>({...x})),false,state.facing||'han');
    view.appendChild(start);
    return;
  }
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
  appendDeckControls(view,state);
  start.onclick=()=>{state.lessonPickerOpen=false;save('meta');startFreeCards(available.filter(n=>selectedForDeck().includes(n)),radicals);};
  update();view.append(count,start);
}
