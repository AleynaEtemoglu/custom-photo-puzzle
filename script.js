const imageInput = document.getElementById('imageInput');
const fileNameSpan = document.getElementById('fileName');
const difficultySelect = document.getElementById('difficulty');
const startBtn = document.getElementById('startBtn');
const hintBtn = document.getElementById('hintBtn');
const musicBtn = document.getElementById('musicBtn');
const bgMusic = document.getElementById('bgMusic');
const timerSpan = document.getElementById('timer');
const moveCountSpan = document.getElementById('moveCount');
const workspace = document.getElementById('workspace');
const targetArea = document.getElementById('targetArea');
const hintImage = document.getElementById('hintImage');
const confettiCanvas = document.getElementById('confettiCanvas');
const ctx = confettiCanvas.getContext('2d');

let currentImage = null;
let currentObjectUrl = null;
let gridSize = 6;
let pieces = [];
let moveCount = 0;
let timerInterval = null;
let secondsElapsed = 0;
let isGameActive = false;
let highestZ = 10;

// --- ARKA PLAN MÜZİĞİ VE SES EFEKTLERİ ---
let audioCtx = null;
let musicEnabled = true;

bgMusic.volume = 0.25;

function initAudioContext() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function tryPlayMusic() {
    if (!musicEnabled) return;
    bgMusic.play().catch(() => {});
}

// İlk dokunuş/tıklama anında müziği gecikmesiz başlat
document.addEventListener('pointerdown', () => {
    initAudioContext();
    if (musicEnabled && bgMusic.paused) {
        tryPlayMusic();
    }
}, { once: true });

musicBtn.addEventListener('click', () => {
    musicEnabled = !musicEnabled;
    if (musicEnabled) {
        musicBtn.textContent = 'Müzik: Açık';
        musicBtn.classList.add('active');
        tryPlayMusic();
    } else {
        musicBtn.textContent = 'Müzik: Kapalı';
        musicBtn.classList.remove('active');
        bgMusic.pause();
    }
});

function playSnapSound() {
    if (!musicEnabled) return;
    initAudioContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
}

function playVictoryFanfare() {
    if (!musicEnabled) return;
    initAudioContext();
    if (!audioCtx) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, i) => {
        const now = audioCtx.currentTime + i * 0.12;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.48);
    });
}

// --- KONFETİ SİSTEMİ ---
let confettiParticles = [];
let confettiAnimId = null;

function launchConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    confettiParticles = [];
    const colors = ['#38bdf8', '#f59e0b', '#10b981', '#ec4899', '#a855f7', '#facc15'];

    for (let i = 0; i < 160; i++) {
        confettiParticles.push({
            x: Math.random() * confettiCanvas.width,
            y: Math.random() * confettiCanvas.height - confettiCanvas.height,
            w: Math.random() * 10 + 6,
            h: Math.random() * 6 + 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            vy: Math.random() * 3 + 2.5,
            vx: (Math.random() - 0.5) * 2.5,
            angle: Math.random() * 360,
            spin: (Math.random() - 0.5) * 8
        });
    }

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    animateConfetti();
}

function animateConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    let activeCount = 0;

    confettiParticles.forEach(p => {
        p.y += p.vy;
        p.x += p.vx;
        p.angle += p.spin;

        if (p.y < confettiCanvas.height + 20) {
            activeCount++;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.angle * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        }
    });

    if (activeCount > 0) {
        confettiAnimId = requestAnimationFrame(animateConfetti);
    } else {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
}

// --- VARSAYILAN ÖRNEK GÖRSEL ---
function createDefaultImage() {
    const c = document.createElement('canvas');
    c.width = 800;
    c.height = 600;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 800, 600);
    grad.addColorStop(0, '#1d4ed8');
    grad.addColorStop(0.5, '#7c3aed');
    grad.addColorStop(1, '#db2777');
    g.fillStyle = grad;
    g.fillRect(0, 0, 800, 600);

    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.beginPath();
    g.arc(620, 140, 80, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#ffffff';
    g.font = 'bold 42px Segoe UI, sans-serif';
    g.textAlign = 'center';
    g.fillText('Kendi Fotoğrafını Seç', 400, 290);
    g.font = '24px Segoe UI, sans-serif';
    g.fillStyle = '#e2e8f0';
    g.fillText('veya bu görselle hemen başla!', 400, 335);

    const dataUrl = c.toDataURL();
    const img = new Image();
    img.onload = () => {
        currentImage = img;
        hintImage.src = dataUrl;
        setupPuzzle();
    };
    img.src = dataUrl;
}

