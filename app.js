// Game Configuration
const CONFIG = {
  gridSize: 8,
  gemTypes: 6,
  gemColors: ['#FF0000', '#0000FF', '#00FF00', '#FFFF00', '#FF00FF', '#FFA500'],
  scoring: {
    three_match: 100,
    four_match: 200,
    five_plus_match: 300
  },
  animationDuration: 300
};

// Game State
let gameState = {
  board: [],
  score: 0,
  moves: 0,
  matches: 0,
  selectedGem: null,
  isAnimating: false,
  isProcessing: false
};

// DOM Elements
const gameBoardEl = document.getElementById('gameBoard');
const scoreEl = document.getElementById('score');
const movesEl = document.getElementById('moves');
const matchesEl = document.getElementById('matches');
const newGameBtn = document.getElementById('newGameBtn');

// Initialize game
function initGame() {
  gameState.board = [];
  gameState.score = 0;
  gameState.moves = 0;
  gameState.matches = 0;
  gameState.selectedGem = null;
  gameState.isAnimating = false;
  gameState.isProcessing = false;
  
  updateUI();
  generateBoard();
  renderBoard();
}

// Generate initial board with no matches
function generateBoard() {
  // Create initial random board
  for (let row = 0; row < CONFIG.gridSize; row++) {
    gameState.board[row] = [];
    for (let col = 0; col < CONFIG.gridSize; col++) {
      gameState.board[row][col] = getRandomGemType();
    }
  }
  
  // Remove any initial matches
  let hasMatches = true;
  let attempts = 0;
  const maxAttempts = 100;
  
  while (hasMatches && attempts < maxAttempts) {
    hasMatches = false;
    for (let row = 0; row < CONFIG.gridSize; row++) {
      for (let col = 0; col < CONFIG.gridSize; col++) {
        // Check horizontal match
        if (col < CONFIG.gridSize - 2) {
          if (gameState.board[row][col] === gameState.board[row][col + 1] &&
              gameState.board[row][col] === gameState.board[row][col + 2]) {
            gameState.board[row][col] = getRandomGemType();
            hasMatches = true;
          }
        }
        // Check vertical match
        if (row < CONFIG.gridSize - 2) {
          if (gameState.board[row][col] === gameState.board[row + 1][col] &&
              gameState.board[row][col] === gameState.board[row + 2][col]) {
            gameState.board[row][col] = getRandomGemType();
            hasMatches = true;
          }
        }
      }
    }
    attempts++;
  }
}

// Get random gem type
function getRandomGemType() {
  return Math.floor(Math.random() * CONFIG.gemTypes);
}

// Render the game board
function renderBoard() {
  gameBoardEl.innerHTML = '';
  
  for (let row = 0; row < CONFIG.gridSize; row++) {
    for (let col = 0; col < CONFIG.gridSize; col++) {
      const gem = createGemElement(row, col, gameState.board[row][col]);
      gameBoardEl.appendChild(gem);
    }
  }
}

// Create a gem element
function createGemElement(row, col, type) {
  const gem = document.createElement('div');
  gem.className = 'gem';
  gem.dataset.row = row;
  gem.dataset.col = col;
  gem.dataset.color = type;
  gem.addEventListener('click', () => handleGemClick(row, col));
  return gem;
}

// Handle gem click
function handleGemClick(row, col) {
  if (gameState.isAnimating || gameState.isProcessing) return;
  
  // If no gem is selected, select this gem
  if (gameState.selectedGem === null) {
    gameState.selectedGem = { row, col };
    highlightGem(row, col, true);
  } else {
    // Check if clicked gem is adjacent to selected gem
    const rowDiff = Math.abs(gameState.selectedGem.row - row);
    const colDiff = Math.abs(gameState.selectedGem.col - col);
    
    if ((rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1)) {
      // Adjacent gem clicked, attempt swap
      attemptSwap(gameState.selectedGem.row, gameState.selectedGem.col, row, col);
    } else {
      // Non-adjacent gem clicked, change selection
      highlightGem(gameState.selectedGem.row, gameState.selectedGem.col, false);
      gameState.selectedGem = { row, col };
      highlightGem(row, col, true);
    }
  }
}

// Highlight/unhighlight a gem
function highlightGem(row, col, highlight) {
  const gem = getGemElement(row, col);
  if (gem) {
    if (highlight) {
      gem.classList.add('selected');
    } else {
      gem.classList.remove('selected');
    }
  }
}

// Get gem element by position
function getGemElement(row, col) {
  return gameBoardEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
}

// Attempt to swap two gems
async function attemptSwap(row1, col1, row2, col2) {
  gameState.isAnimating = true;
  
  // Swap gems in state
  const temp = gameState.board[row1][col1];
  gameState.board[row1][col1] = gameState.board[row2][col2];
  gameState.board[row2][col2] = temp;
  
  // Animate swap
  await animateSwap(row1, col1, row2, col2);
  
  // Check for matches
  const matches = findMatches();
  
  if (matches.length > 0) {
    // Valid move
    gameState.moves++;
    updateUI();
    highlightGem(row1, col1, false);
    gameState.selectedGem = null;
    
    // Process matches and cascades
    await processMatches();
  } else {
    // Invalid move, swap back
    const temp = gameState.board[row1][col1];
    gameState.board[row1][col1] = gameState.board[row2][col2];
    gameState.board[row2][col2] = temp;
    
    await animateSwap(row1, col1, row2, col2);
    highlightGem(gameState.selectedGem.row, gameState.selectedGem.col, false);
    gameState.selectedGem = null;
  }
  
  gameState.isAnimating = false;
}

