// EcoQuest Digital Edition
// Core state
const HABITATS = [
  'Forest',
  'Prairie/Grassland',
  'Pond/Wetland',
  'Desert',
  'Tundra',
  'Coastal/Estuary'
];

// Event deck based on provided Event Cards
const EVENT_CARDS = [
  {name:'Drought', effect:'Remove 1 token from Pond/Wetland & Desert producers', duration:'1 round', apply: (G)=> affectTokens(G, ['Pond/Wetland','Desert'], 'producer', -1, true)},
  {name:'Heat Wave', effect:'+1 Desert producers; -1 Tundra tokens', duration:'1 round', apply: (G)=> {affectTokens(G,['Desert'],'producer',+1,true); affectTokens(G,['Tundra'], 'any', -1, true)}},
  {name:'Cold Snap', effect:'-1 Desert & Prairie/Grassland herbivores', duration:'1 round', apply: (G)=> {affectTokens(G,['Desert','Prairie/Grassland'],'herbivore',-1,true)}},
  {name:'Flooding', effect:'Move 1 species OR lose 1 token (Pond/Wetland or Coastal/Estuary)', duration:'Immediate', apply: (G)=> noteDecision(G,'Move 1 species or remove 1 token in Pond/Coastal')},
  {name:'Wildfire', effect:'Remove 1 producer (Forest or Prairie/Grassland)', duration:'Immediate', apply: (G)=> affectTokens(G,['Forest','Prairie/Grassland'],'producer',-1,false)},
  {name:'Disease Outbreak', effect:'Choose 1 habitat: -1 all populations', duration:'Immediate', apply: (G)=> noteDecision(G,'Choose a habitat then -1 to all trophic levels there')},
  {name:'Invasive Species', effect:'Block 1 niche score', duration:'1 round', apply: (G)=> noteDecision(G,'Pick a species: niche cannot score this round')},
  {name:'Pollution Spike', effect:'-1 Pond/Wetland & Coastal/Estuary decomposers', duration:'1 round', apply: (G)=> affectTokens(G,['Pond/Wetland','Coastal/Estuary'],'decomposer',-1,true)},
  {name:'Conservation Action', effect:'+2 to one habitat', duration:'Immediate', apply: (G)=> addScore(G,'Conservation Action bonus',2)},
  {name:'Migration', effect:'Move up to 2 species', duration:'Immediate', apply: (G)=> noteDecision(G,'Move up to 2 placed organisms to legal habitats')},
  {name:'Competition', effect:'Two similar niches: -1 each', duration:'1 round', apply: (G)=> noteDecision(G,'Identify 2 similar niches and apply -1 each')},
  {name:'Resource Boom', effect:'+1 limit to all producers', duration:'1 round', apply: (G)=> G.modifiers.push({type:'limit', level:'producer', delta:+1})},
  {name:'Overharvest', effect:'Remove 1 carnivore token', duration:'Immediate', apply: (G)=> affectTokens(G,HABITATS,'carnivore',-1,false)},
  {name:'Predator Reintroduction', effect:'Place 1 carnivore free', duration:'Immediate', apply: (G)=> noteDecision(G,'Place a free carnivore token')},
  {name:'Algal Bloom', effect:'Producers +1; fish -1 (Pond/Coastal)', duration:'Immediate', apply: (G)=> {affectTokens(G,['Pond/Wetland','Coastal/Estuary'],'producer',+1,false); noteDecision(G,'Apply -1 to fish populations (if tracked)')}},
  {name:'Storm Surge', effect:'Move species or lose 1 (Coastal/Estuary)', duration:'Immediate', apply: (G)=> noteDecision(G,'Coastal: Move a species or remove 1 token')},
  {name:'Keystone Loss', effect:'Remove predator; -1 habitat score', duration:'Immediate', apply: (G)=> {affectTokens(G,HABITATS,'carnivore',-1,false); addScore(G,'Keystone loss penalty',-1)}},
  {name:'Mutualism', effect:'+2 if species help each other', duration:'Immediate', apply: (G)=> addScore(G,'Mutualism bonus',2)}
];

// Game state
let G = {
  round: 1,
  score: 0,
  scoreLog: [],
  habitats: {},
  organisms: [], // deck/hand style editor; placed organisms stored in habitats
  eventDeck: [],
  eventDiscard: [],
  currentEvent: null,
  modifiers: [] // temporary modifiers cleared at end round
};