// --- DOSYA SEÇİMİ ---
imageInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    fileNameSpan.textContent = file.name;

    if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl);
    }
    currentObjectUrl = URL.createObjectURL(file);

    const img = new Image();
    img.onload = () => {
        currentImage = img;
        hintImage.src = currentObjectUrl;
        setupPuzzle();
    };
    img.onerror = () => {
        alert('Görsel yüklenemedi. Lütfen JPG veya PNG formatında bir fotoğraf seçin.');
    };
    img.src = currentObjectUrl;
    e.target.value = '';
});

// "Karıştır" butonu: Sadece henüz yerleşmemiş parçaları kenarlara yeniden dağıtır
startBtn.addEventListener('click', () => {
    if (!currentImage) return;
    if (pieces.length === 0) {
        setupPuzzle();
        return;
    }
    scatterUnsnappedPieces();
});

difficultySelect.addEventListener('change', () => {
    gridSize = parseInt(difficultySelect.value, 10);
    if (currentImage) setupPuzzle();
});

hintBtn.addEventListener('pointerdown', () => hintImage.classList.add('visible'));
hintBtn.addEventListener('pointerup', () => hintImage.classList.remove('visible'));
hintBtn.addEventListener('pointerleave', () => hintImage.classList.remove('visible'));
hintBtn.addEventListener('pointercancel', () => hintImage.classList.remove('visible'));

function startTimer() {
    clearInterval(timerInterval);
    secondsElapsed = 0;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        secondsElapsed++;
        updateTimerDisplay();
    }, 1000);
}

function updateTimerDisplay() {
    const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
    const secs = String(secondsElapsed % 60).padStart(2, '0');
    timerSpan.textContent = `${mins}:${secs}`;
}

// --- PARÇALARI ORTA ÇERÇEVEYİ KAPATMADAN KENARLARA DAĞITMA ---
function getEdgeScatterPosition(pieceW, pieceH, usableWidth, usableHeight, boardLeft, boardTop, boardW, boardH) {
    const isMobile = usableWidth < 640;
    const zones = [];

    if (!isMobile) {
        // Masaüstünde sol ve sağ boşluklar
        if (boardLeft > pieceW * 0.6) {
            zones.push({
                minX: 6,
                maxX: Math.max(6, boardLeft - pieceW - 6),
                minY: 6,
                maxY: Math.max(6, usableHeight - pieceH - 6)
            });
        }
        const rightStart = boardLeft + boardW + 6;
        if (usableWidth - rightStart > pieceW * 0.6) {
            zones.push({
                minX: rightStart,
                maxX: Math.max(rightStart, usableWidth - pieceW - 6),
                minY: 6,
                maxY: Math.max(6, usableHeight - pieceH - 6)
            });
        }
    } else {
        // Telefonda orta çerçevenin üstü ve altı
        const topZoneMaxY = Math.max(4, boardTop - pieceH * 0.85);
        if (boardTop > 30) {
            zones.push({
                minX: 4,
                maxX: Math.max(4, usableWidth - pieceW - 4),
                minY: 4,
                maxY: topZoneMaxY
            });
        }

        const bottomStart = boardTop + boardH - pieceH * 0.15;
        const bottomMaxY = Math.max(bottomStart, usableHeight - pieceH - 4);
        if (usableHeight - (boardTop + boardH) > 30) {
            zones.push({
                minX: 4,
                maxX: Math.max(4, usableWidth - pieceW - 4),
                minY: bottomStart,
                maxY: bottomMaxY
            });
        }
    }

    if (zones.length > 0) {
        const z = zones[Math.floor(Math.random() * zones.length)];
        const x = z.minX + Math.random() * Math.max(0, z.maxX - z.minX);
        const y = z.minY + Math.random() * Math.max(0, z.maxY - z.minY);
        return { x, y };
    }

    return {
        x: Math.random() * Math.max(10, usableWidth - pieceW - 10),
        y: Math.random() * Math.max(10, usableHeight - pieceH - 10)
    };
}