// Animate gem swap
function animateSwap(row1, col1, row2, col2) {
  return new Promise(resolve => {
    const gem1 = getGemElement(row1, col1);
    const gem2 = getGemElement(row2, col2);
    
    if (!gem1 || !gem2) {
      resolve();
      return;
    }
    
    // Calculate translation
    const dx = (col2 - col1) * 100;
    const dy = (row2 - row1) * 100;
    
    gem1.style.transform = `translate(${dx}%, ${dy}%)`;
    gem2.style.transform = `translate(${-dx}%, ${-dy}%)`;
    
    setTimeout(() => {
      gem1.style.transform = '';
      gem2.style.transform = '';
      renderBoard();
      resolve();
    }, CONFIG.animationDuration);
  });
}

// Find all matches on the board
function findMatches() {
  const matches = [];
  const matched = Array(CONFIG.gridSize).fill(null).map(() => Array(CONFIG.gridSize).fill(false));
  
  // Check horizontal matches
  for (let row = 0; row < CONFIG.gridSize; row++) {
    for (let col = 0; col < CONFIG.gridSize - 2; col++) {
      const type = gameState.board[row][col];
      let count = 1;
      
      while (col + count < CONFIG.gridSize && gameState.board[row][col + count] === type) {
        count++;
      }
      
      if (count >= 3) {
        for (let i = 0; i < count; i++) {
          matched[row][col + i] = true;
        }
      }
    }
  }
  
  // Check vertical matches
  for (let col = 0; col < CONFIG.gridSize; col++) {
    for (let row = 0; row < CONFIG.gridSize - 2; row++) {
      const type = gameState.board[row][col];
      let count = 1;
      
      while (row + count < CONFIG.gridSize && gameState.board[row + count][col] === type) {
        count++;
      }
      
      if (count >= 3) {
        for (let i = 0; i < count; i++) {
          matched[row + i][col] = true;
        }
      }
    }
  }
  
  // Collect all matched positions
  for (let row = 0; row < CONFIG.gridSize; row++) {
    for (let col = 0; col < CONFIG.gridSize; col++) {
      if (matched[row][col]) {
        matches.push({ row, col });
      }
    }
  }
  
  return matches;
}

// Process matches and cascades
async function processMatches() {
  gameState.isProcessing = true;
  
  let hasMatches = true;
  
  while (hasMatches) {
    const matches = findMatches();
    
    if (matches.length === 0) {
      hasMatches = false;
      break;
    }
    
    // Highlight matching gems
    matches.forEach(({ row, col }) => {
      const gem = getGemElement(row, col);
      if (gem) gem.classList.add('matching');
    });
    
    await delay(CONFIG.animationDuration);
    
    // Calculate score
    const matchScore = calculateScore(matches.length);
    gameState.score += matchScore;
    gameState.matches++;
    updateUI();
    
    // Remove matched gems
    matches.forEach(({ row, col }) => {
      gameState.board[row][col] = -1; // Mark as empty
    });
    
    // Apply gravity and fill empty spaces
    await applyGravity();
    await fillEmptySpaces();
    
    renderBoard();
    await delay(CONFIG.animationDuration);
  }
  
  gameState.isProcessing = false;
}

// Calculate score based on match size
function calculateScore(matchSize) {
  if (matchSize >= 5) {
    return CONFIG.scoring.five_plus_match;
  } else if (matchSize === 4) {
    return CONFIG.scoring.four_match;
  } else {
    return CONFIG.scoring.three_match;
  }
}

// Apply gravity to make gems fall
async function applyGravity() {
  for (let col = 0; col < CONFIG.gridSize; col++) {
    let emptyRow = CONFIG.gridSize - 1;
    
    for (let row = CONFIG.gridSize - 1; row >= 0; row--) {
      if (gameState.board[row][col] !== -1) {
        if (row !== emptyRow) {
          gameState.board[emptyRow][col] = gameState.board[row][col];
          gameState.board[row][col] = -1;
        }
        emptyRow--;
      }
    }
  }
}

// Fill empty spaces with new gems
async function fillEmptySpaces() {
  for (let row = 0; row < CONFIG.gridSize; row++) {
    for (let col = 0; col < CONFIG.gridSize; col++) {
      if (gameState.board[row][col] === -1) {
        gameState.board[row][col] = getRandomGemType();
      }
    }
  }
}

// Update UI elements
function updateUI() {
  scoreEl.textContent = gameState.score;
  movesEl.textContent = gameState.moves;
  matchesEl.textContent = gameState.matches;
}

// Utility delay function
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Event listeners
newGameBtn.addEventListener('click', initGame);

// Start the game
initGame();