document.addEventListener('DOMContentLoaded', () => {
    const gameBoard = document.getElementById('game-board');
    const scoreDisplay = document.getElementById('score');
    const pieceContainer = document.getElementById('piece-container');
    const gameOverModal = document.getElementById('game-over-modal');
    const finalScoreDisplay = document.getElementById('final-score');
    const restartButton = document.getElementById('restart-button');

    const BOARD_SIZE = 10;
    let board = [];
    let score = 0;
    let currentPieces = [];
    let isAnimating = false;
    
    // New state for custom drag/drop
    let dragged = {
        piece: null,
        element: null,
        original: null,
        offsetX: 0,
        offsetY: 0,
    };

    const PIECES = [
        // I
        { shape: [[1, 1, 1, 1]], width: 4, height: 1, color: 1 },
        { shape: [[1], [1], [1], [1]], width: 1, height: 4, color: 1 },
        // L
        { shape: [[1, 0], [1, 0], [1, 1]], width: 2, height: 3, color: 2 },
        { shape: [[1, 1, 1], [1, 0, 0]], width: 3, height: 2, color: 2 },
        // J
        { shape: [[0, 1], [0, 1], [1, 1]], width: 2, height: 3, color: 3 },
        { shape: [[1, 0, 0], [1, 1, 1]], width: 3, height: 2, color: 3 },
        // T
        { shape: [[1, 1, 1], [0, 1, 0]], width: 3, height: 2, color: 4 },
        { shape: [[1, 0], [1, 1], [1, 0]], width: 2, height: 3, color: 4 },
        // S
        { shape: [[0, 1, 1], [1, 1, 0]], width: 3, height: 2, color: 5 },
        { shape: [[1, 0], [1, 1], [0, 1]], width: 2, height: 3, color: 5 },
        // Z
        { shape: [[1, 1, 0], [0, 1, 1]], width: 3, height: 2, color: 6 },
        { shape: [[0, 1], [1, 1], [1, 0]], width: 2, height: 3, color: 6 },
        // O
        { shape: [[1, 1], [1, 1]], width: 2, height: 2, color: 7 },
        // Dots
        { shape: [[1]], width: 1, height: 1, color: 1 },
        { shape: [[1, 1]], width: 2, height: 1, color: 2 },
        { shape: [[1], [1]], width: 1, height: 2, color: 2 },
        { shape: [[1, 1, 1]], width: 3, height: 1, color: 3 },
        { shape: [[1], [1], [1]], width: 1, height: 3, color: 3 },
    ];

    function initializeBoard() {
        board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
        gameBoard.innerHTML = '';
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');
                cell.dataset.row = r;
                cell.dataset.col = c;
                gameBoard.appendChild(cell);
            }
        }
    }

    let lastPreviewCells = [];

    function clearPreview() {
        lastPreviewCells.forEach(cell => {
            cell.classList.remove('preview-valid', 'preview-invalid');
        });
        lastPreviewCells = [];
    }

    function showPreview(row, col, piece) {
        clearPreview();
        if (!piece) return;
        const isValid = canPlacePiece(row, col, piece);
        const previewClass = isValid ? 'preview-valid' : 'preview-invalid';

        for (let r = 0; r < piece.height; r++) {
            for (let c = 0; c < piece.width; c++) {
                if (piece.shape[r][c]) {
                    const boardRow = row + r;
                    const boardCol = col + c;
                    if (boardRow >= 0 && boardRow < BOARD_SIZE && boardCol >= 0 && boardCol < BOARD_SIZE) {
                        const cell = gameBoard.querySelector(`[data-row='${boardRow}'][data-col='${boardCol}']`);
                        if (cell) {
                            cell.classList.add(previewClass);
                            lastPreviewCells.push(cell);
                        }
                    }
                }
            }
        }
    }

    function createPieceElement(pieceData) {
        const pieceElement = document.createElement('div');
        pieceElement.classList.add('piece');
        pieceElement.style.gridTemplateRows = `repeat(${pieceData.height}, 1fr)`;
        pieceElement.style.gridTemplateColumns = `repeat(${pieceData.width}, 1fr)`;
        
        for (let r = 0; r < pieceData.height; r++) {
            for (let c = 0; c < pieceData.width; c++) {
                const cell = document.createElement('div');
                cell.classList.add('piece-cell');
                if (pieceData.shape[r][c]) {
                    cell.classList.add(`color-${pieceData.color}`);
                }
                pieceElement.appendChild(cell);
            }
        }
        
        pieceElement.addEventListener('mousedown', (e) => {
            if (isAnimating) return;
            e.preventDefault();
            
            const originalElement = e.currentTarget;
            originalElement.classList.add('ghost');

            const clonedElement = originalElement.cloneNode(true);
            clonedElement.classList.add('dragging');
            document.body.appendChild(clonedElement);

            const rect = originalElement.getBoundingClientRect();
            dragged = {
                piece: pieceData,
                element: clonedElement,
                original: originalElement,
                offsetX: e.clientX - rect.left,
                offsetY: e.clientY - rect.top,
            };
            
            moveDraggedPiece(e.pageX, e.pageY);

            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        });

        return pieceElement;
    }
    
    function generateNewPieces() {
        pieceContainer.innerHTML = '';
        currentPieces = [];
        for (let i = 0; i < 3; i++) {
            const pieceData = PIECES[Math.floor(Math.random() * PIECES.length)];
            const pieceElement = createPieceElement(pieceData);
            const pieceInfo = { pieceData, element: pieceElement };
            currentPieces.push(pieceInfo);
            pieceContainer.appendChild(pieceElement);
        }
    }

    function canPlacePiece(row, col, piece) {
        for (let r = 0; r < piece.height; r++) {
            for (let c = 0; c < piece.width; c++) {
                if (piece.shape[r][c]) {
                    const boardRow = row + r;
                    const boardCol = col + c;
                    if (boardRow >= BOARD_SIZE || boardCol >= BOARD_SIZE || boardRow < 0 || boardCol < 0 || board[boardRow][boardCol]) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    function placePiece(row, col, piece) {
        let pointsEarned = 0;
        for (let r = 0; r < piece.height; r++) {
            for (let c = 0; c < piece.width; c++) {
                if (piece.shape[r][c]) {
                    const boardRow = row + r;
                    const boardCol = col + c;
                    board[boardRow][boardCol] = piece.color;
                    pointsEarned++;
                }
            }
        }
        updateScore(pointsEarned);
        updateBoard();
    }

    function updateBoard() {
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                const cell = gameBoard.querySelector(`[data-row='${r}'][data-col='${c}']`);
                cell.className = 'cell';
                if (board[r][c]) {
                    cell.classList.add('filled', `color-${board[r][c]}`);
                }
            }
        }
    }
    
    function updateScore(points) {
        score += points;
        scoreDisplay.textContent = score;
    }

    function clearLines() {
        if (isAnimating) return false;
        let rowsToClear = [];
        let colsToClear = [];

        for (let r = 0; r < BOARD_SIZE; r++) {
            if (board[r].every(cell => cell > 0)) rowsToClear.push(r);
        }
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board.every(row => row[c] > 0)) colsToClear.push(c);
        }
        
        const linesCleared = rowsToClear.length + colsToClear.length;

        if (linesCleared > 0) {
            isAnimating = true;
            const cellsToAnimate = new Set();
            rowsToClear.forEach(r => {
                for (let c = 0; c < BOARD_SIZE; c++) cellsToAnimate.add(gameBoard.querySelector(`[data-row='${r}'][data-col='${c}']`));
            });
            colsToClear.forEach(c => {
                for (let r = 0; r < BOARD_SIZE; r++) cellsToAnimate.add(gameBoard.querySelector(`[data-row='${r}'][data-col='${c}']`));
            });

            cellsToAnimate.forEach(cell => cell.classList.add('clearing'));

            setTimeout(() => {
                rowsToClear.forEach(r => { for (let c = 0; c < BOARD_SIZE; c++) board[r][c] = 0; });
                colsToClear.forEach(c => { for (let r = 0; r < BOARD_SIZE; r++) board[r][c] = 0; });
                
                updateScore(linesCleared * 10 * linesCleared);
                updateBoard();
                isAnimating = false;

                if (pieceContainer.children.length === 0) generateNewPieces();
                if (isGameOver()) showGameOver();
            }, 400);

            return true;
        }
        return false;
    }
    
    function isGameOver() {
        const remainingPieceElements = Array.from(pieceContainer.children);
        if (remainingPieceElements.length === 0) return false;

        const remainingPieces = currentPieces.filter(p => remainingPieceElements.includes(p.element));

        for (const piece of remainingPieces) {
            for (let r = 0; r < BOARD_SIZE; r++) {
                for (let c = 0; c < BOARD_SIZE; c++) {
                    if (canPlacePiece(r, c, piece.pieceData)) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    function showGameOver() {
        finalScoreDisplay.textContent = score;
        gameOverModal.classList.remove('hidden');
    }

    function restartGame() {
        score = 0;
        updateScore(0);
        initializeBoard();
        generateNewPieces();
        gameOverModal.classList.add('hidden');
    }

    // --- Custom Drag and Drop Handlers ---
    function getCellFromCoords(x, y) {
        const boardRect = gameBoard.getBoundingClientRect();
        if (x < boardRect.left || x > boardRect.right || y < boardRect.top || y > boardRect.bottom) {
            return null;
        }
        
        const firstCell = gameBoard.querySelector('.cell');
        if (!firstCell) return null;
        const cellRect = firstCell.getBoundingClientRect();
        const cellWidth = cellRect.width;
        const cellHeight = cellRect.height;
        const gap = 2; // From CSS gap property

        const col = Math.floor((x - boardRect.left) / (cellWidth + gap));
        const row = Math.floor((y - boardRect.top) / (cellHeight + gap));

        if (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
            return { row, col };
        }
        return null;
    }

    function moveDraggedPiece(pageX, pageY) {
        if (!dragged.element) return;
        dragged.element.style.left = `${pageX - dragged.offsetX}px`;
        dragged.element.style.top = `${pageY - dragged.offsetY}px`;
    }

    function handleMouseMove(e) {
        if (!dragged.element) return;
        moveDraggedPiece(e.pageX, e.pageY);
        
        const target = getCellFromCoords(e.clientX, e.clientY);
        if (target) {
            showPreview(target.row, target.col, dragged.piece);
            const cellElement = gameBoard.querySelector(`[data-row='${target.row}'][data-col='${target.col}']`);
            const cellRect = cellElement.getBoundingClientRect();
            dragged.element.style.left = `${cellRect.left}px`;
            dragged.element.style.top = `${cellRect.top}px`;
        } else {
            clearPreview();
        }
    }

    function handleMouseUp(e) {
        if (!dragged.element) return;

        const target = getCellFromCoords(e.clientX, e.clientY);
        let placed = false;
        if (target && canPlacePiece(target.row, target.col, dragged.piece)) {
            placePiece(target.row, target.col, dragged.piece);
            dragged.original.remove();
            placed = true;
        }

        clearPreview();
        document.body.removeChild(dragged.element);
        if (!placed) {
            dragged.original.classList.remove('ghost');
        }
        dragged = { piece: null, element: null, original: null, offsetX: 0, offsetY: 0 };
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);

        if (placed) {
            const animationStarted = clearLines();
            if (!animationStarted) {
                if (pieceContainer.children.length === 0) generateNewPieces();
                if (isGameOver()) showGameOver();
            }
        }
    }
    
    restartButton.addEventListener('click', restartGame);

    // Initial game start
    initializeBoard();
    generateNewPieces();
});