function scatterUnsnappedPieces() {
    const bottomBarHeight = 62;
    const wsRect = workspace.getBoundingClientRect();
    const usableWidth = Math.max(300, wsRect.width);
    const usableHeight = Math.max(300, wsRect.height - bottomBarHeight);

    const boardLeft = parseFloat(targetArea.style.left) || 0;
    const boardTop = parseFloat(targetArea.style.top) || 0;
    const boardW = parseFloat(targetArea.style.width) || 0;
    const boardH = parseFloat(targetArea.style.height) || 0;

    pieces.forEach(p => {
        if (p.snapped) return;
        const pos = getEdgeScatterPosition(
            p.el.width,
            p.el.height,
            usableWidth,
            usableHeight,
            boardLeft,
            boardTop,
            boardW,
            boardH
        );
        p.el.style.left = `${pos.x}px`;
        p.el.style.top = `${pos.y}px`;
        p.el.style.zIndex = ++highestZ;
    });
}

function setupPuzzle() {
    if (!currentImage || !currentImage.naturalWidth) return;

    clearInterval(timerInterval);
    targetArea.classList.remove('completed');
    pieces.forEach(p => p.el.remove());
    pieces = [];
    moveCount = 0;
    moveCountSpan.textContent = '0';
    isGameActive = true;
    gridSize = parseInt(difficultySelect.value, 10);

    const bottomBarHeight = 62;
    const wsRect = workspace.getBoundingClientRect();
    const usableWidth = Math.max(300, wsRect.width);
    const usableHeight = Math.max(300, wsRect.height - bottomBarHeight);
    const isMobile = usableWidth < 640;

    // Telefonda üst ve altta parçalara geniş alan kalması için 0.48 oranı
    const maxBoardW = isMobile ? usableWidth * 0.84 : usableWidth * 0.52;
    const maxBoardH = isMobile ? usableHeight * 0.48 : usableHeight * 0.78;
    const imgRatio = currentImage.naturalWidth / currentImage.naturalHeight;

    let boardW = maxBoardW;
    let boardH = boardW / imgRatio;
    if (boardH > maxBoardH) {
        boardH = maxBoardH;
        boardW = boardH * imgRatio;
    }

    const boardLeft = (usableWidth - boardW) / 2;
    const boardTop = (usableHeight - boardH) / 2;

    targetArea.style.width = `${boardW}px`;
    targetArea.style.height = `${boardH}px`;
    targetArea.style.left = `${boardLeft}px`;
    targetArea.style.top = `${boardTop}px`;

    const pieceW = boardW / gridSize;
    const pieceH = boardH / gridSize;

    const hTabs = Array.from({ length: gridSize }, () => Array(Math.max(0, gridSize - 1)).fill(0));
    const vTabs = Array.from({ length: Math.max(0, gridSize - 1) }, () => Array(gridSize).fill(0));

    for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize - 1; c++) {
            hTabs[r][c] = Math.random() > 0.5 ? 1 : -1;
        }
    }
    for (let r = 0; r < gridSize - 1; r++) {
        for (let c = 0; c < gridSize; c++) {
            vTabs[r][c] = Math.random() > 0.5 ? 1 : -1;
        }
    }

    const tabSize = Math.min(pieceW, pieceH) * 0.22;

    for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
            const topTab = r === 0 ? 0 : -vTabs[r - 1][c];
            const bottomTab = r === gridSize - 1 ? 0 : vTabs[r][c];
            const leftTab = c === 0 ? 0 : -hTabs[r][c - 1];
            const rightTab = c === gridSize - 1 ? 0 : hTabs[r][c];

            const canvas = document.createElement('canvas');
            const pad = tabSize * 1.4;
            canvas.width = Math.ceil(pieceW + pad * 2);
            canvas.height = Math.ceil(pieceH + pad * 2);
            canvas.className = 'puzzle-piece';

            const pCtx = canvas.getContext('2d');
            pCtx.save();
            pCtx.translate(pad, pad);
            drawPiecePath(pCtx, pieceW, pieceH, tabSize, topTab, rightTab, bottomTab, leftTab);
            pCtx.clip();

            const srcX = (c * currentImage.naturalWidth) / gridSize;
            const srcY = (r * currentImage.naturalHeight) / gridSize;
            const srcW = currentImage.naturalWidth / gridSize;
            const srcH = currentImage.naturalHeight / gridSize;

            const scaleX = pieceW / srcW;
            const scaleY = pieceH / srcH;

            pCtx.drawImage(
                currentImage,
                srcX - pad / scaleX,
                srcY - pad / scaleY,
                srcW + (pad * 2) / scaleX,
                srcH + (pad * 2) / scaleY,
                -pad,
                -pad,
                pieceW + pad * 2,
                pieceH + pad * 2
            );

            pCtx.strokeStyle = 'rgba(255,255,255,0.35)';
            pCtx.lineWidth = 1.5;
            pCtx.stroke();
            pCtx.restore();

            const correctX = boardLeft + c * pieceW - pad;
            const correctY = boardTop + r * pieceH - pad;

            const pos = getEdgeScatterPosition(
                canvas.width,
                canvas.height,
                usableWidth,
                usableHeight,
                boardLeft,
                boardTop,
                boardW,
                boardH
            );

            canvas.style.left = `${pos.x}px`;
            canvas.style.top = `${pos.y}px`;
            canvas.style.zIndex = ++highestZ;

            workspace.appendChild(canvas);

            const pieceObj = {
                el: canvas,
                correctX,
                correctY,
                snapped: false,
                row: r,
                col: c
            };

            enableDrag(pieceObj, Math.max(16, Math.min(pieceW, pieceH) * 0.32));
            pieces.push(pieceObj);
        }
    }

    workspace.dataset.layoutWidth = String(wsRect.width);
    workspace.dataset.layoutHeight = String(wsRect.height);

    startTimer();
}

