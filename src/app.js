// Constants
const PHI = (1 + Math.sqrt(5)) / 2;

// DOM Elements
const mainCanvas = document.getElementById('mainCanvas');
const graphCanvas = document.getElementById('graphCanvas');
const mainCtx = mainCanvas.getContext('2d');
const graphCtx = graphCanvas.getContext('2d');

const termSlider = document.getElementById('termSlider');
const termValue = document.getElementById('termValue');
const speedSlider = document.getElementById('speedSlider');
const speedValue = document.getElementById('speedValue');
const drawBtn = document.getElementById('drawBtn');
const resetBtn = document.getElementById('resetBtn');

const ratioN1 = document.getElementById('ratio-n1');
const ratioN2 = document.getElementById('ratio-n2');
const ratioValue = document.getElementById('ratio-value');

const natureOverlay = document.getElementById('natureOverlay');
const natureImage = document.getElementById('natureImage');
const natureButtons = document.querySelectorAll('.nature-btn');

// State
let animationId = null;
let isDrawing = false;
let currentStep = 0;
let fibSequence = [];
let rectangles = [];

// Image URLs (Unsplash - free to use)
const natureImages = {
    nautilus: 'https://images.unsplash.com/photo-1597466599360-3b9775841aec?w=600&h=600&fit=crop',
    sunflower: 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?w=600&h=600&fit=crop',
    galaxy: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=600&h=600&fit=crop'
};

// Generate Fibonacci sequence
function generateFibonacci(n) {
    const fib = [1, 1];
    for (let i = 2; i < n; i++) {
        fib[i] = fib[i - 1] + fib[i - 2];
    }
    return fib;
}

// Calculate scale factor to fit canvas
function getScaleFactor() {
    const padding = 40;
    const canvasSize = Math.min(
        mainCanvas.width / (window.devicePixelRatio || 1),
        mainCanvas.height / (window.devicePixelRatio || 1)
    ) - padding * 2;

    // Total size is determined by the last two Fibonacci numbers
    const n = fibSequence.length;
    if (n < 2) return 1;

    const totalSize = fibSequence[n - 1] + fibSequence[n - 2];
    return canvasSize / totalSize;
}

// Calculate rectangle positions for Fibonacci spiral
function calculateRectangles() {
    const scale = getScaleFactor();
    const rects = [];

    // Direction: 0=right, 1=down, 2=left, 3=up (clockwise)
    // Each rectangle is placed adjacent to the previous combined shape

    // Start position (will be adjusted later to center)
    let x = 0;
    let y = 0;

    for (let i = 0; i < fibSequence.length; i++) {
        const size = fibSequence[i];

        if (i === 0) {
            // First square at origin
            rects.push({ x: 0, y: 0, size: size });
        } else if (i === 1) {
            // Second square to the right of first
            rects.push({ x: fibSequence[0], y: 0, size: size });
        } else {
            // Get bounding box of all previous rectangles
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (let j = 0; j < i; j++) {
                minX = Math.min(minX, rects[j].x);
                minY = Math.min(minY, rects[j].y);
                maxX = Math.max(maxX, rects[j].x + rects[j].size);
                maxY = Math.max(maxY, rects[j].y + rects[j].size);
            }

            // Direction cycles: right, down, left, up
            const dir = (i - 2) % 4;

            switch (dir) {
                case 0: // Place below (moving down)
                    x = maxX - size;
                    y = maxY;
                    break;
                case 1: // Place to the left
                    x = minX - size;
                    y = maxY - size;
                    break;
                case 2: // Place above (moving up)
                    x = minX;
                    y = minY - size;
                    break;
                case 3: // Place to the right
                    x = maxX;
                    y = minY;
                    break;
            }

            rects.push({ x: x, y: y, size: size });
        }
    }

    // Calculate bounding box and center
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    rects.forEach(r => {
        minX = Math.min(minX, r.x);
        minY = Math.min(minY, r.y);
        maxX = Math.max(maxX, r.x + r.size);
        maxY = Math.max(maxY, r.y + r.size);
    });

    const totalWidth = maxX - minX;
    const totalHeight = maxY - minY;
    const canvasW = mainCanvas.width / (window.devicePixelRatio || 1);
    const canvasH = mainCanvas.height / (window.devicePixelRatio || 1);

    const offsetX = (canvasW - totalWidth * scale) / 2 - minX * scale;
    const offsetY = (canvasH - totalHeight * scale) / 2 - minY * scale;

    // Apply scale and offset
    return rects.map((r, i) => ({
        x: r.x * scale + offsetX,
        y: r.y * scale + offsetY,
        size: r.size * scale,
        value: fibSequence[i]
    }));
}

