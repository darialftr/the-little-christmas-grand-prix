(() => {
  const YEAR = 2026;
  const params = new URLSearchParams(location.search);
  const previewMode = params.get('preview') === '1';
  const DATA_FROM_FILE = Array.isArray(window.SURPRISES) ? window.SURPRISES : [];
  const EDITOR_KEY = 'christmasGP_editor_data';
  let DATA = DATA_FROM_FILE;
  if (previewMode) {
    try { const draft = JSON.parse(localStorage.getItem(EDITOR_KEY) || 'null'); if (Array.isArray(draft) && draft.length) DATA = draft; } catch (_) {}
  }
  const grid = document.getElementById('calendar-grid');
  const modal = document.getElementById('surprise-modal');
  const closeBtn = document.getElementById('modal-close');
  const openedKey = 'littleChristmasGP_opened_' + YEAR;
  let opened = new Set();
  try { opened = new Set(JSON.parse(localStorage.getItem(openedKey) || '[]').map(Number)); } catch (_) {}
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDay = new Date(YEAR, 11, 1);
  const lastDay = new Date(YEAR, 11, 24);
  let activeDay = null;
  let activeItem = null;
  let flow = null;
  let revealed = false;

  function available(day) { return previewMode || (today.getFullYear() === YEAR && today.getMonth() === 11 && today.getDate() === day); }
  function isCurrent(day) { return today.getFullYear() === YEAR && today.getMonth() === 11 && today.getDate() === day; }
  function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function getData(day) { return DATA.find(x => Number(x.day) === day) || {day,title:'A little surprise',emoji:'🎁',type:'physical'}; }
  function markOpened(day) {
    if (previewMode || opened.has(day)) return;
    opened.add(day); localStorage.setItem(openedKey, JSON.stringify([...opened])); render();
  }
  function render() {
    grid.innerHTML = '';
    for (let day=1; day<=24; day++) {
      const item=getData(day), canOpen=available(day), hasOpened=opened.has(day);
      const card=document.createElement('button'); card.type='button';
      card.className='day-card '+(!canOpen?'locked ':'')+(hasOpened?'opened ':'')+(isCurrent(day)?'today':'');
      card.disabled=!canOpen;
      const targetDate=new Date(YEAR,11,day), missed=today>targetDate&&!hasOpened;
      const status=previewMode?'PREVIEW':hasOpened?'COMPLETED':canOpen?'READY TO OPEN':missed?'MISSED':'LOCKED';
      card.innerHTML=`<span class="day-top"><span class="day-number">${String(day).padStart(2,'0')}</span><span class="day-status">${previewMode?'👁':hasOpened?'✓':canOpen?'✦':'🔒'}</span></span><span class="day-emoji">${escapeHtml(item.emoji||'🎁')}</span><span><span class="day-name">${escapeHtml(item.title||'A little surprise')}</span><span class="day-state">${status}</span></span>`;
      if(canOpen) card.addEventListener('click',()=>openSurprise(day));
      grid.appendChild(card);
    }
    const count=opened.size;
    document.getElementById('progress-label').textContent=previewMode?'PREVIEW MODE · 24 STOPS AVAILABLE':`${count} / 24 STOPS COMPLETED`;
    document.getElementById('progress-fill').style.width=`${previewMode?0:count/24*100}%`;
  }
  function setModal(day,item) {
    activeDay=day;
    document.getElementById('modal-day').textContent=`STOP ${String(day).padStart(2,'0')} · DECEMBER ${day}`;
    document.getElementById('modal-emoji').textContent=item.emoji||'🎁';
    document.getElementById('modal-kicker').textContent=item.type==='voucher'?'A LITTLE EXPERIENCE':'A LITTLE SURPRISE';
    document.getElementById('modal-title').textContent=item.title||'Your surprise';
    document.getElementById('modal-footer').textContent=day===24?'YOU MADE IT TO THE FINISH LINE ♥':'COME BACK TOMORROW FOR THE NEXT STOP ♥';
    document.getElementById('modal-content').innerHTML='';
  }
  function paragraph(text, cls='') { return `<div ${cls?`class="${cls}"`:''}>${escapeHtml(text||'').replace(/\n/g,'<br>')}</div>`; }
  function contentFor(item) {
    const text=item.text||item.description||'Your surprise is waiting to be added here. ❤️';
    let html='';
    if(['memory','letter','final','reasons','award','envelope'].includes(item.type)) html+=paragraph(text,'memory-quote');
    else html+=paragraph(text);
    if(item.image) html+=`<img src="${escapeHtml(item.image)}" alt="A memory" onerror="this.style.display='none'">`;
    if(item.type==='audio'&&item.audio) html+=`<audio controls preload="none" src="${escapeHtml(item.audio)}"></audio>`;
    if(['playlist','movie','song'].includes(item.type)&&item.link) {
      const linkLabel=item.linkButtonText || (item.type==='playlist'?'Listen on Spotify':item.type==='movie'?'Watch your movie':'Open the song');
      html+=`<a class="surprise-link-button" href="${escapeHtml(item.link)}" target="_blank" rel="noopener">${escapeHtml(linkLabel)} ↗</a>`;
    }
    if(item.type==='voucher'&&item.redeemOn) html+=`<p><b>Redeem on:</b> ${escapeHtml(item.redeemOn)}</p>`;
    if(item.type==='clues') return html+renderClueStart(item);
    if(item.type==='quiz') return html+renderQuizStart(item);
    if(Array.isArray(item.items)&&item.items.length) html+=`<ul>${item.items.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul>`;
    return html;
  }
  function renderRevealCover(item) {
    const hint = item.teaser || 'Am pregătit ceva special pentru tine. Apasă butonul și descoperă surpriza de astăzi. ❤️';
    const label = item.buttonText || 'Open your surprise';
    return `<section class="reveal-cover"><div class="reveal-sparkles">✦　✧　✦</div><p class="reveal-hint">${escapeHtml(hint)}</p><button class="reveal-button" data-action="reveal">${escapeHtml(label)} <span>→</span></button></section>`;
  }
  function revealSurprise() {
    if(!activeItem || revealed) return;
    revealed=true;
    const content=document.getElementById('modal-content');
    content.innerHTML=contentFor(activeItem);
    if(['quiz','clues'].includes(activeItem.type)) renderFlow();
    else if(!previewMode) markOpened(activeDay);
  }
  function renderClueStart(item) {
    const clues=Array.isArray(item.clues)?item.clues:[];
    if(!clues.length) return `<p class="feature-note">Indiciile nu au fost adăugate încă.</p>`;
    flow={kind:'clues',item,index:0};
    return `<section class="interactive-panel"><p class="flow-kicker">SECRET MISSION · ${clues.length} CLUES</p><div id="flow-stage"></div></section>`;
  }
  function renderQuizStart(item) {
    const questions=Array.isArray(item.questions)?item.questions:[];
    if(!questions.length) return `<p class="feature-note">Întrebările nu au fost adăugate încă.</p>`;
    flow={kind: activeDay===11?'date':'quiz',item,index:0,answers:[]};
    return `<section class="interactive-panel"><p class="flow-kicker">${activeDay===11?'PLAN OUR EVENING':'HOW WELL DO YOU KNOW US?'}</p><div id="flow-stage"></div></section>`;
  }
  function renderFlow() {
    const stage=document.getElementById('flow-stage'); if(!stage||!flow) return;
    const {kind,item,index}=flow;
    if(kind==='clues') {
      const clues=item.clues||[];
      if(index<clues.length) {
        stage.innerHTML=`<div class="flow-progress">CLUE ${index+1} OF ${clues.length}</div>${paragraph(clues[index],'flow-card')}<button class="flow-button" data-action="next-clue">${index===clues.length-1?'Reveal the final message':'Next clue'} →</button>`;
      } else {
        stage.innerHTML=`${paragraph(item.completionText||'Mission completed! 🏁','flow-card')}<button class="flow-button" data-action="finish">${previewMode?'Close preview':'Mission completed'}</button>`;
      }
      return;
    }
    const questions=item.questions||[];
    if(index>=questions.length) { renderQuizResult(); return; }
    const q=questions[index], selected=flow.answers[index];
    const options=(q.options||[]).map((option,i)=>`<button class="answer-option ${selected===i?'selected':''}" data-action="answer" data-index="${i}">${escapeHtml(option)}</button>`).join('');
    stage.innerHTML=`<div class="flow-progress">QUESTION ${index+1} OF ${questions.length}</div><h3 class="flow-question">${escapeHtml(q.question||'')}</h3><div class="answer-list">${options}</div><button class="flow-button" data-action="next-question" ${selected===undefined?'disabled':''}>${index===questions.length-1?(kind==='date'?'See our evening plan':'See my score'):'Continue'} →</button>`;
  }
  function renderQuizResult() {
    const stage=document.getElementById('flow-stage'); if(!stage||!flow) return;
    const {kind,item,answers}=flow, questions=item.questions||[];
    if(kind==='date') {
      const rows=questions.map((q,i)=>`<div class="summary-row"><b>${escapeHtml(q.question)}</b><span>${escapeHtml((q.options||[])[answers[i]]||'')}</span></div>`).join('');
      stage.innerHTML=`<div class="result-icon">🌙</div><h3 class="flow-question">Our evening, your way!</h3><p class="result-copy">Așa arată planul serii noastre, ales chiar de tine. Abia aștept să-l punem în practică! ❤️</p><div class="summary-list">${rows}</div><button class="flow-button" data-action="finish">Save our plan ✓</button>`;
    } else {
      let score=0; questions.forEach((q,i)=>{if(Number(q.answer)===answers[i]) score++;});
      const rows=questions.map((q,i)=>{const correct=Number(q.answer)===answers[i];return `<div class="summary-row"><b>${escapeHtml(q.question)}</b><span>${escapeHtml((q.options||[])[answers[i]]||'')} ${correct?'✓':'✕'}</span></div>`;}).join('');
      const message=score===questions.length?'Perfect score! You know our story by heart. ❤️':score>=Math.ceil(questions.length*.6)?'Not bad at all! You remember so many little things. ❤️':'Looks like we need to make a few more memories together. ❤️';
      stage.innerHTML=`<div class="result-icon">🏆</div><h3 class="flow-question">You got ${score} out of ${questions.length}!</h3><p class="result-copy">${message}</p><div class="summary-list">${rows}</div><button class="flow-button" data-action="finish">Finish the quiz ✓</button>`;
    }
  }
  function openSurprise(day) {
    if(!available(day)) return;
    const item=getData(day); flow=null; revealed=false; activeItem=item; setModal(day,item);
    document.getElementById('modal-content').innerHTML=renderRevealCover(item);
    modal.classList.add('visible'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
  }
  function closeModal() { modal.classList.remove('visible'); modal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; flow=null; activeItem=null; revealed=false; }
  document.getElementById('modal-content').addEventListener('click',e=>{
    const btn=e.target.closest('[data-action]'); if(!btn) return;
    const action=btn.dataset.action;
    if(action==='reveal') { revealSurprise(); return; }
    if(!flow) return;
    if(action==='answer') { flow.answers[flow.index]=Number(btn.dataset.index); renderFlow(); }
    if(action==='next-question') { if(flow.answers[flow.index]===undefined) return; flow.index++; renderFlow(); }
    if(action==='next-clue') { flow.index++; renderFlow(); }
    if(action==='finish') { if(activeDay&&!previewMode) markOpened(activeDay); closeModal(); }
  });
  closeBtn.addEventListener('click',closeModal);
  modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
  if(previewMode) {
    const shell=document.querySelector('.app-shell');
    const bar=document.createElement('div'); bar.className='preview-toolbar';
    bar.innerHTML=`<span>👁 PREVIEW MODE</span><select id="preview-select" aria-label="Alege surpriza">${Array.from({length:24},(_,i)=>`<option value="${i+1}">Ziua ${String(i+1).padStart(2,'0')} — ${escapeHtml(getData(i+1).title)}</option>`).join('')}</select><button id="preview-open">Vezi surpriza</button>`;
    shell.insertBefore(bar,shell.querySelector('main'));
    const selector=bar.querySelector('select');
    const requested=Math.max(1,Math.min(24,Number(params.get('day'))||1)); selector.value=String(requested);
    bar.querySelector('button').addEventListener('click',()=>openSurprise(Number(selector.value)));
    bar.querySelector('select').addEventListener('change',()=>openSurprise(Number(selector.value)));
  }
  const dayOne=getData(1);
  if(dayOne.description) document.getElementById('story-copy').textContent=dayOne.description;
  render();
  if(!previewMode) {
    if(today<firstDay) {const days=Math.ceil((firstDay-today)/86400000);document.getElementById('story-heading').textContent='The countdown has begun…';document.getElementById('story-copy').textContent=`The first stop opens in ${days} day${days===1?'':'s'}. Your little Christmas adventure is almost here.`;}
    else if(today>lastDay) {document.getElementById('story-heading').textContent='The journey is complete!';document.getElementById('story-copy').textContent='The little Christmas Grand Prix has reached its finish line. Thank you for taking this journey.';}
  } else if(params.has('day')) {
    openSurprise(Math.max(1,Math.min(24,Number(params.get('day'))||1)));
  }
})();
