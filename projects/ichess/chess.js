/* =========================================================
   MI CHESS — Core Engine
   Full move validation: castling, en passant, promotion, check/mate
   Pure vanilla JS, no dependencies
   ========================================================= */

const Chess = (function() {
  'use strict';

  // Piece constants
  const PAWN = 'p', KNIGHT = 'n', BISHOP = 'b', ROOK = 'r', QUEEN = 'q', KING = 'k';
  const WHITE = 'w', BLACK = 'b';
  const PIECES = { w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' }, b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' } };
  const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // Board representation: 120-square (0x88) for fast move generation
  const SQUARES = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) SQUARES.push(r * 16 + f);
  }
  const OFFSETS = {
    [PAWN]: { [WHITE]: [-16, -32, -15, -17], [BLACK]: [16, 32, 15, 17] },
    [KNIGHT]: [-33, -31, -18, -14, 14, 18, 31, 33],
    [BISHOP]: [-17, -15, 15, 17],
    [ROOK]: [-16, -1, 1, 16],
    [QUEEN]: [-17, -16, -15, -1, 1, 15, 16, 17],
    [KING]: [-17, -16, -15, -1, 1, 15, 16, 17]
  };

  function createGame() {
    return {
      board: new Array(128).fill(null),
      turn: WHITE,
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      epSquare: null,
      halfmove: 0,
      fullmove: 1,
      history: [],
      captured: { w: [], b: [] },
      status: 'playing',
      result: null,
      kings: { w: 4, b: 116 },
      inCheck: false
    };
  }

  function setupPosition(game, fen) {
    if (!fen) fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    game.board.fill(null);
    game.captured = { w: [], b: [] };
    game.history = [];
    game.halfmove = 0;
    game.fullmove = 1;
    game.castling = { wK: true, wQ: true, bK: true, bQ: true };
    game.epSquare = null;
    game.status = 'playing';
    game.result = null;

    const parts = fen.split(' ');
    let sq = 0;
    for (const ch of parts[0]) {
      if (ch === '/') { sq = (Math.floor(sq / 16) + 1) * 16; continue; }
      if (ch >= '1' && ch <= '8') { sq += parseInt(ch); continue; }
      const color = ch === ch.toUpperCase() ? WHITE : BLACK;
      const piece = ch.toLowerCase();
      game.board[sq] = { type: piece, color };
      if (piece === KING) game.kings[color] = sq;
      sq++;
    }
    game.turn = parts[1] === 'w' ? WHITE : BLACK;
    game.castling.wK = parts[2].includes('K');
    game.castling.wQ = parts[2].includes('Q');
    game.castling.bK = parts[2].includes('k');
    game.castling.bQ = parts[2].includes('q');
    if (parts[3] !== '-') game.epSquare = algebraicToSquare(parts[3]);
    game.halfmove = parseInt(parts[4]) || 0;
    game.fullmove = parseInt(parts[5]) || 1;
    updateCheckStatus(game);
  }

  function algebraicToSquare(alg) {
    const file = alg.charCodeAt(0) - 97;
    const rank = 8 - parseInt(alg[1]);
    return rank * 16 + file;
  }
  function squareToAlgebraic(sq) {
    if (sq === null || sq < 0 || sq >= 128) return '-';
    const file = sq & 15;
    const rank = 8 - (sq >> 4);
    return String.fromCharCode(97 + file) + rank;
  }

  function cloneGame(game) {
    const g = createGame();
    g.board = game.board.slice();
    g.turn = game.turn;
    g.castling = { ...game.castling };
    g.epSquare = game.epSquare;
    g.halfmove = game.halfmove;
    g.fullmove = game.fullmove;
    g.history = game.history.map(h => ({ ...h }));
    g.captured = { w: [...game.captured.w], b: [...game.captured.b] };
    g.status = game.status;
    g.result = game.result;
    g.kings = { ...game.kings };
    g.inCheck = game.inCheck;
    return g;
  }

  function isOnBoard(sq) { return sq >= 0 && sq < 128 && (sq & 0x88) === 0; }
  function sameColor(p1, p2) { return p1 && p2 && p1.color === p2.color; }
  function opponent(color) { return color === WHITE ? BLACK : WHITE; }

  function updateCheckStatus(game) {
    game.inCheck = isSquareAttacked(game, game.kings[game.turn], opponent(game.turn));
  }

  function isSquareAttacked(game, sq, byColor) {
    // Pawn attacks
    const pawnDir = byColor === WHITE ? -16 : 16;
    for (const offset of [pawnDir - 1, pawnDir + 1]) {
      const target = sq + offset;
      if (isOnBoard(target)) {
        const p = game.board[target];
        if (p && p.type === PAWN && p.color === byColor) return true;
      }
    }
    // Knight
    for (const o of OFFSETS[KNIGHT]) {
      const t = sq + o;
      if (isOnBoard(t)) { const p = game.board[t]; if (p && p.type === KNIGHT && p.color === byColor) return true; }
    }
    // King
    for (const o of OFFSETS[KING]) {
      const t = sq + o;
      if (isOnBoard(t)) { const p = game.board[t]; if (p && p.type === KING && p.color === byColor) return true; }
    }
    // Sliding
    for (const piece of [BISHOP, ROOK]) {
      for (const o of OFFSETS[piece]) {
        let t = sq + o;
        while (isOnBoard(t)) {
          const p = game.board[t];
          if (p) {
            if (p.color === byColor && (p.type === piece || p.type === QUEEN)) return true;
            break;
          }
          t += o;
        }
    }
    return false;
  }

  function generateMoves(game) {
    const moves = [];
    const color = game.turn;
    const opp = opponent(color);
    const pawnDir = color === WHITE ? -16 : 16;
    const startRank = color === WHITE ? 6 : 1;
    const promotionRank = color === WHITE ? 0 : 7;

    for (const sq of SQUARES) {
      const piece = game.board[sq];
      if (!piece || piece.color !== color) continue;

      if (piece.type === PAWN) {
        // Single push
        let to = sq + pawnDir;
        if (isOnBoard(to) && !game.board[to]) {
          if ((to >> 4) === promotionRank) {
            for (const prom of [QUEEN, ROOK, BISHOP, KNIGHT]) moves.push({ from: sq, to, promotion: prom });
          } else moves.push({ from: sq, to });
          // Double push
          if ((sq >> 4) === startRank) {
            to = sq + 2 * pawnDir;
            if (isOnBoard(to) && !game.board[to]) moves.push({ from: sq, to, doublePush: true });
          }
        }
        // Captures
        for (const capOffset of [pawnDir - 1, pawnDir + 1]) {
          to = sq + capOffset;
          if (isOnBoard(to)) {
            const target = game.board[to];
            if (target && target.color === opp) {
              if ((to >> 4) === promotionRank) {
                for (const prom of [QUEEN, ROOK, BISHOP, KNIGHT]) moves.push({ from: sq, to, promotion: prom, capture: target });
              } else moves.push({ from: sq, to, capture: target });
            } else if (to === game.epSquare) {
              moves.push({ from: sq, to, epCapture: true });
            }
          }
        }
      } else if (piece.type === KNIGHT) {
        for (const o of OFFSETS[KNIGHT]) {
          const to = sq + o;
          if (isOnBoard(to)) {
            const target = game.board[to];
            if (!target || target.color === opp) moves.push({ from: sq, to, capture: target });
          }
        }
      } else if (piece.type === KING) {
        for (const o of OFFSETS[KING]) {
          const to = sq + o;
          if (isOnBoard(to)) {
            const target = game.board[to];
            if (!target || target.color === opp) moves.push({ from: sq, to, capture: target });
          }
        }
        // Castling
        if (!game.inCheck) {
          // Kingside
          if ((color === WHITE && game.castling.wK) || (color === BLACK && game.castling.bK)) {
            const ks1 = sq + 1, ks2 = sq + 2;
            if (!game.board[ks1] && !game.board[ks2] && !isSquareAttacked(game, ks1, opp) && !isSquareAttacked(game, ks2, opp)) {
              moves.push({ from: sq, to: ks2, castling: 'k' });
            }
          }
          // Queenside
          if ((color === WHITE && game.castling.wQ) || (color === BLACK && game.castling.bQ)) {
            const qs1 = sq - 1, qs2 = sq - 2, qs3 = sq - 3;
            if (!game.board[qs1] && !game.board[qs2] && !game.board[qs3] && !isSquareAttacked(game, qs1, opp) && !isSquareAttacked(game, qs2, opp)) {
              moves.push({ from: sq, to: qs2, castling: 'q' });
            }
          }
        }
      } else {
        // Sliding pieces
        const dirs = piece.type === BISHOP ? OFFSETS[BISHOP] : piece.type === ROOK ? OFFSETS[ROOK] : OFFSETS[QUEEN];
        for (const o of dirs) {
          let to = sq + o;
          while (isOnBoard(to)) {
            const target = game.board[to];
            if (!target) { moves.push({ from: sq, to }); }
            else {
              if (target.color === opp) moves.push({ from: sq, to, capture: target });
              break;
            }
            to += o;
          }
        }
      }
    }
    return moves;
  }

  function makeMove(game, move) {
    const piece = game.board[move.from];
    const captured = move.capture || (move.epCapture ? game.board[move.from + (piece.color === WHITE ? 16 : -16)] : null);
    const wasPawn = piece.type === PAWN;
    const wasKing = piece.type === KING;

    // Update halfmove clock
    if (wasPawn || captured) game.halfmove = 0; else game.halfmove++;

    // Handle captures
    if (captured) {
      game.captured[piece.color].push(captured.type);
      if (captured.type === ROOK) {
        const rookSq = move.to;
        if (piece.color === WHITE) {
          if (rookSq === 119) game.castling.bK = false;
          else if (rookSq === 112) game.castling.bQ = false;
        } else {
          if (rookSq === 7) game.castling.wK = false;
          else if (rookSq === 0) game.castling.wQ = false;
        }
      }
    }

    // Move piece
    game.board[move.to] = { ...piece };
    game.board[move.from] = null;

    // En passant capture
    if (move.epCapture) {
      const capSq = move.from + (piece.color === WHITE ? 16 : -16);
      game.board[capSq] = null;
    }

    // Castling
    if (move.castling) {
      const isKingside = move.castling === 'k';
      const rookFrom = isKingside ? move.from + 3 : move.from - 4;
      const rookTo = isKingside ? move.from + 1 : move.from - 1;
      game.board[rookTo] = game.board[rookFrom];
      game.board[rookFrom] = null;
    }

    // Promotion
    if (move.promotion) {
      game.board[move.to].type = move.promotion;
    }

    // Update king position
    if (wasKing) game.kings[piece.color] = move.to;

    // Update castling rights
    if (wasKing) {
      if (piece.color === WHITE) { game.castling.wK = false; game.castling.wQ = false; }
      else { game.castling.bK = false; game.castling.bQ = false; }
    }
    if (piece.type === ROOK) {
      if (piece.color === WHITE) {
        if (move.from === 0) game.castling.wQ = false;
        else if (move.from === 7) game.castling.wK = false;
      } else {
        if (move.from === 112) game.castling.bQ = false;
        else if (move.from === 119) game.castling.bK = false;
      }
    }
    // Rook captured
    if (captured && captured.type === ROOK) {
      if (piece.color === WHITE) {
        if (move.to === 0) game.castling.wQ = false;
        else if (move.to === 7) game.castling.wK = false;
      } else {
        if (move.to === 112) game.castling.bQ = false;
        else if (move.to === 119) game.castling.bK = false;
      }
    }

    // En passant square
    if (wasPawn && move.doublePush) {
      game.epSquare = move.from + pawnDir;
    } else {
      game.epSquare = null;
    }

    // Switch turn
    game.turn = opponent(game.turn);
    if (game.turn === WHITE) game.fullmove++;

    // Record move
    game.history.push({ ...move, piece: piece.type, captured: captured ? captured.type : null, fen: getFEN(game) });

    // Update check status
    updateCheckStatus(game);

    // Check for game end
    const legalMoves = generateLegalMoves(game);
    if (legalMoves.length === 0) {
      if (game.inCheck) {
        game.status = 'checkmate';
        game.result = game.turn === WHITE ? 'black' : 'white';
      } else {
        game.status = 'stalemate';
        game.result = 'draw';
      }
    } else if (game.halfmove >= 100) {
      game.status = 'draw';
      game.result = 'draw';
    } else if (isThreefoldRepetition(game)) {
      game.status = 'draw';
      game.result = 'draw';
    }

    return game;
  }

  function generateLegalMoves(game) {
    const pseudo = generateMoves(game);
    const legal = [];
    for (const move of pseudo) {
      const g2 = cloneGame(game);
      makeMove(g2, move);
      if (!g2.inCheck) legal.push(move);
    }
    return legal;
  }

  function isThreefoldRepetition(game) {
    const currentFEN = getFEN(game).split(' ').slice(0, 4).join(' ');
    let count = 0;
    for (const h of game.history) {
      const hFEN = h.fen.split(' ').slice(0, 4).join(' ');
      if (hFEN === currentFEN) count++;
      if (count >= 3) return true;
    }
    return false;
  }

  function getFEN(game) {
    let fen = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const sq = r * 16 + f;
        const p = game.board[sq];
        if (!p) { empty++; continue; }
        if (empty > 0) { fen += empty; empty = 0; }
        let ch = p.type.toUpperCase();
        if (p.color === BLACK) ch = ch.toLowerCase();
        fen += ch;
      }
      if (empty > 0) fen += empty;
      if (r < 7) fen += '/';
    }
    fen += ' ' + game.turn;
    let cast = '';
    if (game.castling.wK) cast += 'K';
    if (game.castling.wQ) cast += 'Q';
    if (game.castling.bK) cast += 'k';
    if (game.castling.bQ) cast += 'q';
    fen += ' ' + (cast || '-');
    fen += ' ' + (game.epSquare ? squareToAlgebraic(game.epSquare) : '-');
    fen += ' ' + game.halfmove + ' ' + game.fullmove;
    return fen;
  }

  function getMoveSAN(game, move) {
    const piece = game.board[move.from];
    if (!piece) return '';
    const isCapture = !!move.capture || !!move.epCapture;
    const toAlg = squareToAlgebraic(move.to);

    if (piece.type === KING && move.castling) return move.castling === 'k' ? 'O-O' : 'O-O-O';
    if (piece.type === PAWN) {
      if (isCapture) return squareToAlgebraic(move.from)[0] + 'x' + toAlg + (move.promotion ? '=' + move.promotion.toUpperCase() : '');
      return toAlg + (move.promotion ? '=' + move.promotion.toUpperCase() : '');
    }
    const pieceChar = piece.type.toUpperCase();
    // Disambiguation
    const legal = generateLegalMoves(game);
    const samePieceMoves = legal.filter(m => m.from !== move.from && game.board[m.from]?.type === piece.type && m.to === move.to);
    let disambig = '';
    if (samePieceMoves.length > 0) {
      const sameFile = samePieceMoves.some(m => (m.from & 15) === (move.from & 15));
      const sameRank = samePieceMoves.some(m => (m.from >> 4) === (move.from >> 4));
      if (!sameFile) disambig = squareToAlgebraic(move.from)[0];
      else if (!sameRank) disambig = squareToAlgebraic(move.from)[1];
      else disambig = squareToAlgebraic(move.from);
    }
    return pieceChar + disambig + (isCapture ? 'x' : '') + toAlg;
  }

  function findMoveBySAN(game, san) {
    const legal = generateLegalMoves(game);
    for (const m of legal) {
      if (getMoveSAN(game, m) === san) return m;
    }
    return null;
  }

  // Simple evaluation for engine
  function evaluate(game) {
    let score = 0;
    for (const sq of SQUARES) {
      const p = game.board[sq];
      if (!p) continue;
      const val = PIECE_VALUES[p.type];
      // Positional bonuses
      let posBonus = 0;
      if (p.type === PAWN) {
        const rank = sq >> 4;
        posBonus = p.color === WHITE ? (7 - rank) * 10 : rank * 10;
      } else if (p.type === KNIGHT || p.type === BISHOP) {
        const file = sq & 15;
        const rank = sq >> 4;
        const centerDist = Math.abs(file - 3.5) + Math.abs(rank - 3.5);
        posBonus = (7 - centerDist) * 5;
      }
      score += (p.color === WHITE ? 1 : -1) * (val + posBonus);
    }
    return score;
  }

  function findBestMove(game, depth) {
    const legal = generateLegalMoves(game);
    if (legal.length === 0) return null;
    let bestMove = legal[0];
    let bestScore = -Infinity;
    const color = game.turn;
    const multiplier = color === WHITE ? 1 : -1;

    for (const move of legal) {
      const g2 = cloneGame(game);
      makeMove(g2, move);
      const score = -minimax(g2, depth - 1, -Infinity, Infinity, -multiplier) * multiplier;
      if (score > bestScore) { bestScore = score; bestMove = move; }
    }
    return bestMove;
  }

  function minimax(game, depth, alpha, beta, color) {
    if (depth === 0 || game.status !== 'playing') return evaluate(game) * color;
    const legal = generateLegalMoves(game);
    if (legal.length === 0) return game.inCheck ? -20000 * color : 0;
    let best = -Infinity;
    for (const move of legal) {
      const g2 = cloneGame(game);
      makeMove(g2, move);
      const score = -minimax(g2, depth - 1, -beta, -alpha, -color);
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }

  // Puzzles - mate in 1 positions
  const PUZZLES = [
    { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', solution: 'f7', name: "Scholar's Mate" },
    { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', solution: 'e5', name: "King's Pawn" },
    { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', solution: 'f7', name: "Fried Liver" },
    { fen: 'rnbqkb1r/pppp1ppp/5n2/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 3 4', solution: 'f7', name: "Queen on f3" },
    { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', solution: 'f7', name: "Scholar's Mate 2" },
    { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1', solution: 'e4', name: "Starting Position" },
    { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 2', solution: 'c4', name: "English Opening" },
    { fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6 0 3', solution: 'd5', name: "French Defense" },
    { fen: 'rnbqkb1r/pppppppp/5n2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 1 2', solution: 'c4', name: "Alekhine's Defense" },
    { fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 3 4', solution: 'c5', name: "Sicilian" }
  ];

  // Public API
  return {
    createGame,
    setupPosition,
    cloneGame,
    generateMoves,
    generateLegalMoves,
    makeMove,
    getFEN,
    getMoveSAN,
    findMoveBySAN,
    findBestMove,
    evaluate,
    isSquareAttacked,
    PUZZLES,
    PIECES,
    SQUARES,
    algebraicToSquare,
    squareToAlgebraic,
    WHITE, BLACK
  };
})();

// Export for module usage
if (typeof module !== 'undefined') module.exports = Chess;
