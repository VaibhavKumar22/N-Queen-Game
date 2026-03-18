
class NQueensGame {
    constructor() {
        this.boardSize = 8; // Default board size
        this.board = [];
        this.queens = [];
        this.gameWon = false;
        this.audioContext = null;
        this.suggestionCount = 0;
        this.suggestionLimit = 0;

        // Initialize the game
        this.initializeGame();
        this.setupEventListeners();
    }

    // Initialize or reset the board
    initializeGame() {
        // Create empty board (0 = empty, 1 = queen)
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(0));
        this.queens = [];
        this.gameWon = false;
        this.suggestionCount = 0;
        this.suggestionLimit = Math.floor(this.boardSize / 2);

        this.createBoard();
        this.updateDisplay();
        this.updateSuggestionButton();
    }

    // Create HTML board structure
    createBoard() {
        const gameBoard = document.getElementById('gameBoard');
        gameBoard.innerHTML = '';
        gameBoard.style.gridTemplateColumns = `repeat(${this.boardSize}, 1fr)`;

        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                const cell = document.createElement('div');
                cell.className = `cell ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                cell.dataset.row = row;
                cell.dataset.col = col;

                // Click & Drag events
                cell.addEventListener('click', () => this.handleCellClick(row, col));
                cell.addEventListener('dragover', (e) => this.handleDragOver(e));
                cell.addEventListener('drop', (e) => this.handleDrop(e, row, col));

                gameBoard.appendChild(cell);
            }
        }
    }

    // Handle click on a cell
    handleCellClick(row, col) {
        if (this.gameWon) return;

        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);

        // Remove queen if already exists
        if (this.board[row][col] === 1) {
            this.removeQueen(row, col);
            return;
        }

        // Place queen if valid
        if (this.isValidPlacement(row, col)) {
            this.placeQueen(row, col);

            if (this.queens.length === this.boardSize) {
                this.gameWon = true;
                this.updateStatus('🎉 Congratulations! You solved the puzzle!');
                this.showWinAnimation();
                this.playWinSound();
                this.updateSuggestionButton();
            }
        } else {
            this.showInvalidPlacementWithThreats(row, col);
        }
    }

    // Check if placement is valid (row, column, diagonals)
    isValidPlacement(row, col) {
        // Row check
        for (let c = 0; c < this.boardSize; c++) if (this.board[row][c] === 1) return false;

        // Column check
        for (let r = 0; r < this.boardSize; r++) if (this.board[r][col] === 1) return false;

        // Diagonal check
        for (let r = 0; r < this.boardSize; r++) {
            for (let c = 0; c < this.boardSize; c++) {
                if (this.board[r][c] === 1 && Math.abs(row - r) === Math.abs(col - c)) return false;
            }
        }

        return true;
    }

    // Place a queen on the board
    placeQueen(row, col) {
        this.board[row][col] = 1;
        this.queens.push({ row, col });

        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        cell.classList.add('queen');
        cell.innerHTML = '♕';
        cell.draggable = true;

        cell.addEventListener('dragstart', (e) => this.handleDragStart(e, row, col));
        cell.addEventListener('dragend', (e) => this.handleDragEnd(e));

        this.updateDisplay();
        this.updateStatus(`Queen placed at (${row + 1}, ${col + 1})`);
    }

    // Remove a queen from the board
    removeQueen(row, col) {
        this.board[row][col] = 0;
        this.queens = this.queens.filter(q => !(q.row === row && q.col === col));

        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        cell.classList.remove('queen');
        cell.innerHTML = '';
        cell.draggable = false;

        this.updateDisplay();
        this.updateStatus('Queen removed');
    }

    // Show invalid placement and threats
    showInvalidPlacementWithThreats(row, col) {
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        cell.classList.add('invalid');
        cell.innerHTML = '❌';
        this.playWrongMoveSound();

        this.showThreatenedPositions(row, col);

        setTimeout(() => {
            cell.classList.remove('invalid');
            cell.innerHTML = '';
            this.clearThreatenedPositions();
        }, 2000);

        this.updateStatus('Invalid placement! Queens cannot threaten each other.');
    }

    // Highlight threatened positions for feedback
    showThreatenedPositions(row, col) {
        // Row threats
        for (let c = 0; c < this.boardSize; c++) {
            if (c !== col) {
                const cell = document.querySelector(`[data-row="${row}"][data-col="${c}"]`);
                if (!cell.classList.contains('queen')) cell.classList.add('blocked');
            }
        }

        // Column threats
        for (let r = 0; r < this.boardSize; r++) {
            if (r !== row) {
                const cell = document.querySelector(`[data-row="${r}"][data-col="${col}"]`);
                if (!cell.classList.contains('queen')) cell.classList.add('blocked');
            }
        }

        // Diagonal threats
        for (let r = 0; r < this.boardSize; r++) {
            for (let c = 0; c < this.boardSize; c++) {
                if (r !== row && c !== col && Math.abs(row - r) === Math.abs(col - c)) {
                    const cell = document.querySelector(`[data-row="${r}"][data-col="${c}"]`);
                    if (!cell.classList.contains('queen')) cell.classList.add('blocked');
                }
            }
        }
    }

    // Clear highlighted threats
    clearThreatenedPositions() {
        document.querySelectorAll('.cell.blocked').forEach(cell => cell.classList.remove('blocked'));
    }

    // --- Drag and Drop ---
    handleDragStart(e, row, col) {
        e.dataTransfer.setData('text/plain', `${row},${col}`);
        e.dataTransfer.effectAllowed = 'move';
        this.draggedQueen = { row, col };
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';

        const cell = e.target.closest('.cell');
        if (cell && !cell.classList.contains('queen')) cell.classList.add('drag-over');
    }

    handleDrop(e, targetRow, targetCol) {
        e.preventDefault();

        // Clear previous drag-over highlights
        document.querySelectorAll('.cell.drag-over').forEach(cell => cell.classList.remove('drag-over'));

        if (!this.draggedQueen) return;

        const { row: sourceRow, col: sourceCol } = this.draggedQueen;

        if (sourceRow === targetRow && sourceCol === targetCol) {
            this.draggedQueen = null;
            return;
        }

        if (this.isValidPlacement(targetRow, targetCol)) {
            this.removeQueen(sourceRow, sourceCol);
            this.placeQueen(targetRow, targetCol);

            this.updateStatus(`Queen moved from (${sourceRow + 1}, ${sourceCol + 1}) to (${targetRow + 1}, ${targetCol + 1})`);

            if (this.queens.length === this.boardSize) {
                this.gameWon = true;
                this.updateStatus('🎉 Congratulations! You solved the puzzle!');
                this.showWinAnimation();
                this.playWinSound();
                this.updateSuggestionButton();
            }
        } else {
            this.showInvalidPlacementWithThreats(targetRow, targetCol);
            this.updateStatus('Cannot move queen to invalid position');
        }

        this.draggedQueen = null;
    }

    handleDragEnd(e) {
        document.querySelectorAll('.cell.drag-over').forEach(cell => cell.classList.remove('drag-over'));
    }

    // --- Display updates ---
    updateDisplay() {
        document.getElementById('queensPlaced').textContent = `Queens: ${this.queens.length}`;
        document.getElementById('maxQueens').textContent = ` / ${this.boardSize}`;
    }

    updateStatus(message) {
        document.getElementById('status').textContent = message;
    }

    updateSuggestionButton() {
        const suggestButton = document.getElementById('suggestMove');
        if (!suggestButton) return;

        const remaining = Math.max(this.suggestionLimit - this.suggestionCount, 0);
        suggestButton.textContent = `Next Move Suggestion (${remaining})`;
        suggestButton.disabled = this.gameWon || remaining <= 0;
    }

    showWinAnimation() {
        document.querySelectorAll('.cell.queen').forEach((cell, i) => {
            setTimeout(() => {
                cell.style.animation = 'pulse 0.5s ease-in-out';
            }, i * 100);
        });
    }

    // --- Audio ---
    getAudioContext() {
        if (!this.audioContext) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return null;
            this.audioContext = new AudioContextClass();
        }

        // Browsers can suspend audio contexts until user gesture happens.
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume().catch(() => {});
        }

        return this.audioContext;
    }

    playTone(frequency, startOffset, duration, type = 'sine', volume = 0.08) {
        const context = this.getAudioContext();
        if (!context) return;

        const oscillator = context.createOscillator();
        const gainNode = context.createGain();
        const startTime = context.currentTime + startOffset;
        const endTime = startTime + duration;

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, startTime);
        gainNode.gain.setValueAtTime(0.0001, startTime);
        gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, endTime);

        oscillator.connect(gainNode);
        gainNode.connect(context.destination);

        oscillator.start(startTime);
        oscillator.stop(endTime);
    }

    playWrongMoveSound() {
        // Short descending "error" sound.
        this.playTone(260, 0, 0.12, 'square', 0.07);
        this.playTone(180, 0.1, 0.14, 'square', 0.07);
    }

    playWinSound() {
        // Quick celebratory arpeggio.
        this.playTone(523.25, 0.00, 0.16, 'triangle', 0.08); // C5
        this.playTone(659.25, 0.12, 0.16, 'triangle', 0.08); // E5
        this.playTone(783.99, 0.24, 0.18, 'triangle', 0.08); // G5
        this.playTone(1046.5, 0.38, 0.26, 'triangle', 0.09); // C6
    }

    // Reset the board
    reset() {
        this.initializeGame();
        this.updateStatus('Game reset. Place queens on the board');
    }

    // Suggest one valid next move from a solvable continuation
    suggestNextMove() {
        if (this.gameWon) return;

        if (this.suggestionCount >= this.suggestionLimit) {
            this.updateStatus(`No suggestions left. Limit is ${this.suggestionLimit} for this game.`);
            this.updateSuggestionButton();
            return;
        }

        const move = this.findSuggestedMove();
        if (!move) {
            this.updateStatus('No valid suggestion found from the current queen positions.');
            return;
        }

        this.placeQueen(move.row, move.col);
        this.suggestionCount += 1;
        this.updateSuggestionButton();
        this.updateStatus(`Suggestion used: placed queen at (${move.row + 1}, ${move.col + 1})`);

        if (this.queens.length === this.boardSize) {
            this.gameWon = true;
            this.updateStatus('🎉 Congratulations! You solved the puzzle!');
            this.showWinAnimation();
            this.playWinSound();
            this.updateSuggestionButton();
        }
    }

    // Find one next queen placement that still allows a full solution
    findSuggestedMove() {
        const n = this.boardSize;
        const colsByRow = Array(n).fill(-1);

        for (const queen of this.queens) {
            if (colsByRow[queen.row] !== -1 && colsByRow[queen.row] !== queen.col) return null;
            colsByRow[queen.row] = queen.col;
        }

        const canPlace = (row, col) => {
            for (let r = 0; r < n; r++) {
                if (r === row || colsByRow[r] === -1) continue;
                const placedCol = colsByRow[r];
                if (placedCol === col) return false;
                if (Math.abs(row - r) === Math.abs(col - placedCol)) return false;
            }
            return true;
        };

        const solveFromRow = (row) => {
            if (row >= n) return true;

            // Keep pre-placed queens fixed.
            if (colsByRow[row] !== -1) {
                if (!canPlace(row, colsByRow[row])) return false;
                return solveFromRow(row + 1);
            }

            for (let col = 0; col < n; col++) {
                if (!canPlace(row, col)) continue;
                colsByRow[row] = col;
                if (solveFromRow(row + 1)) return true;
                colsByRow[row] = -1;
            }
            return false;
        };

        if (!solveFromRow(0)) return null;

        const occupiedRows = new Set(this.queens.map(q => q.row));
        for (let row = 0; row < n; row++) {
            if (!occupiedRows.has(row) && colsByRow[row] !== -1 && this.board[row][colsByRow[row]] === 0) {
                return { row, col: colsByRow[row] };
            }
        }

        return null;
    }

    // Solve the board automatically
    solve() {
        const solution = this.findSolution();
        if (solution) {
            this.reset();
            solution.forEach((col, row) => {
                setTimeout(() => {
                    this.placeQueen(row, col);
                }, row * 200);
            });

            setTimeout(() => {
                this.gameWon = true;
                this.updateStatus('🎉 Solution found!');
                this.playWinSound();
                this.updateSuggestionButton();
            }, solution.length * 200 + 500);
        } else {
            this.updateStatus('No solution found for this board size.');
        }
    }

    // Backtracking solution algorithm
    findSolution() {
        const board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(0));

        const isSafe = (row, col) => {
            for (let c = 0; c < this.boardSize; c++) if (board[row][c] === 1) return false;
            for (let r = 0; r < this.boardSize; r++) if (board[r][col] === 1) return false;

            for (let r = 0; r < this.boardSize; r++) {
                for (let c = 0; c < this.boardSize; c++) {
                    if (board[r][c] === 1 && Math.abs(row - r) === Math.abs(col - c)) return false;
                }
            }

            return true;
        };

        const solveRecursive = (row) => {
            if (row >= this.boardSize) return true;

            for (let col = 0; col < this.boardSize; col++) {
                if (isSafe(row, col)) {
                    board[row][col] = 1;
                    if (solveRecursive(row + 1)) return true;
                    board[row][col] = 0;
                }
            }

            return false;
        };

        if (solveRecursive(0)) {
            const solution = [];
            for (let row = 0; row < this.boardSize; row++) {
                for (let col = 0; col < this.boardSize; col++) {
                    if (board[row][col] === 1) {
                        solution.push(col);
                        break;
                    }
                }
            }
            return solution;
        }

        return null;
    }

    // --- Event listeners ---
    setupEventListeners() {
        document.getElementById('newGame').addEventListener('click', () => {
            this.boardSize = parseInt(document.getElementById('boardSize').value);
            this.initializeGame();
        });

        document.getElementById('reset').addEventListener('click', () => this.reset());
        document.getElementById('solve').addEventListener('click', () => this.solve());
        document.getElementById('suggestMove').addEventListener('click', () => this.suggestNextMove());
        document.getElementById('boardSize').addEventListener('change', () => {
            this.boardSize = parseInt(document.getElementById('boardSize').value);
            this.initializeGame();
        });
    }
}

// Initialize game on page load
document.addEventListener('DOMContentLoaded', () => new NQueensGame());

// CSS animation for win celebration
const style = document.createElement('style');
style.textContent = `
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.1); }
        100% { transform: scale(1); }
    }
`;
document.head.appendChild(style);