// Draw a single rectangle
function drawRectangle(rect, alpha = 1) {
    mainCtx.save();
    mainCtx.globalAlpha = alpha;

    // Rectangle border
    mainCtx.strokeStyle = `rgba(255, 215, 0, ${0.4 * alpha})`;
    mainCtx.lineWidth = 1;
    mainCtx.strokeRect(rect.x, rect.y, rect.size, rect.size);

    // Fill with subtle gradient
    const gradient = mainCtx.createLinearGradient(rect.x, rect.y, rect.x + rect.size, rect.y + rect.size);
    gradient.addColorStop(0, `rgba(255, 215, 0, ${0.02 * alpha})`);
    gradient.addColorStop(1, `rgba(255, 140, 0, ${0.04 * alpha})`);
    mainCtx.fillStyle = gradient;
    mainCtx.fillRect(rect.x, rect.y, rect.size, rect.size);

    // Number label
    if (rect.size > 25) {
        mainCtx.fillStyle = `rgba(255, 215, 0, ${0.7 * alpha})`;
        const fontSize = Math.min(rect.size * 0.25, 20);
        mainCtx.font = `bold ${fontSize}px Georgia`;
        mainCtx.textAlign = 'center';
        mainCtx.textBaseline = 'middle';
        mainCtx.fillText(rect.value, rect.x + rect.size / 2, rect.y + rect.size / 2);
    }

    mainCtx.restore();
}

// Draw spiral arc for a rectangle
function drawSpiralArc(rect, index, progress = 1) {
    const { x, y, size } = rect;

    // Arc center and angles depend on the rectangle's position in the spiral
    // Direction pattern matches rectangle placement
    let cx, cy, startAngle, endAngle;

    if (index === 0) {
        // First square: arc at bottom-right corner, going from left to top
        cx = x + size;
        cy = y + size;
        startAngle = Math.PI;           // left (180°)
        endAngle = Math.PI * 1.5;       // top (270°)
    } else if (index === 1) {
        // Second square: arc at bottom-left corner, going from top to right
        cx = x;
        cy = y + size;
        startAngle = Math.PI * 1.5;     // top (270°)
        endAngle = Math.PI * 2;         // right (360°)
    } else {
        // Subsequent squares follow the placement pattern
        const dir = (index - 2) % 4;

        switch (dir) {
            case 0: // Square placed below - arc at top-left corner
                cx = x;
                cy = y;
                startAngle = 0;                 // right (0°)
                endAngle = Math.PI * 0.5;       // bottom (90°)
                break;
            case 1: // Square placed left - arc at top-right corner
                cx = x + size;
                cy = y;
                startAngle = Math.PI * 0.5;     // bottom (90°)
                endAngle = Math.PI;             // left (180°)
                break;
            case 2: // Square placed above - arc at bottom-right corner
                cx = x + size;
                cy = y + size;
                startAngle = Math.PI;           // left (180°)
                endAngle = Math.PI * 1.5;       // top (270°)
                break;
            case 3: // Square placed right - arc at bottom-left corner
                cx = x;
                cy = y + size;
                startAngle = Math.PI * 1.5;     // top (270°)
                endAngle = Math.PI * 2;         // right (360°)
                break;
        }
    }

    // Draw arc with progress
    const actualEndAngle = startAngle + (endAngle - startAngle) * progress;

    mainCtx.beginPath();
    mainCtx.arc(cx, cy, size, startAngle, actualEndAngle);

    // Golden gradient stroke
    const gradient = mainCtx.createLinearGradient(x, y, x + size, y + size);
    gradient.addColorStop(0, '#ffd700');
    gradient.addColorStop(0.5, '#ffaa00');
    gradient.addColorStop(1, '#ff8c00');

    mainCtx.strokeStyle = gradient;
    mainCtx.lineWidth = 3;
    mainCtx.lineCap = 'round';
    mainCtx.stroke();
}