function initState(){
  HABITATS.forEach(h=>{
    G.habitats[h] = {
      tokens: {producer:0, herbivore:0, carnivore:0, decomposer:0},
      placed: []
    };
  });
  // shuffle deck
  G.eventDeck = shuffle([...EVENT_CARDS]);
}

// Utilities
function shuffle(a){
  for (let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}

function save(){
  localStorage.setItem('ecoquest-state', JSON.stringify(G));
}
function load(){
  const s = localStorage.getItem('ecoquest-state');
  if(!s) return false;
  Object.assign(G, JSON.parse(s));
  return true;
}

function addScore(G, msg, delta){
  G.score += delta;
  G.scoreLog.push({round:G.round, msg, delta});
  renderScore();
}

function affectTokens(G, habitats, level, delta, temporary){
  habitats.forEach(h=>{
    const H = G.habitats[h];
    if(!H) return;
    const levels = (level==='any')? ['producer','herbivore','carnivore','decomposer'] : [level];
    levels.forEach(L=>{
      H.tokens[L] = Math.max(0, H.tokens[L] + delta);
    });
  });
  if(temporary){
    G.modifiers.push({type:'token', habitats, level, delta});
  }
  renderBoard();
}

function noteDecision(G, text){
  G.scoreLog.push({round:G.round, msg:`Decision: ${text}`, delta:0});
  renderScore();
}

// Rendering
function renderBoard(){
  const grid = document.querySelector('#board .grid');
  grid.innerHTML = '';
  HABITATS.forEach(name=>{
    const tpl = document.querySelector('#habitatTemplate');
    const node = tpl.content.cloneNode(true);
    node.querySelector('.habitatName').textContent = name;

    ['producer','herbivore','carnivore','decomposer'].forEach(level=>{
      const track = node.querySelector(`.track[data-level="${level}"] .tokens`);
      const n = G.habitats[name].tokens[level];
      track.innerHTML = '';
      for(let i=0;i<n;i++){
        const dot = document.createElement('div');
        dot.className = `token ${level}`;
        dot.title = `${level} #${i+1}`;
        track.appendChild(dot);
      }
    });

    // placed organisms
    const placed = node.querySelector('.placed');
    G.habitats[name].placed.forEach(id=>{
      const org = G.organisms.find(o=>o.id===id);
      if(!org) return;
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = `${org.name} (${org.level})`;
      placed.appendChild(chip);
    });

    // actions
    node.querySelector('.tokenAdd').addEventListener('click',()=>{
      const L = prompt('Add token to which level? (producer/herbivore/carnivore/decomposer)','producer');
      if(!['producer','herbivore','carnivore','decomposer'].includes(L)) return;
      G.habitats[name].tokens[L] += 1;
      renderBoard(); save();
    });
    node.querySelector('.tokenRemove').addEventListener('click',()=>{
      const L = prompt('Remove token from which level?','producer');
      if(!['producer','herbivore','carnivore','decomposer'].includes(L)) return;
      G.habitats[name].tokens[L] = Math.max(0,G.habitats[name].tokens[L]-1);
      renderBoard(); save();
    });
    node.querySelector('.addCard').addEventListener('click',()=>{
      placeOrganismTo(name);
    });

    grid.appendChild(node);
  });
}

function renderScore(){
  document.getElementById('scoreValue').textContent = G.score;
  document.getElementById('scoreLog').innerHTML = G.scoreLog.map(item=>`<li>R${item.round}: ${item.msg} <strong>${item.delta>0?'+':''}${item.delta}</strong></li>`).join('');
}

function renderEvents(){
  const cur = document.getElementById('eventCurrent');
  const dur = document.getElementById('eventDuration');
  const disc = document.getElementById('eventDiscard');
  if(G.currentEvent){
    cur.innerHTML = `<strong>${G.currentEvent.name}</strong><br/>${G.currentEvent.effect}`;
    dur.textContent = `Duration: ${G.currentEvent.duration}`;
  } else {
    cur.textContent = 'No current event';
    dur.textContent = '';
  }
  disc.innerHTML = G.eventDiscard.map(e=>`<li>${e.name}</li>`).join('');
}

function renderOrganisms(){
  const hand = document.getElementById('hand');
  hand.innerHTML='';
  const tpl = document.getElementById('organismCardTemplate');
  G.organisms.forEach(org=>{
    const node = tpl.content.cloneNode(true);
    const nameEl = node.querySelector('.orgName');
    const levelEl = node.querySelector('.orgLevel');
    const habEl = node.querySelector('.orgHabitat');
    const nicheEl = node.querySelector('.orgNiche');
    const nicheMet = node.querySelector('.nicheMet');

    nameEl.value = org.name;
    levelEl.value = org.level;
    nicheEl.value = org.niche || '';
    nicheMet.checked = !!org.nicheMet;

    HABITATS.forEach(h=>{
      const opt = document.createElement('option');
      opt.value = h; opt.textContent = h; if(org.habitat===h) opt.selected = true; habEl.appendChild(opt);
    });

    nameEl.addEventListener('input', e=>{org.name = e.target.value; save();});
    levelEl.addEventListener('change', e=>{org.level = e.target.value; save();});
    habEl.addEventListener('change', e=>{org.habitat = e.target.value; save();});
    nicheEl.addEventListener('input', e=>{org.niche = e.target.value; save();});
    nicheMet.addEventListener('change', e=>{org.nicheMet = e.target.checked; if(e.target.checked){ addScore(G,`Niche met for ${org.name}`,2) } save();});

    node.querySelector('.place').addEventListener('click',()=>{
      placeOrganism(org);
    });
    node.querySelector('.trash').addEventListener('click',()=>{
      removeOrganism(org.id);
    });

    hand.appendChild(node);
  });
}

function placeOrganism(org){
  const h = org.habitat;
  if(!h){ alert('Select a preferred habitat first.'); return; }
  const H = G.habitats[h];
  if(!H.placed.includes(org.id)){
    H.placed.push(org.id);
    addScore(G,`Placed ${org.name} in ${h}` , 0);
    renderBoard(); save();
  }
}

function placeOrganismTo(hab){
  // choose an organism from list
  const choices = G.organisms.filter(o=>!Object.values(G.habitats).some(H=>H.placed.includes(o.id)));
  if(choices.length===0){ alert('No unplaced organisms. Create one first.'); return; }
  const name = prompt('Type the organism name to place:\n' + choices.map(o=>`- ${o.name}`).join('\n'));
  const found = choices.find(o=>o.name===name);
  if(!found){ alert('Not found.'); return; }
  found.habitat = hab; placeOrganism(found);
}

function removeOrganism(id){
  // remove from placed lists
  Object.values(G.habitats).forEach(H=>{
    H.placed = H.placed.filter(x=>x!==id);
  });
  G.organisms = G.organisms.filter(o=>o.id!==id);
  renderBoard(); renderOrganisms(); save();
}

// Rounds and events
function drawEvent(){
  if(G.eventDeck.length===0){ G.eventDeck = shuffle(G.eventDiscard); G.eventDiscard = []; }
  const card = G.eventDeck.pop();
  G.currentEvent = card;
  // apply effect
  try{ card.apply(G); } catch(e){ console.warn('Event apply error',e); }
  addScore(G,`Event: ${card.name}`,0);
  renderEvents(); save();
}

function endRound(){
  // scoring hooks per instructions
  // +1 for each trophic link (producer->herbivore->carnivore) per habitat
  let links = 0;
  HABITATS.forEach(h=>{
    const T = G.habitats[h].tokens;
    const possible = Math.min(T.producer, T.herbivore, T.carnivore);
    links += possible;
  });
  if(links>0) addScore(G,`Trophic links`, links);

  // +3 for balanced community (>=1 of each level including decomposer)
  HABITATS.forEach(h=>{
    const T = G.habitats[h].tokens;
    if(T.producer>0 && T.herbivore>0 && T.carnivore>0 && T.decomposer>0){
      addScore(G,`Balanced community in ${h}`, 3);
    }
  });

  // +1 per surviving token
  let totalTokens = 0;
  HABITATS.forEach(h=>{
    const T = G.habitats[h].tokens;
    totalTokens += T.producer + T.herbivore + T.carnivore + T.decomposer;
  });
  if(totalTokens>0) addScore(G,`Surviving populations`, totalTokens);

  // clear temporary modifiers
  G.modifiers = [];
  // advance
  G.round += 1;
  document.getElementById('roundLabel').textContent = G.round;
  // move current event to discard if its duration is 1 round
  if(G.currentEvent){ G.eventDiscard.push(G.currentEvent); G.currentEvent = null; }
  renderEvents(); save();
}

// UI wiring
function openModal(html){
  const d = document.getElementById('modal');
  document.getElementById('modalContent').innerHTML = html;
  d.showModal();
}
function closeModal(){ document.getElementById('modal').close(); }

function showHowTo(){
  openModal(`
    <h2>How to Play</h2>
    <ol>
      <li>Each round, draw or create organisms, place them into matching habitats, and add tokens to represent populations.</li>
      <li>Draw and resolve one Event card. Follow the effect and its duration.</li>
      <li>Score this round: +2 per organism with its niche met (use the checkbox), +1 per trophic link (producer→herbivore→carnivore), +3 for any habitat with producer, herbivore, carnivore, and decomposer, +1 per surviving token. Penalties: -2 if a population exceeds its limit (apply manually), -1 for organisms in the wrong habitat (move next round).</li>
      <li>Advance the round. Temporary effects expire.</li>
    </ol>
    <p>Tip: Use Import CSV to load your organism deck. Columns: name,level,habitat,niche</p>
  `);
}

function importCsv(file){
  const reader = new FileReader();
  reader.onload = ()=>{
    const lines = reader.result.split(/\r?\n/).filter(Boolean);
    const header = lines.shift().split(',').map(s=>s.trim().toLowerCase());
    const idx = {
      name: header.indexOf('name'),
      level: header.indexOf('level'),
      habitat: header.indexOf('habitat'),
      niche: header.indexOf('niche')
    };
    lines.forEach(line=>{
      const cols = line.split(',');
      addOrganism({
        name: cols[idx.name]||'Organism',
        level: (cols[idx.level]||'producer').toLowerCase(),
        habitat: cols[idx.habitat]||'',
        niche: cols[idx.niche]||''
      });
    });
    renderOrganisms(); save();
    alert('Imported '+lines.length+' organisms');
  };
  reader.readAsText(file);
}

function exportCsv(){
  const rows = [['name','level','habitat','niche']].concat(G.organisms.map(o=>[o.name,o.level,o.habitat||'',o.niche||'']));
  const csv = rows.map(r=>r.map(v=>String(v).replaceAll('"','""')).map(v=>/[,\n]/.test(v)?'"'+v+'"':v).join(',')).join('\n');
  const blob = new Blob([csv],{type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ecoquest_organisms.csv';
  a.click();
}

function addOrganism(partial={}){
  const id = crypto.randomUUID();
  const org = Object.assign({id, name:'New Organism', level:'producer', habitat:'', niche:''}, partial);
  G.organisms.push(org);
  return org;
}

// Startup
function start(){
  if(!load()){
    initState();
    // Create a couple of example organisms as placeholders
    addOrganism({name:'Grass', level:'producer', habitat:'Prairie/Grassland'});
    addOrganism({name:'Rabbit', level:'herbivore', habitat:'Prairie/Grassland'});
  }
  // build UI
  renderBoard(); renderScore(); renderEvents(); renderOrganisms();

  document.getElementById('drawEvent').addEventListener('click',()=>{ drawEvent(); save(); });
  document.getElementById('endRound').addEventListener('click',()=>{ endRound(); save(); });
  document.getElementById('resetGame').addEventListener('click',()=>{ if(confirm('Reset game?')){ localStorage.removeItem('ecoquest-state'); location.reload(); } });
  document.getElementById('prevRound').addEventListener('click',()=>{ if(G.round>1){G.round--; document.getElementById('roundLabel').textContent = G.round; }});
  document.getElementById('nextRound').addEventListener('click',()=>{ G.round++; document.getElementById('roundLabel').textContent = G.round; });
  document.getElementById('howToPlay').addEventListener('click', showHowTo);
  document.getElementById('showState').addEventListener('click',()=> openModal(`<pre>${escapeHtml(JSON.stringify(G,null,2))}</pre>`));
  document.getElementById('modalClose').addEventListener('click', closeModal);

  document.getElementById('addOrganism').addEventListener('click',()=>{ addOrganism(); renderOrganisms(); save(); });
  document.getElementById('importCsv').addEventListener('change', e=>{ if(e.target.files[0]) importCsv(e.target.files[0]); e.target.value='';});
  document.getElementById('exportCsv').addEventListener('click', exportCsv);

  document.getElementById('roundLabel').textContent = G.round;
}

function escapeHtml(s){
  return s.replace(/[&<>]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
}

window.addEventListener('DOMContentLoaded', start);
