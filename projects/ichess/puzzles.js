/* =========================================================
   MI CHESS — Puzzles Page
   Tactics trainer with collections, streak tracking
   ========================================================= */

(function() {
  'use strict';

  // ===== PUZZLE DATA =====
  const PUZZLES = [
    { id: 1, fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', solution: 'f7', name: "Scholar's Mate", rating: 800, motif: 'Mate in 1' },
    { id: 2, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', solution: 'e5', name: "King's Pawn", rating: 600, motif: 'Opening' },
    { id: 3, fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', solution: 'f7', name: "Fried Liver", rating: 900, motif: 'Sacrifice' },
    { id: 4, fen: 'rnbqkb1r/pppp1ppp/5n2/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 3 4', solution: 'f7', name: "Queen on f3", rating: 750, motif: 'Mate in 1' },
    { id: 5, fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1', solution: 'e4', name: "Starting Position", rating: 500, motif: 'First Move' },
    { id: 6, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 2', solution: 'c4', name: "English Opening", rating: 700, motif: 'Opening' },
    { id: 7, fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6 0 3', solution: 'd5', name: "French Defense", rating: 850, motif: 'Pawn Break' },
    { id: 8, fen: 'rnbqkb1r/pppppppp/5n2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 1 2', solution: 'c4', name: "Alekhine's Defense", rating: 800, motif: 'Opening' },
    { id: 9, fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 3 4', solution: 'c5', name: "Sicilian", rating: 900, motif: 'Pawn Break' },
    { id: 10, fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', solution: 'f7', name: "Scholar's Mate 2", rating: 800, motif: 'Mate in 1' },
    { id: 11, fen: 'rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 4 5', solution: 'g5', name: "Italian Game", rating: 1000, motif: 'Attack' },
    { id: 12, fen: 'r1bq1rk1/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB2RK1 w - - 4 5', solution: 'f7', name: "Castled King", rating: 1100, motif: 'Mate in 1' },
    { id: 13, fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1', solution: 'd4', name: "Queen's Pawn", rating: 600, motif: 'Opening' },
    { id: 14, fen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 4', solution: 'c3', name: "Italian Gambit", rating: 950, motif: 'Tactics' },
    { id: 15, fen: 'rnbqkb1r/pppppppp/5n2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 1 2', solution: 'Nc3', name: "Main Line", rating: 850, motif: 'Development' },
    { id: 16, fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', solution: 'O-O', name: "Castling", rating: 700, motif: 'King Safety' },
    { id: 17, fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 5', solution: 'Bg5', name: "Pin", rating: 900, motif: 'Pin' },
    { id: 18, fen: 'r1bqkbnr/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 4', solution: 'Nxe5', name: "Capture", rating: 1000, motif: 'Tactics' },
    { id: 19, fen: 'rnbqkb1r/pppp1ppp/5n2/4p3/2B1P3/8/PPPP1PPP/RNBQKBNR w KQkq - 2 3', solution: 'c3', name: "Preparation", rating: 800, motif: 'Strategy' },
    { id: 20, fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5', solution: 'd4', name: "Center Control", rating: 900, motif: 'Pawn Break' }
  ];

  const COLLECTIONS = [
    { id: 'mate1', name: 'Mate in 1', count: 50, icon: '★', desc: 'Basic checkmate patterns' },
    { id: 'forks', name: 'Forks & Double Attacks', count: 40, icon: '♞', desc: 'Knight and queen forks' },
    { id: 'pins', name: 'Pins & Skewers', count: 35, icon: '♝', desc: 'Line piece tactics' },
    { id: 'discovered', name: 'Discovered Attacks', count: 30, icon: '⚔', desc: 'Unmasking attacks' },
    { id: 'sacrifices', name: 'Sacrifices', count: 25, icon: '♛', desc: 'Material for position' },
    { id: 'endgame', name: 'Endgame Tactics', count: 20, icon: '♟', desc: 'Practical endgames' }
  ];

  // ===== STATE =====
  let puzzleIndex = 0;
  let puzzleGame = null;
  let selectedSquare = null;
  let validMoves = [];
  let puzzleAttempts = 0;
  let puzzleSolved = false;
  let puzzleStartTime = 0;

  const stats = loadPuzzleStats();

  // ===== DOM =====
  const boardEl = document.getElementById('puzzle-board');
  const puzzleNumberEl = document.getElementById('puzzle-number');
  const puzzleThemeEl = document.getElementById('puzzle-theme');
  const puzzleFeedbackEl = document.getElementById('puzzle-feedback');
  const nextPuzzleBtn = document.getElementById('next-puzzle');
  const prevPuzzleBtn = document.getElementById('prev-puzzle');
  const showSolutionBtn = document.getElementById('show-solution');
  const puzzleRatingEl = document.getElementById('puzzle-rating');
  const puzzleMotifEl = document.getElementById('puzzle-motif');
  const collectionListEl = document.getElementById('collection-list');
  const streakVisualEl = document.getElementById('streak-visual');

  // ===== INIT =====
  function init() {
    renderCollections();
    loadPuzzle(0);
    updateStatsDisplay();
    renderStreakVisual();
    bindEvents();
    setDailyTip();
  }

  function bindEvents() {
    nextPuzzleBtn.addEventListener('click', () => loadPuzzle(puzzleIndex + 1));
    prevPuzzleBtn.addEventListener('click', () => loadPuzzle(puzzleIndex - 1));
    showSolutionBtn.addEventListener('click', showPuzzleSolution);

    // Keyboard
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'n') loadPuzzle(puzzleIndex + 1);
      if (e.key === 'ArrowLeft' || e.key === 'p') loadPuzzle(puzzleIndex - 1);
      if (e.key === 's') showPuzzleSolution();
    });
  }

  // ===== PUZZLE LOGIC =====
  function loadPuzzle(index) {
    if (index >= PUZZLES.length) index = 0;
    if (index < 0) index = PUZZLES.length - 1;
    puzzleIndex = index;
    const p = PUZZLES[index];

    puzzleGame = Chess.createGame();
    Chess.setupPosition(puzzleGame, p.fen);
    puzzleAttempts = 0;
    puzzleSolved = false;
    puzzleStartTime = Date.now();

    selectedSquare = null;
    validMoves = [];
    renderBoard(boardEl, puzzleGame);

    puzzleNumberEl.textContent = `#${index + 1}`;
    puzzleThemeEl.textContent = p.name;
    puzzleRatingEl.textContent = `Rating: ${p.rating}`;
    puzzleMotifEl.textContent = `Theme: ${p.motif}`;
    puzzleFeedbackEl.textContent = '';
    puzzleFeedbackEl.className = 'puzzle-feedback';
    nextPuzzleBtn.disabled = true;
    prevPuzzleBtn.disabled = false;
    showSolutionBtn.disabled = false;

    // Auto-flip if black to move
    const flip = puzzleGame.turn === Chess.BLACK;
    renderBoard(boardEl, puzzleGame, flip);
  }

  function handleSquareClick(sq) {
    if (puzzleSolved) return;

    const piece = puzzleGame.board[sq];
    const myTurn = (puzzleGame.turn === Chess.WHITE); // Player always plays from bottom

    if (selectedSquare === null) {
      if (piece && piece.color === puzzleGame.turn) {
        selectedSquare = sq;
        validMoves = Chess.generateLegalMoves(puzzleGame).filter(m => m.from === sq).map(m => m.to);
        renderBoard(boardEl, puzzleGame);
      }
    } else {
      if (sq === selectedSquare) {
        selectedSquare = null;
        validMoves = [];
        renderBoard(boardEl, puzzleGame);
      } else if (validMoves.includes(sq)) {
        const move = Chess.generateLegalMoves(puzzleGame).find(m => m.from === selectedSquare && m.to === sq);
        if (move) {
          makePuzzleMove(move);
        }
        selectedSquare = null;
        validMoves = [];
        renderBoard(boardEl, puzzleGame);
      } else if (piece && piece.color === puzzleGame.turn) {
        selectedSquare = sq;
        validMoves = Chess.generateLegalMoves(puzzleGame).filter(m => m.from === sq).map(m => m.to);
        renderBoard(boardEl, puzzleGame);
      } else {
        selectedSquare = null;
        validMoves = [];
        renderBoard(boardEl, puzzleGame);
      }
    }
  }

  function makePuzzleMove(move) {
    puzzleAttempts++;
    const san = Chess.getMoveSAN(puzzleGame, move);
    const targetSq = Chess.algebraicToSquare(PUZZLES[puzzleIndex].solution);

    Chess.makeMove(puzzleGame, move);

    if (move.to === targetSq) {
      puzzleSolved = true;
      const timeTaken = Math.round((Date.now() - puzzleStartTime) / 1000);
      puzzleFeedbackEl.textContent = `Correct! Solved in ${puzzleAttempts} attempt${puzzleAttempts > 1 ? 's' : ''}, ${timeTaken}s`;
      puzzleFeedbackEl.className = 'puzzle-feedback correct';
      nextPuzzleBtn.disabled = false;
      savePuzzleStats(true, timeTaken);
    } else {
      puzzleFeedbackEl.textContent = `Not the best move. Try again. (${san})`;
      puzzleFeedbackEl.className = 'puzzle-feedback wrong';
      // Reset position
      const p = PUZZLES[puzzleIndex];
      Chess.setupPosition(puzzleGame, p.fen);
      selectedSquare = null;
      validMoves = [];
      renderBoard(boardEl, puzzleGame);
    }
  }

  function showPuzzleSolution() {
    const targetSq = Chess.algebraicToSquare(PUZZLES[puzzleIndex].solution);
    const move = Chess.generateLegalMoves(puzzleGame).find(m => m.to === targetSq);
    if (move) {
      Chess.makeMove(puzzleGame, move);
      renderBoard(boardEl, puzzleGame);
      puzzleFeedbackEl.textContent = `Solution: ${PUZZLES[puzzleIndex].solution}`;
      puzzleFeedbackEl.className = 'puzzle-feedback hint';
    }
    showSolutionBtn.disabled = true;
  }

  // ===== BOARD RENDERING =====
  function renderBoard(boardEl, g, flip = false) {
    boardEl.innerHTML = '';
    const squares = Chess.SQUARES.slice();
    if (flip) squares.reverse();

    for (const sq of squares) {
      const piece = g.board[sq];
      const isLight = ((sq >> 4) + (sq & 15)) % 2 === 0;
      const div = document.createElement('div');
      div.className = 'square ' + (isLight ? 'light' : 'dark');
      div.dataset.square = sq;

      if (sq === selectedSquare) div.classList.add('selected');
      if (validMoves.includes(sq)) div.classList.add('valid-move');
      if (g.inCheck && sq === g.kings[g.turn]) div.classList.add('check');

      if (piece) {
        div.textContent = Chess.PIECES[piece.color][piece.type];
        div.classList.add('piece', piece.color);
      }

      div.addEventListener('click', () => handleSquareClick(sq));

      boardEl.appendChild(div);
    }
  }

  // ===== STATS =====
  function loadPuzzleStats() {
    try { return JSON.parse(localStorage.getItem('mi-chess-puzzle-stats')) || {}; } catch { return {}; }
  }
  function savePuzzleStats(solved, time) {
    const s = loadPuzzleStats();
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
    // Streak history (last 30 days)
    const today = new Date().toISOString().slice(0, 10);
    const history = s.streakHistory = s.streakHistory || {};
    history[today] = (history[today] || 0) + (solved ? 1 : 0);
    localStorage.setItem('mi-chess-puzzle-stats', JSON.stringify(s));
    Object.assign(stats, s);
    updateStatsDisplay();
    renderStreakVisual();
  }

  function updateStatsDisplay() {
    document.getElementById('stat-puzzles').textContent = stats.puzzlesSolved || 0;
    document.getElementById('stat-streak').textContent = stats.puzzleStreak || 0;
    document.getElementById('stat-accuracy').textContent = (stats.puzzleAccuracy || 0) + '%';
    document.getElementById('stat-avgtime').textContent = stats.avgPuzzleTime ? stats.avgPuzzleTime + 's' : '—';
    document.getElementById('detail-solved').textContent = stats.puzzlesSolved || 0;
    document.getElementById('detail-streak').textContent = stats.puzzleStreak || 0;
    document.getElementById('detail-best').textContent = stats.puzzleBestStreak || 0;
    document.getElementById('detail-acc').textContent = (stats.puzzleAccuracy || 0) + '%';
    document.getElementById('detail-time').textContent = stats.avgPuzzleTime ? stats.avgPuzzleTime + 's' : '—';
  }

  function renderStreakVisual() {
    if (!streakVisualEl) return;
    const history = stats.streakHistory || {};
    const days = 30;
    let html = '<div class="streak-heatmap">';
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().slice(0, 10);
      const count = history[key] || 0;
      let intensity = 0;
      if (count > 0) intensity = Math.min(4, count);
      html += `<div class="streak-day" data-date="${key}" data-count="${count}" style="--intensity: ${intensity}"></div>`;
    }
    html += '</div><p class="streak-legend"><span>Less</span><span>More</span></p>';
    streakVisualEl.innerHTML = html;
  }

  function renderCollections() {
    if (!collectionListEl) return;
    collectionListEl.innerHTML = COLLECTIONS.map(c => `
      <a class="collection-card" href="#${c.id}">
        <span class="collection-icon">${c.icon}</span>
        <div class="collection-info">
          <h4>${c.name}</h4>
          <p>${c.desc}</p>
        </div>
        <span class="collection-count">${c.count} puzzles</span>
      </a>
    `).join('');
  }

  function setDailyTip() {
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
    const day = Math.floor(Date.now() / 86400000) % tips.length;
    document.getElementById('tip-text').textContent = tips[day];
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
