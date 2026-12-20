/* Контрольная и проверочная — личная работа с загруженными предложениями. */
function examState(){
  if(!State.meta.exam||typeof State.meta.exam!=='object'||Array.isArray(State.meta.exam)) State.meta.exam={};
  return State.meta.exam;
}
function examPracticeParse(){
  const zh=(document.querySelector('[data-exam-zh]')?.value||'').split(/\n+/).map(s=>s.trim()).filter(Boolean);
  const ru=(document.querySelector('[data-exam-ru]')?.value||'').split(/\n+/).map(s=>s.trim()).filter(Boolean);
  if(!zh.length||!ru.length||zh.length!==ru.length) return [];
  return zh.map((text,i)=>({zh:text,ru:ru[i]}));
}
function examPracticeStart(pairs){
  if(!pairs.length){toast('Добавь одинаковое число китайских и русских строк');return;}
  const m=examState();
  m.practice={
    pairs:pairs.slice(),round:0,current:0,
    queue:pairs.map((pair,index)=>({pair,index,direction:'zhru'})),
    repeatQueue:[],errors:{},revealed:false,input:'',mist:0,finished:false
  };
  save('meta');go('exam',{practiceRun:true});
}
function examPracticeAdvance(){
  const m=examState(),p=m.practice;if(!p||p.finished)return;
  p.current++;
  if(p.current>=p.queue.length){
    if(p.round===0){
      p.round=1;p.current=0;p.queue=p.pairs.map((pair,index)=>({pair,index,direction:'ruzh'}));
      p.revealed=false;p.input='';p.mist=0;
    }else if(p.round===1&&p.repeatQueue.length){
      p.round=2;p.current=0;p.queue=p.repeatQueue.splice(0);
      p.revealed=false;p.input='';p.mist=0;
    }else{
      p.finished=true;p.ended=Date.now();
    }
  }else{
    p.revealed=false;p.input='';p.mist=0;
  }
  save('meta');render();
}
function examPracticeGrade(grade){
  const m=examState(),p=m.practice;if(!p||p.finished||!p.revealed)return;
  const item=p.queue[p.current];if(!item)return;
  D().t++;if(grade>=2){D().ok++;addXP(2);}
  p.errors=p.errors||{};
  const key=item.index+'|'+item.direction;
  p.errors[key]=(p.errors[key]||0)+(grade===0?1:grade===1?0.5:0);
  if(grade<2&&p.round<2)p.repeatQueue.push({...item});
  examPracticeAdvance();
}
function examPracticeReveal(){
  const m=examState(),p=m.practice;if(!p||p.finished)return;
  p.revealed=true;save('meta');render();
}
async function examPracticeWriter(host,item){
  const chars=(item.pair.zh.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g)||[]);
  if(!chars.length||typeof HanziWriter==='undefined'){
    const input=el('textarea','tinput');input.placeholder='Напиши китайское предложение здесь';
    input.value=examState().practice.input||'';input.oninput=()=>{examState().practice.input=input.value;save('meta');};host.appendChild(input);
    const next=el('button','btn','Сверить ответ');next.onclick=examPracticeReveal;host.appendChild(next);return;
  }
  if(window.HZREADY) await window.HZREADY;
  let i=0,mist=0,settled=false;
  const mount=async()=>{
    if(!host.isConnected)return;
    const f=chars[i];host.innerHTML='';
    const pad=el('div','recall-pad');pad.style.width='100%';pad.style.maxWidth='360px';pad.style.aspectRatio='1';host.appendChild(pad);
    const cap=el('p','recall-stroke-note','Знак '+(i+1)+' из '+chars.length+' · пиши без подсказки по памяти');host.appendChild(cap);
    let data=window.HZDATA?.[f];if(!data){try{data=await hwLoad(f);}catch(e){data=null;}}
    if(!data||!pad.isConnected){
      const next=el('button','btn','Показать образец ответа');next.onclick=examPracticeReveal;host.appendChild(next);return;
    }
    const size=pad.clientWidth||Math.min(360,(window.innerWidth||390)-64);
    try{
      const hw=HanziWriter.create(pad,f,{width:size,height:size,padding:12,showCharacter:false,showOutline:false,
        strokeColor:HWC.stroke,outlineColor:HWC.outline,drawingColor:HWC.draw,drawingWidth:6,highlightColor:HWC.hl,
        charDataLoader:(ch,ok)=>ok(data),acceptBackwardsStrokes:false,leniency:1});
      hw.quiz({showHintAfterMisses:Infinity,acceptBackwardsStrokes:false,leniency:1,
        onMistake:()=>{mist++;cap.textContent='Черта написана неверно — попробуй снова';},
        onCorrectStroke:st=>{cap.textContent=st.strokesRemaining?'Верно · осталось черт: '+st.strokesRemaining:'Знак завершён';},
        onComplete:()=>{
          i++;
          if(i<chars.length){mount();return;}
          if(settled)return;settled=true;
          const p=examState().practice;p.mist=mist;p.revealed=true;save('meta');render();
        }});
    }catch(e){
      host.replaceChildren(el('p','note','Данные для этого знака недоступны'));
      const next=el('button','btn','Показать образец ответа');next.onclick=examPracticeReveal;host.appendChild(next);
    }
  };
  mount();
}
function examPracticeGrades(host){
  const row=el('div','study-grades');
  for(const [grade,label]of [[2,'Написано верно'],[1,'Частично верно'],[0,'Неверно']]){
    const b=el('button',grade===2?'btn':'btn ghost',label);b.onclick=()=>examPracticeGrade(grade);row.appendChild(b);
  }host.appendChild(row);
}
function viewExam(s){
  const v=el('div','view');s.appendChild(v);
  const m=examState();
  v.appendChild(el('h1','','Контрольная'));
  const tabs=el('div','deck-tabs');
  const tab=m.section==='mock'?'mock':'practice';
  for(const [id,label,icon]of [['practice','Проверочная','pencil'],['mock','Контрольная','trophy']]){
    const b=el('button','deck-tab'+(tab===id?' on':''),IC(icon,20)+'<span>'+label+'</span>');
    b.onclick=()=>{m.section=id;save('meta');render();};tabs.appendChild(b);
  }v.appendChild(tabs);
  if(tab==='mock'){
    const hero=el('section','hero');hero.appendChild(el('h2','','Контрольная'));hero.appendChild(el('p','note','Раздел в разработке.'));
    v.appendChild(hero);return;
  }
  const p=m.practice;
  if(p&&!p.finished&&State.route.practiceRun){examPracticeRun(v,p);return;}
  if(p&&!p.finished){
    const resume=el('button','btn blue','Продолжить проверочную');
    resume.onclick=()=>go('exam',{practiceRun:true});v.appendChild(resume);
  }
  v.appendChild(el('p','note','Загрузите много пар предложений: по одной русской и китайской строке на предложение. Сначала пойдёт перевод с китайского на русский, затем второй круг — с русского на китайский.'));
  v.appendChild(el('p','eyebrow','Китайский текст'));
  const zh=el('textarea','tinput');zh.setAttribute('data-exam-zh','');zh.setAttribute('aria-label','Китайские предложения');zh.placeholder='Китайские предложения, по одному в строке';zh.value=p?.pairs?.length?p.pairs.map(x=>x.zh).join('\n'):'';
  v.appendChild(zh);
  v.appendChild(el('p','eyebrow','Русский перевод'));
  const ru=el('textarea','tinput');ru.setAttribute('data-exam-ru','');ru.setAttribute('aria-label','Русские предложения');ru.placeholder='Русские предложения, по одному в строке';ru.value=p?.pairs?.length?p.pairs.map(x=>x.ru).join('\n'):'';
  v.appendChild(ru);
  const start=el('button','btn','Начать проверочную');start.style.marginTop='12px';start.onclick=()=>examPracticeStart(examPracticeParse());v.appendChild(start);
  if(p?.finished){
    const hero=el('section','hero');hero.appendChild(el('h2','','Проверочная завершена'));hero.appendChild(el('p','note','Предложения с ошибками сохранены для повторения.'));
    v.appendChild(hero);
  }
}
function examPracticeRun(v,p){
  if(p.finished){
    v.appendChild(el('h1','','Проверочная завершена'));
    const done=el('button','btn','К загрузке предложений');done.onclick=()=>go('exam');v.appendChild(done);return;
  }
  const item=p.queue[p.current];if(!item)return;
  const back=el('button','back','‹ Сохранить и выйти');back.onclick=()=>go('exam');v.appendChild(back);
  v.appendChild(el('p','eyebrow',(p.round===0?'Круг 1 · китайский → русский':p.round===1?'Круг 2 · русский → китайский':'Повторение ошибок')+' · '+(p.current+1)+' / '+p.queue.length));
  v.appendChild(el('div','progress',`<i style="width:${Math.round(p.current/p.queue.length*100)}%"></i>`));
  const c=el('div','hero recall-card');v.appendChild(c);
  if(item.direction==='zhru'){
    c.appendChild(el('p','kind','Переведи с китайского на русский'));
    c.appendChild(el('h2','han recall-glyph',esc(item.pair.zh)));
    if(!p.revealed){
      const input=el('textarea','tinput');input.placeholder='Напиши перевод по-русски';input.value=p.input||'';input.oninput=()=>{p.input=input.value;save('meta');};c.appendChild(input);
      const show=el('button','btn','Сверить ответ');show.onclick=examPracticeReveal;c.appendChild(show);
    }else{
      c.appendChild(el('p','tr',esc(item.pair.ru)));
      examPracticeGrades(c);
    }
  }else{
    c.appendChild(el('p','kind','Переведи с русского на китайский'));
    c.appendChild(el('h2','recall-prompt',esc(item.pair.ru)));
    if(!p.revealed){
      const host=el('div','recall-writer');c.appendChild(host);examPracticeWriter(host,item);
      const reveal=el('button','linkbtn','Показать ответ и пропустить написание');reveal.onclick=examPracticeReveal;c.appendChild(reveal);
    }else{
      c.appendChild(el('p','han',esc(item.pair.zh)));
      if(p.mist)c.appendChild(el('p','note','Ошибок в чертах: '+p.mist));
      examPracticeGrades(c);
    }
  }
}