// Draw convergence graph
function drawConvergenceGraph(highlightIndex = -1) {
    const dpr = window.devicePixelRatio || 1;
    const width = graphCanvas.width / dpr;
    const height = graphCanvas.height / dpr;
    const padding = { top: 10, right: 20, bottom: 20, left: 40 };

    graphCtx.clearRect(0, 0, graphCanvas.width, graphCanvas.height);

    // Background
    graphCtx.fillStyle = '#1a1a1a';
    graphCtx.fillRect(0, 0, width, height);

    // Calculate ratios
    const ratios = [];
    for (let i = 1; i < fibSequence.length; i++) {
        ratios.push(fibSequence[i] / fibSequence[i - 1]);
    }

    if (ratios.length < 2) return;

    const graphWidth = width - padding.left - padding.right;
    const graphHeight = height - padding.top - padding.bottom;

    // Y-axis range
    const minY = 1;
    const maxY = 2.2;
    const yRange = maxY - minY;

    // Draw phi line
    const phiY = padding.top + graphHeight * (1 - (PHI - minY) / yRange);
    graphCtx.beginPath();
    graphCtx.moveTo(padding.left, phiY);
    graphCtx.lineTo(width - padding.right, phiY);
    graphCtx.strokeStyle = '#ff8c00';
    graphCtx.lineWidth = 1;
    graphCtx.setLineDash([5, 5]);
    graphCtx.stroke();
    graphCtx.setLineDash([]);

    // Phi label
    graphCtx.fillStyle = '#ff8c00';
    graphCtx.font = '10px sans-serif';
    graphCtx.textAlign = 'left';
    graphCtx.fillText('φ', width - padding.right + 5, phiY + 3);

    // Draw ratio line
    graphCtx.beginPath();
    const visibleRatios = highlightIndex >= 0 ? ratios.slice(0, highlightIndex + 1) : ratios;

    visibleRatios.forEach((ratio, i) => {
        const xPos = padding.left + (i / (ratios.length - 1)) * graphWidth;
        const yPos = padding.top + graphHeight * (1 - (ratio - minY) / yRange);

        if (i === 0) {
            graphCtx.moveTo(xPos, yPos);
        } else {
            graphCtx.lineTo(xPos, yPos);
        }
    });

    graphCtx.strokeStyle = '#ffd700';
    graphCtx.lineWidth = 2;
    graphCtx.stroke();

    // Draw points
    visibleRatios.forEach((ratio, i) => {
        const xPos = padding.left + (i / (ratios.length - 1)) * graphWidth;
        const yPos = padding.top + graphHeight * (1 - (ratio - minY) / yRange);

        graphCtx.beginPath();
        graphCtx.arc(xPos, yPos, highlightIndex === i ? 5 : 3, 0, Math.PI * 2);
        graphCtx.fillStyle = highlightIndex === i ? '#ff8c00' : '#ffd700';
        graphCtx.fill();
    });

    // Y-axis labels
    graphCtx.fillStyle = '#a0a0a0';
    graphCtx.font = '10px sans-serif';
    graphCtx.textAlign = 'right';
    graphCtx.fillText('2.0', padding.left - 5, padding.top + graphHeight * (1 - (2.0 - minY) / yRange) + 3);
    graphCtx.fillText('1.5', padding.left - 5, padding.top + graphHeight * (1 - (1.5 - minY) / yRange) + 3);
    graphCtx.fillText('1.0', padding.left - 5, padding.top + graphHeight * (1 - (1.0 - minY) / yRange) + 3);
}

// Update ratio display
function updateRatioDisplay(index) {
    if (index < 1 || index >= fibSequence.length) {
        ratioN1.textContent = '-';
        ratioN2.textContent = '-';
        ratioValue.textContent = '-';
        return;
    }

    ratioN1.textContent = index + 1;
    ratioN2.textContent = index;
    const ratio = fibSequence[index] / fibSequence[index - 1];
    ratioValue.textContent = ratio.toFixed(6);
}