function drawPiecePath(ctx, w, h, t, top, right, bottom, left) {
    ctx.beginPath();
    ctx.moveTo(0, 0);

    if (top === 0) {
        ctx.lineTo(w, 0);
    } else {
        ctx.lineTo(w * 0.35, 0);
        ctx.bezierCurveTo(w * 0.35, -t * top, w * 0.65, -t * top, w * 0.65, 0);
        ctx.lineTo(w, 0);
    }

    if (right === 0) {
        ctx.lineTo(w, h);
    } else {
        ctx.lineTo(w, h * 0.35);
        ctx.bezierCurveTo(w + t * right, h * 0.35, w + t * right, h * 0.65, w, h * 0.65);
        ctx.lineTo(w, h);
    }

    if (bottom === 0) {
        ctx.lineTo(0, h);
    } else {
        ctx.lineTo(w * 0.65, h);
        ctx.bezierCurveTo(w * 0.65, h + t * bottom, w * 0.35, h + t * bottom, w * 0.35, h);
        ctx.lineTo(0, h);
    }

    if (left === 0) {
        ctx.closePath();
    } else {
        ctx.lineTo(0, h * 0.65);
        ctx.bezierCurveTo(-t * left, h * 0.65, -t * left, h * 0.35, 0, h * 0.35);
        ctx.closePath();
    }
}

function enableDrag(piece, snapThreshold) {
    let offsetX = 0;
    let offsetY = 0;
    let dragging = false;

    piece.el.addEventListener('pointerdown', (e) => {
        if (piece.snapped || !isGameActive) return;
        dragging = true;
        piece.el.classList.add('dragging');
        piece.el.style.zIndex = ++highestZ;
        piece.el.setPointerCapture(e.pointerId);

        const rect = piece.el.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;
    });

    piece.el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const wsRect = workspace.getBoundingClientRect();
        let newX = e.clientX - wsRect.left - offsetX;
        let newY = e.clientY - wsRect.top - offsetY;

        newX = Math.max(-20, Math.min(wsRect.width - piece.el.width + 20, newX));
        newY = Math.max(-20, Math.min(wsRect.height - 60 - piece.el.height + 20, newY));

        piece.el.style.left = `${newX}px`;
        piece.el.style.top = `${newY}px`;
    });

    piece.el.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        dragging = false;
        piece.el.classList.remove('dragging');
        if (piece.el.hasPointerCapture(e.pointerId)) {
            piece.el.releasePointerCapture(e.pointerId);
        }

        moveCount++;
        moveCountSpan.textContent = moveCount;

        const curX = parseFloat(piece.el.style.left);
        const curY = parseFloat(piece.el.style.top);

        if (Math.hypot(curX - piece.correctX, curY - piece.correctY) <= snapThreshold) {
            piece.el.style.left = `${piece.correctX}px`;
            piece.el.style.top = `${piece.correctY}px`;
            piece.el.classList.add('snapped');
            piece.snapped = true;
            playSnapSound();
            checkWin();
        }
    });
}

