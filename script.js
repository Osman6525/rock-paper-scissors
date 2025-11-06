// Rock Paper Scissors — Neon Glass (Player vs Computer)
(() => {
    // elements
    const choicesEl = document.getElementById('choices');
    const choiceBtns = Array.from(document.querySelectorAll('.choice'));
    const playerScoreEl = document.getElementById('playerScore');
    const compScoreEl = document.getElementById('compScore');
    const tieScoreEl = document.getElementById('tieScore');
    const youMoveEl = document.getElementById('youMove');
    const computerMoveEl = document.getElementById('computerMove');
    const messageEl = document.getElementById('message');
    const historyEl = document.getElementById('history');
    const bestOfSelect = document.getElementById('bestOf');
    const roundInfoEl = document.getElementById('roundInfo');
    const resetBtn = document.getElementById('reset');
    const undoBtn = document.getElementById('undo');
    const newMatchBtn = document.getElementById('newMatch');
    const aiModeSelect = document.getElementById('aiMode');
  
    // state
    let score = { player:0, comp:0, ties:0 };
    let round = 1;
    let history = []; // {player, comp, result}
    let bestOf = Number(bestOfSelect.value); // 1,3,5
    let targetWins = Math.ceil(bestOf/2);
    const moves = ['rock','paper','scissors'];
    const moveEmojis = { rock: '✊', paper: '✋', scissors: '✌️' };
  
    // WebAudio simple sound
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    function beep(freq=800, time=0.06, gain=0.02){
      try {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        g.gain.value = gain;
        o.connect(g); g.connect(audioCtx.destination);
        o.start();
        setTimeout(()=> { o.stop(); o.disconnect(); g.disconnect(); }, time*1000);
      } catch(e){}
    }
  
    // storage
    function load() {
      try {
        const raw = localStorage.getItem('rps_score_v1');
        if (raw) score = JSON.parse(raw);
      } catch(e){}
      renderScore();
    }
    function save() { try { localStorage.setItem('rps_score_v1', JSON.stringify(score)); } catch(e){} }
  
    // render
    function renderScore() {
      playerScoreEl.textContent = score.player;
      compScoreEl.textContent = score.comp;
      tieScoreEl.textContent = score.ties;
    }
    function updateRoundInfo() {
      roundInfoEl.textContent = `Round ${round} • First to ${targetWins} wins`;
    }
  
    // game logic
    function decide(player, comp) {
      if (player === comp) return 'tie';
      if (
        (player === 'rock' && comp === 'scissors') ||
        (player === 'paper' && comp === 'rock') ||
        (player === 'scissors' && comp === 'paper')
      ) return 'player';
      return 'comp';
    }
  
    function compChoose() {
      const ai = aiModeSelect.value;
      if (ai === 'random') {
        return moves[Math.floor(Math.random()*3)];
      } else {
        // biased: favor rock slightly (example)
        const pool = ['rock','rock','paper','scissors'];
        return pool[Math.floor(Math.random()*pool.length)];
      }
    }
  
    function playRound(playerMove) {
      if (!playerMove) return;
      const compMove = compChoose();
      const result = decide(playerMove, compMove);
      history.push({ player: playerMove, comp: compMove, result });
      youMoveEl.textContent = `${moveEmojis[playerMove]} ${capitalize(playerMove)}`;
      computerMoveEl.textContent = `${moveEmojis[compMove]} ${capitalize(compMove)}`;
  
      if (result === 'player') {
        score.player++;
        messageEl.textContent = 'You win this round!';
        beep(900, 0.08, 0.03);
      } else if (result === 'comp') {
        score.comp++;
        messageEl.textContent = 'Computer wins this round';
        beep(400, 0.08, 0.03);
      } else {
        score.ties++;
        messageEl.textContent = "It's a tie";
        beep(700, 0.05, 0.02);
      }
  
      round++;
      renderScore();
      save();
      appendHistoryEntry(history[history.length-1]);
      updateRoundInfo();
      checkMatchEnd();
    }
  
    function appendHistoryEntry(entry) {
      const div = document.createElement('div');
      div.className = 'histEntry';
      div.textContent = `You ${capitalize(entry.player)} • ${capitalize(entry.comp)} — ${entry.result === 'player' ? 'You' : entry.result === 'comp' ? 'Computer' : 'Tie'}`;
      historyEl.prepend(div);
    }
  
    function checkMatchEnd() {
      if (score.player >= targetWins || score.comp >= targetWins) {
        const winner = score.player > score.comp ? 'You win the match!' : 'Computer wins the match';
        messageEl.textContent = winner;
        // highlight and prompt new match
        beep(score.player > score.comp ? 1200 : 300, 0.16, 0.04);
        // lock choices until New Match
        choiceBtns.forEach(b => b.disabled = true);
      }
    }
  
    // utilities
    function capitalize(s){ return s[0].toUpperCase()+s.slice(1); }
    function resetMatch(keepTotalScore=true){
      if (!keepTotalScore) score = { player:0, comp:0, ties:0 };
      round = 1; history = []; historyEl.innerHTML = '';
      youMoveEl.textContent = '—'; computerMoveEl.textContent = '—';
      messageEl.textContent = 'Make your move';
      choiceBtns.forEach(b => b.disabled = false);
      renderScore();
      updateRoundInfo();
      save();
    }
  
    function undoLast() {
      if (!history.length) return;
      const last = history.pop();
      // revert scores for match totals only (not overall saved totals)
      // here we will revert the last round effect on local score storage
      if (last.result === 'player') score.player = Math.max(0, score.player - 1);
      else if (last.result === 'comp') score.comp = Math.max(0, score.comp - 1);
      else if (last.result === 'tie') score.ties = Math.max(0, score.ties - 1);
      // update UI
      const firstChild = historyEl.firstChild;
      if (firstChild) historyEl.removeChild(firstChild);
      round = Math.max(1, round - 1);
      youMoveEl.textContent = '—'; computerMoveEl.textContent = '—';
      messageEl.textContent = 'Last round undone';
      renderScore();
      updateRoundInfo();
      save();
    }
  
    // event bindings
    choiceBtns.forEach(btn => {
      btn.addEventListener('click', (e)=>{
        const m = btn.dataset.move;
        // visual active state
        choiceBtns.forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        setTimeout(()=>btn.classList.remove('active'), 300);
        playRound(m);
      });
    });
  
    // keyboard support (1,2,3)
    window.addEventListener('keydown', (e)=>{
      if (e.key === '1') choiceBtns[0].click();
      if (e.key === '2') choiceBtns[1].click();
      if (e.key === '3') choiceBtns[2].click();
    });
  
    bestOfSelect.addEventListener('change', (e)=>{
      bestOf = Number(e.target.value);
      targetWins = Math.ceil(bestOf/2);
      resetMatch(true);
    });
  
    aiModeSelect.addEventListener('change', ()=> resetMatch(true));
  
    resetBtn.addEventListener('click', ()=>{
      if (confirm('Reset all saved scores?')) resetMatch(false);
    });
  
    newMatchBtn.addEventListener('click', ()=> resetMatch(true));
    undoBtn.addEventListener('click', ()=> undoLast());
  
    // init
    load();
    updateRoundInfo();
  })();
  