// Animation loop
function animate(speed) {
    const totalSteps = rectangles.length;
    const arcDuration = 500 / speed;
    let lastTime = 0;
    let arcProgress = 0;

    function frame(timestamp) {
        if (!isDrawing) return;

        const delta = lastTime ? timestamp - lastTime : 0;
        lastTime = timestamp;

        // Clear canvas
        mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);

        // Draw completed rectangles and arcs
        for (let i = 0; i <= currentStep && i < totalSteps; i++) {
            drawRectangle(rectangles[i], 1);

            if (i < currentStep) {
                drawSpiralArc(rectangles[i], i, 1);
            } else if (i === currentStep) {
                arcProgress += delta / arcDuration;
                if (arcProgress >= 1) {
                    arcProgress = 1;
                    drawSpiralArc(rectangles[i], i, 1);
                    currentStep++;
                    arcProgress = 0;

                    updateRatioDisplay(currentStep);
                    drawConvergenceGraph(currentStep - 1);
                } else {
                    drawSpiralArc(rectangles[i], i, arcProgress);
                }
            }
        }

        if (currentStep < totalSteps) {
            animationId = requestAnimationFrame(frame);
        } else {
            isDrawing = false;
            drawBtn.textContent = '▶ 描画';
        }
    }

    animationId = requestAnimationFrame(frame);
}

// Start drawing
function startDrawing() {
    if (isDrawing) {
        isDrawing = false;
        drawBtn.textContent = '▶ 再開';
        if (animationId) {
            cancelAnimationFrame(animationId);
        }
        return;
    }

    const terms = parseInt(termSlider.value);
    const speed = parseFloat(speedSlider.value);

    fibSequence = generateFibonacci(terms);
    rectangles = calculateRectangles();

    if (currentStep >= fibSequence.length) {
        currentStep = 0;
    }

    isDrawing = true;
    drawBtn.textContent = '⏸ 一時停止';

    animate(speed);
}

// Reset
function reset() {
    isDrawing = false;
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    currentStep = 0;
    drawBtn.textContent = '▶ 描画';

    mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);

    const terms = parseInt(termSlider.value);
    fibSequence = generateFibonacci(terms);
    rectangles = calculateRectangles();

    updateRatioDisplay(0);
    drawConvergenceGraph(-1);
}

// Resize canvas
function resizeCanvas() {
    const container = mainCanvas.parentElement;
    const dpr = window.devicePixelRatio || 1;

    // Main canvas
    mainCanvas.width = container.clientWidth * dpr;
    mainCanvas.height = container.clientHeight * dpr;
    mainCtx.scale(dpr, dpr);
    mainCanvas.style.width = container.clientWidth + 'px';
    mainCanvas.style.height = container.clientHeight + 'px';

    // Graph canvas
    const graphContainer = graphCanvas.parentElement;
    graphCanvas.width = graphContainer.clientWidth * dpr;
    graphCanvas.height = 80 * dpr;
    graphCtx.scale(dpr, dpr);
    graphCanvas.style.width = graphContainer.clientWidth + 'px';
    graphCanvas.style.height = '80px';

    // Recalculate rectangles
    if (fibSequence.length > 0) {
        rectangles = calculateRectangles();

        // Redraw if needed
        if (currentStep > 0) {
            mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
            for (let i = 0; i < currentStep && i < rectangles.length; i++) {
                drawRectangle(rectangles[i], 1);
                drawSpiralArc(rectangles[i], i, 1);
            }
        }
    }

    drawConvergenceGraph(currentStep > 0 ? currentStep - 1 : -1);
}

// Nature image overlay
function setNatureImage(type) {
    natureButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-image="${type}"]`).classList.add('active');

    if (type === 'none') {
        natureOverlay.classList.remove('visible');
    } else {
        natureImage.src = natureImages[type];
        natureOverlay.classList.add('visible');
    }
}

// Event listeners
termSlider.addEventListener('input', () => {
    termValue.textContent = termSlider.value;
});

speedSlider.addEventListener('input', () => {
    speedValue.textContent = parseFloat(speedSlider.value).toFixed(1);
});

drawBtn.addEventListener('click', startDrawing);
resetBtn.addEventListener('click', reset);

natureButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        setNatureImage(btn.dataset.image);
    });
});

window.addEventListener('resize', resizeCanvas);

// Initialize
function init() {
    const terms = parseInt(termSlider.value);
    fibSequence = generateFibonacci(terms);

    resizeCanvas();
    rectangles = calculateRectangles();
    updateRatioDisplay(0);
    drawConvergenceGraph(-1);
}

init();