function checkWin() {
    if (pieces.every(p => p.snapped)) {
        isGameActive = false;
        clearInterval(timerInterval);
        targetArea.classList.add('completed');
        playVictoryFanfare();
        launchConfetti();
    }
}

// --- EKRAN BOYUTUNA ORANLI YENİDEN BOYUTLANDIRMA ---
let resizeTimer = null;

function calculateBoardMetrics() {
    const wsRect = workspace.getBoundingClientRect();
    const bottomBarHeight = 62;
    const usableWidth = Math.max(300, wsRect.width);
    const usableHeight = Math.max(300, wsRect.height - bottomBarHeight);
    const isMobile = usableWidth < 640;

    const maxBoardW = isMobile ? usableWidth * 0.84 : usableWidth * 0.52;
    const maxBoardH = isMobile ? usableHeight * 0.48 : usableHeight * 0.78;
    const imgRatio = currentImage.naturalWidth / currentImage.naturalHeight;

    let boardW = maxBoardW;
    let boardH = boardW / imgRatio;
    if (boardH > maxBoardH) {
        boardH = maxBoardH;
        boardW = boardH * imgRatio;
    }

    return {
        wsRect,
        usableWidth,
        usableHeight,
        boardW,
        boardH,
        boardLeft: (usableWidth - boardW) / 2,
        boardTop: (usableHeight - boardH) / 2
    };
}

function resizePuzzleToViewport() {
    if (!currentImage || pieces.length === 0) return;

    const oldRect = {
        left: parseFloat(targetArea.style.left) || 0,
        top: parseFloat(targetArea.style.top) || 0,
        width: parseFloat(targetArea.style.width) || 0,
        height: parseFloat(targetArea.style.height) || 0
    };

    if (!oldRect.width || !oldRect.height) return;

    const metrics = calculateBoardMetrics();
    const oldWorkspaceWidth = workspace.dataset.layoutWidth
        ? parseFloat(workspace.dataset.layoutWidth)
        : oldRect.left * 2 + oldRect.width;
    const oldWorkspaceHeight = workspace.dataset.layoutHeight
        ? parseFloat(workspace.dataset.layoutHeight)
        : metrics.wsRect.height;

    const fullScaleX = metrics.wsRect.width / oldWorkspaceWidth;
    const fullScaleY = metrics.wsRect.height / oldWorkspaceHeight;

    targetArea.style.width = `${metrics.boardW}px`;
    targetArea.style.height = `${metrics.boardH}px`;
    targetArea.style.left = `${metrics.boardLeft}px`;
    targetArea.style.top = `${metrics.boardTop}px`;

    const pieceW = metrics.boardW / gridSize;
    const pieceH = metrics.boardH / gridSize;
    const tabSize = Math.min(pieceW, pieceH) * 0.22;
    const pad = tabSize * 1.4;

    pieces.forEach(p => {
        const canvas = p.el;
        canvas.style.width = `${pieceW + pad * 2}px`;
        canvas.style.height = `${pieceH + pad * 2}px`;

        p.correctX = metrics.boardLeft + p.col * pieceW - pad;
        p.correctY = metrics.boardTop + p.row * pieceH - pad;

        if (p.snapped) {
            canvas.style.left = `${p.correctX}px`;
            canvas.style.top = `${p.correctY}px`;
        } else {
            const oldLeft = parseFloat(canvas.style.left) || 0;
            const oldTop = parseFloat(canvas.style.top) || 0;
            canvas.style.left = `${oldLeft * fullScaleX}px`;
            canvas.style.top = `${oldTop * fullScaleY}px`;
        }
    });

    workspace.dataset.layoutWidth = String(metrics.wsRect.width);
    workspace.dataset.layoutHeight = String(metrics.wsRect.height);

    if (confettiCanvas) {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    }
}

window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        resizePuzzleToViewport();
    }, 250);
});

createDefaultImage();