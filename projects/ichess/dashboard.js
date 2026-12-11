/* =========================================================
   MI CHESS — Dashboard UI
   Handles board rendering, game flow, puzzles, history
   ========================================================= */

(function() {
  'use strict';

  // ===== STATE =====
  let game = Chess.createGame();
  Chess.setupPosition(game);
  let selectedSquare = null;
  let validMoves = [];
  let playerColor = Chess.WHITE;
  let engineDepth = 2;
  let engineThinking = false;
  let puzzleIndex = 0;
  let puzzleGame = null;
  let puzzleSolution = null;
  let puzzleAttempts = 0;
  let puzzleSolved = false;
  let puzzleStartTime = 0;

  // Stats from localStorage
  const stats = loadStats();

  // ===== DOM ELEMENTS =====
  const boardEl = document.getElementById('board');
  const puzzleBoardEl = document.getElementById('puzzle-board');
  const moveListEl = document.getElementById('move-list');
  const capturedWhiteEl = document.getElementById('captured-white');
  const capturedBlackEl = document.getElementById('captured-black');
  const gameStatusEl = document.getElementById('game-status');
  const newGameBtn = document.getElementById('new-game');
  const flipBoardBtn = document.getElementById('flip-board');
  const takebackBtn = document.getElementById('takeback');
  const playAsSelect = document.getElementById('play-as');
  const engineLevelSelect = document.getElementById('engine-level');
  const nextPuzzleBtn = document.getElementById('next-puzzle');
  const showSolutionBtn = document.getElementById('show-solution');
  const puzzleFeedbackEl = document.getElementById('puzzle-feedback');
  const puzzleNumberEl = document.getElementById('puzzle-number');
  const puzzleThemeEl = document.getElementById('puzzle-theme');

  // Tab switching
  document.querySelectorAll('[data-tab]').forEach(tab => {
    tab.addEventListener('click', e => {
      e.preventDefault();
      const target = tab.dataset.tab;
      switchTab(target);
    });
  });

  // ===== INIT =====
  function init() {
    renderBoard();
    renderMoveList();
    renderCaptured();
    updateStatsDisplay();
    loadPuzzle(0);

    // Event listeners
    newGameBtn.addEventListener('click', startNewGame);
    flipBoardBtn.addEventListener('click', () => { playerColor = opponent(playerColor); renderBoard(); });
    takebackBtn.addEventListener('click', takeback);
    playAsSelect.addEventListener('change', () => { playerColor = playAsSelect.value; startNewGame(); });
    engineLevelSelect.addEventListener('change', () => { engineDepth = parseInt(engineLevelSelect.value); });
    nextPuzzleBtn.addEventListener('click', () => loadPuzzle(puzzleIndex + 1));
    showSolutionBtn.addEventListener('click', showPuzzleSolution);

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') takeback();
      if (e.key === 'ArrowRight' && document.getElementById('puzzles').classList.contains('is-active')) loadPuzzle(puzzleIndex + 1);
      if (e.key === 'n' || e.key === 'N') startNewGame();
    });
  }

  // ===== TAB SWITCHING =====
  function switchTab(tabName) {
    document.querySelectorAll('[data-tab]').forEach(t => t.classList.toggle('is-active', t.dataset.tab === tabName));
    document.querySelectorAll('[data-tab-content]').forEach(p => p.classList.toggle('is-active', p.id === tabName));
    if (tabName === 'puzzles' && puzzleIndex === 0) loadPuzzle(0);
    if (tabName === 'history') renderHistory();
  }

  // ===== BOARD RENDERING =====
  function renderBoard(boardEl = window.boardEl, g = game, flip = false) {
    const targetEl = boardEl || window.boardEl;
    targetEl.innerHTML = '';
    const squares = Chess.SQUARES.slice();
    if (flip) squares.reverse();

    for (const sq of squares) {
      const piece = g.board[sq];
      const isLight = ((sq >> 4) + (sq & 15)) % 2 === 0;
      const div = document.createElement('div');
      div.className = 'square ' + (isLight ? 'light' : 'dark');
      div.dataset.square = sq;

      // Highlights
      if (sq === selectedSquare) div.classList.add('selected');
      if (validMoves.includes(sq)) div.classList.add('valid-move');
      if (g.history.length > 0) {
        const last = g.history[g.history.length - 1];
        if (last.from === sq || last.to === sq) div.classList.add('last-move');
      }
      if (g.inCheck && sq === g.kings[g.turn]) div.classList.add('check');

      if (piece) {
        div.textContent = Chess.PIECES[piece.color][piece.type];
        div.classList.add('piece', piece.color);
        div.draggable = true;
      }

      div.addEventListener('click', () => handleSquareClick(sq, g, targetEl === boardEl));
      div.addEventListener('dragstart', e => handleDragStart(e, sq));
      div.addEventListener('dragover', e => e.preventDefault());
      div.addEventListener('drop', e => handleDrop(e, sq, g, targetEl === boardEl));
      div.addEventListener('dragend', handleDragEnd);

      targetEl.appendChild(div);
    }
  }

  function handleSquareClick(sq, g, isMainBoard) {
    const piece = g.board[sq];
    const myTurn = (g.turn === playerColor);

    if (selectedSquare === null) {
      if (piece && piece.color === g.turn && myTurn) {
        selectedSquare = sq;
        validMoves = Chess.generateLegalMoves(g).filter(m => m.from === sq).map(m => m.to);
        renderBoard(isMainBoard ? boardEl : puzzleBoardEl, g, playerColor === Chess.BLACK);
      }
    } else {
      if (sq === selectedSquare) {
        selectedSquare = null;
        validMoves = [];
        renderBoard(isMainBoard ? boardEl : puzzleBoardEl, g, playerColor === Chess.BLACK);
      } else if (validMoves.includes(sq)) {
        const move = Chess.generateLegalMoves(g).find(m => m.from === selectedSquare && m.to === sq);
        if (move) {
          // Handle promotion
          if (move.promotion === undefined && piece.type === Chess.PAWN && (sq >> 4) === (piece.color === Chess.WHITE ? 0 : 7)) {
            const promotion = prompt('Promote to (q/r/b/n):', 'q') || 'q';
            if (![Chess.QUEEN, Chess.ROOK, Chess.BISHOP, Chess.KNIGHT].includes(promotion)) return;
            move.promotion = promotion;
          }
          makePlayerMove(move, isMainBoard);
        }
        selectedSquare = null;
        validMoves = [];
        renderBoard(isMainBoard ? boardEl : puzzleBoardEl, g, playerColor === Chess.BLACK);
      } else if (piece && piece.color === g.turn && myTurn) {
        selectedSquare = sq;
        validMoves = Chess.generateLegalMoves(g).filter(m => m.from === sq).map(m => m.to);
        renderBoard(isMainBoard ? boardEl : puzzleBoardEl, g, playerColor === Chess.BLACK);
      } else {
        selectedSquare = null;
        validMoves = [];
        renderBoard(isMainBoard ? boardEl : puzzleBoardEl, g, playerColor === Chess.BLACK);
      }
    }
  }

  // Drag and drop
  function handleDragStart(e, sq) {
    const piece = game.board[sq];
    if (!piece || piece.color !== game.turn || game.turn !== playerColor) { e.preventDefault(); return; }
    selectedSquare = sq;
    validMoves = Chess.generateLegalMoves(game).filter(m => m.from === sq).map(m => m.to);
    renderBoard(boardEl, game, playerColor === Chess.BLACK);
    e.dataTransfer.setData('text/plain', sq);
    e.target.classList.add('dragging');
  }
  function handleDragEnd(e) { e.target.classList.remove('dragging'); }
  function handleDrop(e, sq, g, isMainBoard) {
    e.preventDefault();
    const from = parseInt(e.dataTransfer.getData('text/plain'));
    if (from === sq || !validMoves.includes(sq)) return;
    const move = Chess.generateLegalMoves(g).find(m => m.from === from && m.to === sq);
    if (move) {
      const piece = g.board[from];
      if (move.promotion === undefined && piece.type === Chess.PAWN && (sq >> 4) === (piece.color === Chess.WHITE ? 0 : 7)) {
        const promotion = prompt('Promote to (q/r/b/n):', 'q') || 'q';
        if (![Chess.QUEEN, Chess.ROOK, Chess.BISHOP, Chess.KNIGHT].includes(promotion)) return;
        move.promotion = promotion;
      }
      makePlayerMove(move, isMainBoard);
    }
    selectedSquare = null;
    validMoves = [];
    renderBoard(isMainBoard ? boardEl : puzzleBoardEl, g, playerColor === Chess.BLACK);
  }

  function makePlayerMove(move, isMainBoard) {
    const g = isMainBoard ? game : puzzleGame;
    Chess.makeMove(g, move);
    if (isMainBoard) {
      saveStats({ games: stats.games + 1 });
      renderMoveList();
      renderCaptured();
      updateGameStatus();
      if (g.status !== 'playing') {
        handleGameEnd(g);
      } else if (g.turn !== playerColor) {
        setTimeout(() => makeEngineMove(), 300);
      }
    } else {
      handlePuzzleMove(move);
    }
    renderBoard(isMainBoard ? boardEl : puzzleBoardEl, g, playerColor === Chess.BLACK);
  }

  function makeEngineMove() {
    if (engineThinking || game.status !== 'playing') return;
    engineThinking = true;
    gameStatusEl.textContent = 'Engine thinking...';

    // Use setTimeout to not block UI
    setTimeout(() => {
      const move = Chess.findBestMove(game, engineDepth);
      if (move) {
        Chess.makeMove(game, move);
        renderBoard(boardEl, game, playerColor === Chess.BLACK);
        renderMoveList();
        renderCaptured();
        updateGameStatus();
        if (game.status !== 'playing') handleGameEnd(game);
      }
      engineThinking = false;
    }, 50);
  }

  function startNewGame() {
    game = Chess.createGame();
    Chess.setupPosition(game);
    selectedSquare = null;
    validMoves = [];
    renderBoard(boardEl, game, playerColor === Chess.BLACK);
    renderMoveList();
    renderCaptured();
    updateGameStatus();
  }

  function takeback() {
    if (game.history.length < 2) return;
    // Remove last two moves (player + engine)
    game.history.pop();
    game.history.pop();
    // Rebuild position from start
    game = Chess.createGame();
    Chess.setupPosition(game);
    for (const h of game.history) {
      // This is wrong - we need to rebuild from FEN
    }
    // Better: just load the FEN from the move before last
    if (game.history.length > 0) {
      const prevFEN = game.history[game.history.length - 1].fen;
      Chess.setupPosition(game, prevFEN);
    }
    selectedSquare = null;
    validMoves = [];
    renderBoard(boardEl, game, playerColor === Chess.BLACK);
    renderMoveList();
    renderCaptured();
    updateGameStatus();
  }

  // Actually let's rebuild properly
  function takeback() {
    if (game.history.length === 0) return;
    // Pop last move
    game.history.pop();
    if (game.history.length === 0) {
      Chess.setupPosition(game);
    } else {
      Chess.setupPosition(game, game.history[game.history.length - 1].fen);
    }
    // If it was engine's turn, pop again
    if (game.turn !== playerColor && game.history.length > 0) {
      game.history.pop();
      if (game.history.length === 0) Chess.setupPosition(game);
      else Chess.setupPosition(game, game.history[game.history.length - 1].fen);
    }
    selectedSquare = null;
    validMoves = [];
    renderBoard(boardEl, game, playerColor === Chess.BLACK);
    renderMoveList();
    renderCaptured();
    updateGameStatus();
  }

  function renderMoveList() {
    if (game.history.length === 0) {
      moveListEl.innerHTML = '<p class="empty-state">No moves yet</p>';
      return;
    }
    let html = '';
    for (let i = 0; i < game.history.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const whiteMove = game.history[i];
      const blackMove = game.history[i + 1];
      const whiteSAN = Chess.getMoveSAN(game, whiteMove);
      const blackSAN = blackMove ? Chess.getMoveSAN(game, blackMove) : '';
      html += `<div class="move-pair">
        <span class="move-num">${moveNum}.</span>
        <span class="move-white">${whiteSAN}</span>
        ${blackMove ? `<span class="move-black">${blackSAN}</span>` : ''}
      </div>`;
    }
    moveListEl.innerHTML = html;
    moveListEl.scrollTop = moveListEl.scrollHeight;
  }

  function renderCaptured() {
    const whiteCaptured = game.captured[Chess.BLACK]; // White captured black pieces
    const blackCaptured = game.captured[Chess.WHITE];

    capturedWhiteEl.innerHTML = whiteCaptured.map(t => `<span>${Chess.PIECES[Chess.BLACK][t]}</span>`).join('') || '<span class="empty">—</span>';
    capturedBlackEl.innerHTML = blackCaptured.map(t => `<span>${Chess.PIECES[Chess.WHITE][t]}</span>`).join('') || '<span class="empty">—</span>';
  }

  function updateGameStatus() {
    if (game.status === 'checkmate') {
      gameStatusEl.textContent = game.result === 'white' ? 'Checkmate! White wins' : 'Checkmate! Black wins';
      gameStatusEl.className = 'game-status ' + (game.result === 'white' ? 'win' : 'loss');
    } else if (game.status === 'stalemate') {
      gameStatusEl.textContent = 'Stalemate — Draw';
      gameStatusEl.className = 'game-status draw';
    } else if (game.status === 'draw') {
      gameStatusEl.textContent = 'Draw';
      gameStatusEl.className = 'game-status draw';
    } else {
      const turn = game.turn === Chess.WHITE ? 'White' : 'Black';
      gameStatusEl.textContent = game.inCheck ? `${turn} to move (Check!)` : `${turn} to move`;
      gameStatusEl.className = 'game-status';
    }
  }

  function handleGameEnd(g) {
    if (g.result === 'white' && playerColor === Chess.WHITE) saveStats({ wins: stats.wins + 1 });
    if (g.result === 'black' && playerColor === Chess.BLACK) saveStats({ wins: stats.wins + 1 });
    if (g.result === 'draw') saveStats({ draws: stats.draws + 1 });
    updateStatsDisplay();
    renderHistory();
  }

  // ===== PUZZLES =====
  function loadPuzzle(index) {
    const puzzles = Chess.PUZZLES;
    if (index >= puzzles.length) index = 0;
    if (index < 0) index = puzzles.length - 1;
    puzzleIndex = index;
    const p = puzzles[index];

    puzzleGame = Chess.createGame();
    Chess.setupPosition(puzzleGame, p.fen);
    puzzleSolution = p.solution;
    puzzleAttempts = 0;
    puzzleSolved = false;
    puzzleStartTime = Date.now();

    selectedSquare = null;
    validMoves = [];
    renderBoard(puzzleBoardEl, puzzleGame);
    puzzleNumberEl.textContent = `#${index + 1}`;
    puzzleThemeEl.textContent = p.name;
    puzzleFeedbackEl.textContent = '';
    puzzleFeedbackEl.className = 'puzzle-feedback';
    nextPuzzleBtn.disabled = true;
    showSolutionBtn.disabled = false;

    // Auto-flip if black to move
    const flip = puzzleGame.turn === Chess.BLACK;
    renderBoard(puzzleBoardEl, puzzleGame, flip);
  }

  function handlePuzzleMove(move) {
    const san = Chess.getMoveSAN(puzzleGame, move);
    puzzleAttempts++;

    if (san === puzzleSolution || move.to === Chess.algebraicToSquare(puzzleSolution)) {
      puzzleSolved = true;
      const timeTaken = Math.round((Date.now() - puzzleStartTime) / 1000);
      puzzleFeedbackEl.textContent = `Correct! Solved in ${puzzleAttempts} attempt${puzzleAttempts > 1 ? 's' : ''}, ${timeTaken}s`;
      puzzleFeedbackEl.className = 'puzzle-feedback correct';
      nextPuzzleBtn.disabled = false;
      savePuzzleStats(true, timeTaken);
    } else {
      puzzleFeedbackEl.textContent = `Not quite. Try again. (${san})`;
      puzzleFeedbackEl.className = 'puzzle-feedback wrong';
      // Reset position
      const p = Chess.PUZZLES[puzzleIndex];
      Chess.setupPosition(puzzleGame, p.fen);
      selectedSquare = null;
      validMoves = [];
      renderBoard(puzzleBoardEl, puzzleGame);
    }
  }

  function showPuzzleSolution() {
    const targetSq = Chess.algebraicToSquare(puzzleSolution);
    const move = Chess.generateLegalMoves(puzzleGame).find(m => m.to === targetSq);
    if (move) {
      Chess.makeMove(puzzleGame, move);
      renderBoard(puzzleBoardEl, puzzleGame);
      puzzleFeedbackEl.textContent = `Solution: ${puzzleSolution}`;
      puzzleFeedbackEl.className = 'puzzle-feedback hint';
    }
    showSolutionBtn.disabled = true;
  }

  function savePuzzleStats(solved, time) {
    const s = loadStats();
    s.puzzlesSolved = (s.puzzlesSolved || 0) + (solved ? 1 : 0);
    s.puzzleStreak = solved ? (s.puzzleStreak || 0) + 1 : 0;
    s.puzzleBestStreak = Math.max(s.puzzleBestStreak || 0, s.puzzleStreak);
    const total = s.puzzlesAttempted = (s.puzzlesAttempted || 0) + 1;
    const correct = s.puzzlesSolved;
    s.puzzleAccuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    if (solved) {
      const times = s.puzzleTimes = s.puzzleTimes || [];
      times.push(time);
      if (times.length > 50) times.shift();
      s.avgPuzzleTime = Math.round(times.reduce((a,b)=>a+b,0) / times.length);
    }
    saveStats(s);
    updatePuzzleStatsDisplay();
  }

  // ===== HISTORY =====
  function renderHistory() {
    const history = loadGameHistory();
    if (history.length === 0) {
      document.getElementById('game-history').innerHTML = '<p class="empty-state">No games played yet. Start a game to build your history.</p>';
      return;
    }
    let html = '';
    for (const h of history.slice().reverse()) {
      const resultClass = h.result === 'win' ? 'win' : h.result === 'loss' ? 'loss' : 'draw';
      const resultText = h.result === 'win' ? 'Win' : h.result === 'loss' ? 'Loss' : 'Draw';
      const date = new Date(h.date).toLocaleDateString();
      html += `<div class="history-item" data-fen="${h.fen}">
        <header><span class="result ${resultClass}">${resultText}</span><span class="meta">${date} · ${h.color} · ${h.moves.length} moves</span></header>
        <div class="moves">${h.moves.map(m => Chess.getMoveSAN({board:[]}, m)).join(' ')}</div>
      </div>`;
    }
    document.getElementById('game-history').innerHTML = html;

    // Click to replay
    document.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', () => {
        const fen = item.dataset.fen;
        // TODO: implement replay mode
      });
    });
  }

  // ===== STATS =====
  function loadStats() {
    try { return JSON.parse(localStorage.getItem('mi-chess-stats')) || {}; } catch { return {}; }
  }
  function saveStats(update) {
    const s = { ...stats, ...update };
    localStorage.setItem('mi-chess-stats', JSON.stringify(s));
    Object.assign(stats, s);
  }
  function loadGameHistory() {
    try { return JSON.parse(localStorage.getItem('mi-chess-history')) || []; } catch { return []; }
  }
  function saveGameHistory(history) {
    localStorage.setItem('mi-chess-history', JSON.stringify(history));
  }

  function updateStatsDisplay() {
    document.getElementById('stat-games').textContent = stats.games || 0;
    document.getElementById('stat-rating').textContent = stats.rating || 1200;
    const total = (stats.wins || 0) + (stats.losses || 0) + (stats.draws || 0);
    document.getElementById('stat-winrate').textContent = total > 0 ? Math.round((stats.wins || 0) / total * 100) + '%' : '0%';
    updatePuzzleStatsDisplay();
  }
  function updatePuzzleStatsDisplay() {
    document.getElementById('stat-puzzles').textContent = stats.puzzlesSolved || 0;
    document.getElementById('stat-streak').textContent = stats.puzzleStreak || 0;
    document.getElementById('stat-accuracy').textContent = (stats.puzzleAccuracy || 0) + '%';
    document.getElementById('detail-solved').textContent = stats.puzzlesSolved || 0;
    document.getElementById('detail-streak').textContent = stats.puzzleStreak || 0;
    document.getElementById('detail-best').textContent = stats.puzzleBestStreak || 0;
    document.getElementById('detail-acc').textContent = (stats.puzzleAccuracy || 0) + '%';
    document.getElementById('detail-time').textContent = stats.avgPuzzleTime ? stats.avgPuzzleTime + 's' : '—';
  }

  // ===== UTILS =====
  function opponent(c) { return c === Chess.WHITE ? Chess.BLACK : Chess.WHITE; }

  // ===== DAILY TIPS =====
  const tips = [
    "Control the center with pawns and pieces.",
    "Develop knights before bishops.",
    "Don't move the same piece twice in the opening.",
    "Castle early to keep your king safe.",
    "Rooks belong on open files.",
    "Knights are strong on outposts.",
    "Bishops are better than knights in open positions.",
    "A passed pawn is a criminal that should be locked up.",
    "Trade pieces when you're ahead in material.",
    "Keep your king active in the endgame.",
    "Opposition is key in king and pawn endings.",
    "Two bishops are a powerful advantage.",
    "A knight on the rim is dim.",
    "Look for checks, captures, and threats first.",
    "Always assume your opponent sees your threat."
  ];
  function setDailyTip() {
    const day = Math.floor(Date.now() / 86400000) % tips.length;
    document.getElementById('tip-text').textContent = tips[day];
  }

  // ===== START =====
  init();
  setDailyTip();
})();
