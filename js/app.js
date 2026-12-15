/* =========================================================
   Party-Drehscheibe – Rad, Töne, Konfetti, Begriffe und Timer
   Reines JavaScript ohne Bibliotheken und ohne Netzwerkzugriffe.
   ========================================================= */
(function () {
    'use strict';

    /* =========================================================
       1. KATEGORIEN UND 8 SEGMENTE
       ========================================================= */
    const categories = [
        {
            id: 'legen',
            label: 'Sachen legen',
            icon: '🧱',
            color: '#FF595E',      // Korallrot
            borderColor: '#ff8589',
            textColor: '#ffffff',
            prompt: 'Schnapp dir Bausteine, Stifte oder Gegenstände auf dem Tisch und lege den gesuchten Begriff – ohne zu reden!'
        },
        {
            id: 'pantomime',
            label: 'Pantomime',
            icon: '🎭',
            color: '#8AC926',      // Limettengrün
            borderColor: '#b5e46c',
            textColor: '#0f172a',
            prompt: 'Lippen versiegelt! Stelle den Begriff nur mit Körpersprache, Gestik und Mimik dar. Keine Geräusche!'
        },
        {
            id: 'erklaeren',
            label: 'Erklären',
            icon: '💬',
            color: '#FFCA3A',      // Sonnengelb
            borderColor: '#ffe082',
            textColor: '#0f172a',
            prompt: 'Umschreibe den Begriff mit eigenen Worten! Das Wort selbst oder Wortstämme dürfen natürlich nicht genannt werden.'
        },
        {
            id: 'zeichnen',
            label: 'Zeichnen',
            icon: '🎨',
            color: '#1982C4',      // Ozeanblau
            borderColor: '#56b4f5',
            textColor: '#ffffff',
            prompt: 'Stift zücken und losmalen! Buchstaben, Zahlen und geheime Handzeichen sind beim Zeichnen strengstens verboten.'
        }
    ];

    // 8 Segmente im Wechsel 0,1,2,3,0,1,2,3 → gleiche Kategorien liegen sich genau gegenüber
    const segments = [
        categories[0], categories[1], categories[2], categories[3],
        categories[0], categories[1], categories[2], categories[3]
    ];

    // Begriffe für Runden ohne eigene Spielkarten (500 Stück, siehe js/begriffe.js)
    const partyWords = (typeof PARTY_WORDS !== 'undefined' && PARTY_WORDS.length) ? PARTY_WORDS : ['Kaffeemaschine'];

    /* =========================================================
       2. TÖNE (Web Audio, alles im Browser erzeugt)
       ========================================================= */
    let audioCtx = null;
    let soundEnabled = true;

    function initAudio() {
        try {
            if (!audioCtx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return;
                audioCtx = new Ctx();
            }
            if (audioCtx.state === 'suspended') audioCtx.resume();
        } catch (e) { /* Audio nicht verfügbar */ }
    }

    function toggleSound() {
        soundEnabled = !soundEnabled;
        document.getElementById('soundIcon').textContent = soundEnabled ? '🔊' : '🔇';
        document.getElementById('soundLabel').textContent = soundEnabled ? 'Ton an' : 'Ton aus';
        document.getElementById('soundToggleBtn').setAttribute('aria-pressed', String(soundEnabled));
        if (soundEnabled) initAudio();
    }

    // Mechanisches Klicken, wenn ein Pin am Zeiger vorbeiläuft
    function playTickSound() {
        if (!soundEnabled || !audioCtx) return;
        try {
            const t = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(520, t);
            osc.frequency.exponentialRampToValueAtTime(110, t + 0.035);
            gain.gain.setValueAtTime(0.22, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(t);
            osc.stop(t + 0.04);
        } catch (e) { /* ignorieren */ }
    }

    // Fröhlicher Akkord beim Ergebnis
    function playWinSound() {
        if (!soundEnabled || !audioCtx) return;
        try {
            [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => { // C5, E5, G5, C6
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                const start = audioCtx.currentTime + idx * 0.08;
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.18, start);
                gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(start);
                osc.stop(start + 0.46);
            });
        } catch (e) { /* ignorieren */ }
    }

    // Summer, wenn der Timer abläuft
    function playBuzzerSound() {
        if (!soundEnabled || !audioCtx) return;
        try {
            [0, 0.22, 0.44].forEach(offset => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                const start = audioCtx.currentTime + offset;
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(220, start);
                osc.frequency.setValueAtTime(180, start + 0.1);
                gain.gain.setValueAtTime(0.2, start);
                gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(start);
                osc.stop(start + 0.19);
            });
        } catch (e) { /* ignorieren */ }
    }

    /* =========================================================
       3. KONFETTI (eigene kleine Umsetzung, ohne Bibliothek)
       ========================================================= */
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const confettiCanvas = document.getElementById('confettiCanvas');
    const confettiCtx = confettiCanvas.getContext('2d');
    let confettiParticles = [];
    let confettiRunning = false;

    function fireConfetti(colors) {
        if (reduceMotion) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        confettiCanvas.width = Math.round(w * dpr);
        confettiCanvas.height = Math.round(h * dpr);
        confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const originX = w / 2;
        const originY = h * 0.6;
        for (let i = 0; i < 70; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * (65 * Math.PI / 180) * 1.6;
            const speed = 9 + Math.random() * 9;
            confettiParticles.push({
                x: originX,
                y: originY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 6 + Math.random() * 6,
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 0.4,
                tilt: Math.random() * Math.PI,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 0,
                maxLife: 110 + Math.random() * 50
            });
        }
        if (!confettiRunning) {
            confettiRunning = true;
            requestAnimationFrame(stepConfetti);
        }
    }

    function stepConfetti() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        confettiCtx.clearRect(0, 0, w, h);
        confettiParticles = confettiParticles.filter(p => p.life < p.maxLife && p.y < h + 40);
        for (const p of confettiParticles) {
            p.life++;
            p.vx *= 0.96;
            p.vy = p.vy * 0.96 + 0.45; // Luftwiderstand + Schwerkraft
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.vrot;
            p.tilt += 0.12;
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            confettiCtx.save();
            confettiCtx.globalAlpha = alpha;
            confettiCtx.translate(p.x, p.y);
            confettiCtx.rotate(p.rot);
            confettiCtx.scale(1, Math.cos(p.tilt));
            confettiCtx.fillStyle = p.color;
            confettiCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
            confettiCtx.restore();
        }
        if (confettiParticles.length) {
            requestAnimationFrame(stepConfetti);
        } else {
            confettiRunning = false;
            confettiCtx.clearRect(0, 0, w, h);
        }
    }

    /* =========================================================
       4. RAD ZEICHNEN UND DREHEN
       ========================================================= */
    const canvas = document.getElementById('wheelCanvas');
    const ctx = canvas.getContext('2d');
    const numSegments = segments.length;          // 8 Segmente
    const arcSize = (2 * Math.PI) / numSegments;  // 45 Grad
    const pointerAngle = -Math.PI / 2;            // Zeiger oben (12 Uhr)
    const TAU = 2 * Math.PI;

    // Startwinkel: Segment 0 steht mittig unter dem Zeiger
    let currentRotation = pointerAngle - arcSize / 2;
    let isSpinning = false;
    let roundCount = 0;

    const mainBtn = document.getElementById('mainSpinBtn');
    const centerBtn = document.getElementById('centerSpinBtn');
    const spinBtnText = document.getElementById('spinBtnText');
    const pointer = document.getElementById('wheelPointer');

    function drawWheel() {
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const outerRadius = w / 2 - 10;
        const wheelRadius = outerRadius - 18;

        ctx.clearRect(0, 0, w, h);

        // 1. Dunkler Rahmen
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerRadius, 0, TAU);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#334155';
        ctx.stroke();
        ctx.restore();

        // 2. Die 8 Segmente
        for (let i = 0; i < numSegments; i++) {
            const startAngle = currentRotation + i * arcSize;
            const endAngle = startAngle + arcSize;
            const seg = segments[i];

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, wheelRadius, startAngle, endAngle);
            ctx.closePath();
            ctx.fillStyle = seg.color;
            ctx.fill();
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#0f172a';
            ctx.stroke();
            ctx.restore();

            // Emoji und Beschriftung in der Segmentmitte
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(startAngle + arcSize / 2);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            ctx.font = '44px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
            ctx.fillText(seg.icon, wheelRadius * 0.8, 0);

            // Beschriftung zwischen Mittelknopf und Emoji; lange Wörter werden kleiner,
            // damit sie nie unter den Knopf in der Mitte rutschen.
            const labelInner = wheelRadius * 0.31;
            const labelOuter = wheelRadius * 0.8 - 30;
            const maxLabelWidth = labelOuter - labelInner;
            let fontSize = 24;
            ctx.font = '700 ' + fontSize + 'px "Fredoka", sans-serif';
            const measured = ctx.measureText(seg.label).width;
            if (measured > maxLabelWidth) {
                fontSize = Math.max(14, Math.floor(fontSize * maxLabelWidth / measured));
                ctx.font = '700 ' + fontSize + 'px "Fredoka", sans-serif';
            }
            ctx.fillStyle = seg.textColor;
            if (seg.textColor === '#ffffff') {
                ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
                ctx.shadowBlur = 4;
                ctx.shadowOffsetX = 1;
                ctx.shadowOffsetY = 1;
            }
            ctx.fillText(seg.label, (labelInner + labelOuter) / 2, 0);
            ctx.restore();
        }

        // 3. Innerer Schattenring
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, wheelRadius, 0, TAU);
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
        ctx.stroke();
        ctx.restore();

        // 4. Goldene Pins auf den Segmentgrenzen
        for (let i = 0; i < numSegments; i++) {
            const pinAngle = currentRotation + i * arcSize;
            const px = cx + Math.cos(pinAngle) * (wheelRadius + 7);
            const py = cy + Math.sin(pinAngle) * (wheelRadius + 7);
            ctx.save();
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, TAU);
            ctx.fillStyle = '#facc15';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#0f172a';
            ctx.stroke();
            ctx.restore();
        }
    }

    // Welches Segment (0–7) steht gerade unter dem Zeiger?
    function getActiveSegmentIndex() {
        let relative = (pointerAngle - currentRotation) % TAU;
        if (relative < 0) relative += TAU;
        return Math.floor(relative / arcSize) % numSegments;
    }

    // Zeiger kurz wippen lassen
    let bumpTimer = null;
    function animatePointerBump() {
        pointer.classList.add('bump');
        clearTimeout(bumpTimer);
        bumpTimer = setTimeout(() => pointer.classList.remove('bump'), 65);
    }

    function easeOutQuart(t) {
        return 1 - Math.pow(1 - t, 4);
    }

    function spinWheel() {
        if (isSpinning) return;
        initAudio();
        isSpinning = true;

        mainBtn.disabled = true;
        centerBtn.disabled = true;
        canvas.classList.add('is-spinning');
        spinBtnText.textContent = 'Rad dreht sich...';

        // Zielsegment zufällig, Haltepunkt mit Abstand zu den Trennlinien (10–90 % des Segments),
        // damit nie genau auf einer Linie gestoppt wird.
        const targetIndex = Math.floor(Math.random() * numSegments);
        const offsetInSegment = (0.1 + Math.random() * 0.8) * arcSize;
        // Gewünschte Endrotation: pointerAngle - rotation ≡ targetIndex*arcSize + offset (mod 2π)
        let finalRotation = pointerAngle - (targetIndex * arcSize + offsetInSegment);
        let delta = (finalRotation - currentRotation) % TAU;
        if (delta < 0) delta += TAU;
        const extraSpins = (6 + Math.floor(Math.random() * 4)) * TAU; // 6 bis 9 volle Umdrehungen
        const totalDelta = extraSpins + delta;

        const startRotation = currentRotation;
        const duration = 4200 + Math.random() * 800; // 4,2 bis 5,0 Sekunden
        const startTime = performance.now();
        let lastSegmentIndex = getActiveSegmentIndex();

        function animateStep(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            currentRotation = startRotation + totalDelta * easeOutQuart(progress);
            drawWheel();

            const seg = getActiveSegmentIndex();
            if (seg !== lastSegmentIndex) {
                lastSegmentIndex = seg;
                playTickSound();
                animatePointerBump();
            }

            if (progress < 1) {
                requestAnimationFrame(animateStep);
            } else {
                currentRotation = currentRotation % TAU;
                drawWheel();
                isSpinning = false;
                mainBtn.disabled = false;
                centerBtn.disabled = false;
                canvas.classList.remove('is-spinning');
                spinBtnText.textContent = 'Nochmal drehen!';
                showWinningResult(segments[getActiveSegmentIndex()]);
            }
        }

        requestAnimationFrame(animateStep);
    }

    function showWinningResult(segment) {
        roundCount++;
        playWinSound();
        fireConfetti([segment.color, '#ffffff', '#facc15']);

        const card = document.getElementById('resultCard');
        const iconBox = document.getElementById('resultIconBox');
        const title = document.getElementById('resultTitle');
        const prompt = document.getElementById('resultPrompt');
        const glow = document.getElementById('resultGlow');

        card.classList.remove('animate-pop');
        void card.offsetWidth; // Animation neu starten
        card.classList.add('animate-pop');

        card.style.borderColor = segment.color;
        glow.style.backgroundColor = segment.color;
        glow.classList.add('is-colored');
        iconBox.style.backgroundColor = segment.color;
        iconBox.style.borderColor = segment.borderColor;
        iconBox.textContent = segment.icon;

        title.textContent = segment.label;
        title.style.color = segment.color;
        prompt.textContent = segment.prompt;
        document.getElementById('spinCounter').textContent = 'Runde #' + roundCount;

        // Neue Runde: Timer zurück auf volle Zeit, falls er gerade nicht läuft
        if (!isTimerRunning) resetTimer();
    }

    /* =========================================================
       5. ZUFALLS-BEGRIFF (ohne Wiederholung, bis alle dran waren)
       ========================================================= */
    let wordBag = [];
    let lastWord = '';

    function nextWord() {
        if (!wordBag.length) {
            wordBag = partyWords.slice();
            for (let i = wordBag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [wordBag[i], wordBag[j]] = [wordBag[j], wordBag[i]];
            }
            // Nicht zweimal hintereinander denselben Begriff beim Neumischen
            if (wordBag[wordBag.length - 1] === lastWord && wordBag.length > 1) {
                [wordBag[0], wordBag[wordBag.length - 1]] = [wordBag[wordBag.length - 1], wordBag[0]];
            }
        }
        lastWord = wordBag.pop();
        return lastWord;
    }

    const wordStage = document.getElementById('wordStage');
    const wordText = document.getElementById('secretWordText');
    const wordBtn = document.getElementById('wordBtn');
    const wordBtnText = document.getElementById('wordBtnText');
    const hideWordBtn = document.getElementById('hideWordBtn');
    const wordCounter = document.getElementById('wordCounter');
    let isRollingWord = false;

    // Leises, helles Klicken für jede Station der Wort-Walze
    function playRollTick(step) {
        if (!soundEnabled || !audioCtx) return;
        try {
            const t = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(880 + step * 25, t);
            gain.gain.setValueAtTime(0.05, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(t);
            osc.stop(t + 0.035);
        } catch (e) { /* ignorieren */ }
    }

    // Kurzes „Pling-Pling“, wenn der Begriff feststeht
    function playRevealSound() {
        if (!soundEnabled || !audioCtx) return;
        try {
            [987.77, 1318.51].forEach((freq, idx) => { // H5, E6
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                const start = audioCtx.currentTime + idx * 0.09;
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.16, start);
                gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(start);
                osc.stop(start + 0.36);
            });
        } catch (e) { /* ignorieren */ }
    }

    // Schriftgröße so wählen, dass auch das längste Wort in eine Zeile passt (kein Umbruch mitten im Wort)
    const measureCtx = document.createElement('canvas').getContext('2d');
    function setWordText(text) {
        wordText.textContent = text;
        wordText.style.fontSize = '';
        if (wordStage.classList.contains('is-empty')) return;
        const cs = getComputedStyle(wordText);
        const size = parseFloat(cs.fontSize);
        measureCtx.font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily;
        const longest = Math.max.apply(null, text.split(/\s+/).map(t => measureCtx.measureText(t).width));
        const available = wordStage.clientWidth - 40;
        if (longest > available) wordText.style.fontSize = Math.floor(size * available / longest) + 'px';
    }

    function animateWord(keyframes, duration) {
        if (reduceMotion || !wordText.animate) return;
        wordText.animate(keyframes, { duration: duration, easing: 'ease-out' });
    }

    function updateWordCounter() {
        const left = wordBag.length;
        wordCounter.textContent = left === 0
            ? 'alle ' + partyWords.length + ' durch – neu gemischt'
            : 'noch ' + left + ' von ' + partyWords.length;
    }

    function setCovered(covered) {
        wordStage.classList.toggle('is-covered', covered);
        hideWordBtn.setAttribute('aria-pressed', String(covered));
        const label = covered ? 'Begriff zeigen' : 'Begriff verdecken';
        hideWordBtn.title = label;
        hideWordBtn.setAttribute('aria-label', label);
        hideWordBtn.textContent = covered ? '👀' : '🙈';
    }

    // Walze: Begriffe rattern durch, werden langsamer und bleiben beim gezogenen Begriff stehen
    function generateRandomWord() {
        if (isRollingWord) return;
        initAudio();
        const finalWord = nextWord();
        isRollingWord = true;
        wordBtn.disabled = true;
        hideWordBtn.disabled = true;
        wordStage.disabled = true;
        wordBtnText.textContent = 'Wird gezogen...';
        setCovered(false);
        wordStage.classList.remove('is-empty', 'is-landed');
        wordStage.classList.add('is-rolling');

        const land = () => {
            setWordText(finalWord);
            wordStage.classList.remove('is-rolling');
            wordStage.classList.add('is-landed');
            animateWord([
                { transform: 'translateY(-60%) scale(0.85)', opacity: 0, filter: 'blur(3px)' },
                { transform: 'translateY(6%) scale(1.1)', opacity: 1, filter: 'blur(0)', offset: 0.6 },
                { transform: 'translateY(0) scale(1)', opacity: 1, filter: 'blur(0)' }
            ], 420);
            playRevealSound();
            isRollingWord = false;
            wordBtn.disabled = false;
            hideWordBtn.disabled = false;
            wordStage.disabled = false;
            wordBtnText.textContent = 'Neuer Begriff';
            updateWordCounter();
        };

        if (reduceMotion) { land(); return; }

        let delay = 45;
        let step = 0;
        let previous = '';
        const roll = () => {
            if (delay > 260) { land(); return; }
            let w;
            do { w = partyWords[Math.floor(Math.random() * partyWords.length)]; } while (w === previous && partyWords.length > 1);
            previous = w;
            setWordText(w);
            animateWord([
                { transform: 'translateY(-70%)', opacity: 0.2, filter: 'blur(2px)' },
                { transform: 'translateY(0)', opacity: 1, filter: 'blur(0)' }
            ], Math.max(40, delay - 5));
            playRollTick(step++);
            delay *= 1.13;
            setTimeout(roll, delay);
        };
        roll();
    }

    function toggleWordCover() {
        if (isRollingWord || wordStage.classList.contains('is-empty')) return;
        setCovered(!wordStage.classList.contains('is-covered'));
    }

    /* =========================================================
       6. COUNTDOWN-TIMER
       ========================================================= */
    let timerDuration = 60;
    let timeLeft = 60;
    let timerInterval = null;
    let timerEnd = 0;
    let isTimerRunning = false;

    const timerDisplay = document.getElementById('timerDisplay');
    const timerBar = document.getElementById('timerBar');
    const timerStartBtn = document.getElementById('timerStartBtn');

    function updateTimerUI() {
        const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
        const secs = String(timeLeft % 60).padStart(2, '0');
        timerDisplay.textContent = mins + ':' + secs;
        timerBar.style.width = (timeLeft / timerDuration) * 100 + '%';

        const low = timeLeft <= 10 && timeLeft > 0;
        timerDisplay.classList.toggle('is-low', low);
        timerBar.classList.toggle('is-low', low);
        if (timeLeft > 0) timerDisplay.classList.remove('is-over');
    }

    function setTimerPreset(seconds) {
        pauseTimer();
        timerDuration = seconds;
        timeLeft = seconds;
        document.querySelectorAll('.preset-btn').forEach(btn => {
            const active = Number(btn.dataset.seconds) === seconds;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
        updateTimerUI();
    }

    function toggleTimer() {
        initAudio();
        if (isTimerRunning) {
            pauseTimer();
        } else {
            if (timeLeft <= 0) timeLeft = timerDuration;
            startTimer();
        }
    }

    function startTimer() {
        isTimerRunning = true;
        timerEnd = Date.now() + timeLeft * 1000;
        document.getElementById('timerBtnIcon').textContent = '⏸';
        document.getElementById('timerBtnText').textContent = 'Pause';
        timerStartBtn.classList.add('is-running');
        updateTimerUI();

        // Nach der echten Uhr rechnen, damit der Timer auch im Hintergrund-Tab stimmt
        timerInterval = setInterval(() => {
            const remaining = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
            if (remaining === timeLeft) return;
            timeLeft = remaining;
            if (timeLeft <= 5 && timeLeft > 0) playTickSound();
            updateTimerUI();
            if (timeLeft <= 0) {
                pauseTimer();
                playBuzzerSound();
                timerDisplay.classList.remove('is-over');
                void timerDisplay.offsetWidth;
                timerDisplay.classList.add('is-over');
            }
        }, 200);
    }

    function pauseTimer() {
        if (isTimerRunning) {
            timeLeft = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
        }
        isTimerRunning = false;
        clearInterval(timerInterval);
        timerInterval = null;
        document.getElementById('timerBtnIcon').textContent = '▶';
        document.getElementById('timerBtnText').textContent = 'Start';
        timerStartBtn.classList.remove('is-running');
    }

    function resetTimer() {
        pauseTimer();
        timeLeft = timerDuration;
        timerDisplay.classList.remove('is-over');
        updateTimerUI();
    }

    /* =========================================================
       7. START UND EREIGNISSE
       ========================================================= */
    mainBtn.addEventListener('click', spinWheel);
    centerBtn.addEventListener('click', spinWheel);
    canvas.addEventListener('click', spinWheel);
    document.getElementById('soundToggleBtn').addEventListener('click', toggleSound);
    wordBtn.addEventListener('click', generateRandomWord);
    hideWordBtn.addEventListener('click', toggleWordCover);
    wordStage.addEventListener('click', toggleWordCover);
    timerStartBtn.addEventListener('click', toggleTimer);
    document.getElementById('timerResetBtn').addEventListener('click', resetTimer);
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => setTimerPreset(Number(btn.dataset.seconds)));
    });

    // Leertaste dreht immer das Rad (auch wenn gerade ein anderer Knopf den Fokus hat)
    window.addEventListener('keydown', (e) => {
        if (e.code !== 'Space' && e.key !== ' ') return;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        if (!e.repeat) spinWheel();
    });
    // Verhindert, dass ein fokussierter Knopf beim Loslassen der Leertaste zusätzlich auslöst
    window.addEventListener('keyup', (e) => {
        if (e.code === 'Space' || e.key === ' ') e.preventDefault();
    });

    drawWheel();
    updateTimerUI();
    wordCounter.textContent = partyWords.length + ' Begriffe';
    // Sobald die Schrift Fredoka geladen ist, Rad mit ihr neu zeichnen
    if (document.fonts && document.fonts.load) {
        document.fonts.load('700 22px "Fredoka"').then(() => { if (!isSpinning) drawWheel(); }).catch(() => {});
    }
})();
