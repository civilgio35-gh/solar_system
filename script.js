// =========================================================
// COSMOS LAB — Shared JavaScript (script.js)
// =========================================================

const OPTION_KEYS = ["A", "B", "C", "D"];

// ---------------------------------------------------------
// 0. Sci-Fi Space SFX Engine (Web Audio API)
// ---------------------------------------------------------
let sharedAudioCtx = null;

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function playMercurySFX() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Master gain to keep volume smooth and pleasant
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.28, now);
    master.connect(ctx.destination);

    // Layer 1: Deep orbital sine sweep (220Hz -> 440Hz)
    const baseOsc = ctx.createOscillator();
    const baseGain = ctx.createGain();
    baseOsc.type = "sine";
    baseOsc.frequency.setValueAtTime(220, now);
    baseOsc.frequency.exponentialRampToValueAtTime(440, now + 0.18);
    baseOsc.frequency.exponentialRampToValueAtTime(330, now + 0.45);
    baseGain.gain.setValueAtTime(0.001, now);
    baseGain.gain.linearRampToValueAtTime(0.55, now + 0.03);
    baseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    baseOsc.connect(baseGain);
    baseGain.connect(master);
    baseOsc.start(now);
    baseOsc.stop(now + 0.52);

    // Layer 2: Crystalline sci-fi chime arpeggio (C5 -> G5 -> C6)
    const notes = [523.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.26, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + 0.44);
    });

    // Layer 3: Subtle filtered cosmic shimmer whoosh
    const bufferSize = Math.floor(ctx.sampleRate * 0.25);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.setValueAtTime(3.2, now);
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.22);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + 0.25);
  } catch (err) {
    // Ignore audio errors in restricted environments
  }
}

// ---------------------------------------------------------
// 1. Animated Starfield Canvas (Shared across all pages)
// ---------------------------------------------------------
function initStarfield() {
  const canvas = document.getElementById("starfield");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let stars = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(180, Math.floor((canvas.width * canvas.height) / 8500));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.4 + 0.3,
      baseAlpha: Math.random() * 0.65 + 0.2,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.015 + 0.005
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      s.phase += s.speed;
      const alpha = Math.max(0.1, Math.min(1, s.baseAlpha + Math.sin(s.phase) * 0.25));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize);
  resize();
  draw();
}

// ---------------------------------------------------------
// 2. RFC 4180 CSV Parser (for questions.csv)
// ---------------------------------------------------------
function parseCSV(text) {
  const clean = text.replace(/^\uFEFF/, "").trim();
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = (cols[idx] || "").trim();
    });
    return obj;
  });
}

// ---------------------------------------------------------
// 3. Home Page (index.html) — Right Sidebar Quiz Cards
// ---------------------------------------------------------
function initHomeQuizSidebar() {
  const sidebar = document.getElementById("quiz-sidebar");
  if (!sidebar) return;

  const listEl = document.getElementById("quiz-card-list");
  const scoreEl = document.getElementById("score-display");
  const resetBtn = document.getElementById("reset-quiz-btn");
  if (!listEl || !scoreEl || !resetBtn) return;

  const quizData = [
    {
      id: 1,
      category: "우주망원경",
      question: "제임스 웹 우주망원경(JWST)이 주로 관측하는 전자기파 영역은 무엇일까요?",
      options: ["감마선", "적외선", "초장파 전파"],
      answer: 1,
      explanation: "우주 팽창으로 초기 은하의 빛이 적색편이되기 때문에, 제임스 웹은 주로 적외선 영역을 관측하도록 설계되었습니다."
    },
    {
      id: 2,
      category: "천체물리",
      question: "블랙홀에서 빛조차 빠져나올 수 없게 되는 경계면을 무엇이라고 부를까요?",
      options: ["사건의 지평선", "로슈 한계", "오르트 구름"],
      answer: 0,
      explanation: "사건의 지평선(Event Horizon) 안쪽에서는 탈출 속도가 빛의 속도를 초과하여 어떠한 정보도 외부로 나올 수 없습니다."
    },
    {
      id: 3,
      category: "태양계",
      question: "태양계에서 자전 방향이 대부분의 다른 행성과 반대(역행 자전)인 행성은?",
      options: ["화성", "금성", "목성"],
      answer: 1,
      explanation: "금성은 시계 방향(역행)으로 매우 느리게 자전하여, 금성에서는 태양이 서쪽에서 떠서 동쪽으로 집니다."
    },
    {
      id: 4,
      category: "우주론",
      question: "멀리 있는 은하일수록 더 빠르게 멀어진다는 우주 팽창 법칙을 발견한 과학자는?",
      options: ["에드윈 허블", "요하네스 케플러", "티코 브라헤"],
      answer: 0,
      explanation: "에드윈 허블은 은하의 적색편이와 거리 사이의 비례 관계(허블-르메트르 법칙)를 관측으로 입증했습니다."
    }
  ];

  let state = {};

  function updateScore() {
    const correctCount = Object.values(state).filter(Boolean).length;
    scoreEl.textContent = `${correctCount} / ${quizData.length} 정답`;
  }

  function renderQuizCards() {
    listEl.innerHTML = "";
    quizData.forEach((item) => {
      const card = document.createElement("article");
      card.className = "quiz-card";
      card.dataset.quizId = item.id;

      const optionsHtml = item.options
        .map(
          (opt, idx) => `
            <button type="button" class="quiz-option" data-index="${idx}">
              <span class="option-key">${OPTION_KEYS[idx]}</span>
              <span>${opt}</span>
            </button>
          `
        )
        .join("");

      card.innerHTML = `
        <div class="quiz-card-top">
          <span class="quiz-num">PROBLEM 0${item.id}</span>
          <span class="quiz-badge">${item.category}</span>
        </div>
        <p class="quiz-question">${item.question}</p>
        <div class="quiz-options">${optionsHtml}</div>
        <div class="quiz-feedback" role="status"></div>
      `;

      const buttons = card.querySelectorAll(".quiz-option");
      const feedbackEl = card.querySelector(".quiz-feedback");

      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (state[item.id] !== undefined) return;
          const picked = Number(btn.dataset.index);
          const isCorrect = picked === item.answer;
          state[item.id] = isCorrect;

          buttons.forEach((b, idx) => {
            b.disabled = true;
            if (idx === item.answer) {
              b.classList.add("correct");
            } else if (idx === picked && !isCorrect) {
              b.classList.add("wrong");
            }
          });

          card.classList.add(isCorrect ? "answered-correct" : "answered-wrong");
          feedbackEl.classList.add("show", isCorrect ? "is-correct" : "is-wrong");
          feedbackEl.innerHTML = `<strong>${isCorrect ? "정답입니다!" : "오답입니다."}</strong> ${item.explanation}`;
          updateScore();
        });
      });

      listEl.appendChild(card);
    });

    updateScore();
  }

  resetBtn.addEventListener("click", () => {
    state = {};
    renderQuizCards();
  });

  renderQuizCards();
}

// ---------------------------------------------------------
// 4. Solar System Page (solar-system.html)
//    - Navbar View Switcher (all / terrestrial / jovian)
//    - CSV-backed Centered Planet Quiz Modal
// ---------------------------------------------------------
function initSolarSystemPage() {
  const solarViews = document.querySelectorAll("[data-solar-view]");
  const modalBackdrop = document.getElementById("quiz-modal-backdrop");
  if (solarViews.length === 0 || !modalBackdrop) return;

  // Navbar View Switcher
  const navLinks = document.querySelectorAll(".nav-view-link");
  const statusLabel = document.getElementById("view-status-label");

  const statusLabels = {
    all: "SOLAR SYSTEM · ALL",
    terrestrial: "TERRESTRIAL · 4",
    jovian: "JOVIAN · 4"
  };

  function switchSolarView(viewName, updateHash = true) {
    const target = statusLabels[viewName] ? viewName : "all";

    solarViews.forEach((el) => {
      el.classList.toggle("hidden", el.dataset.solarView !== target);
    });

    navLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.view === target);
    });

    if (statusLabel) {
      statusLabel.textContent = statusLabels[target];
    }

    if (updateHash && window.location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      switchSolarView(link.dataset.view, true);
    });
  });

  window.addEventListener("hashchange", () => {
    const hashView = window.location.hash.replace("#", "");
    if (statusLabels[hashView]) {
      switchSolarView(hashView, false);
    }
  });

  const initialHash = window.location.hash.replace("#", "");
  if (statusLabels[initialHash]) {
    switchSolarView(initialHash, false);
  }

  // Planet Metadata & CSV Quiz Modal
  const planetMeta = {
    mercury: {
      title: "태양계 문제 카드",
      subtitle: "수성에서 열린 태양계 종합 퀴즈 (questions.csv)",
      prefix: "SOLAR"
    },
    venus: {
      title: "금성 문제 카드",
      subtitle: "금성의 대기·온실 효과·역행 자전 퀴즈 (questions.csv)",
      prefix: "VENUS"
    },
    earth: {
      title: "지구 문제 카드",
      subtitle: "지구의 대기·자기장·계절 변화 퀴즈 (questions.csv)",
      prefix: "EARTH"
    },
    mars: {
      title: "화성 문제 카드",
      subtitle: "화성의 지형·위성·극관 퀴즈 (questions.csv)",
      prefix: "MARS"
    },
    jupiter: {
      title: "목성 문제 카드",
      subtitle: "목성의 대적점·갈릴레이 위성·자전 퀴즈 (questions.csv)",
      prefix: "JUPITER"
    },
    saturn: {
      title: "토성 문제 카드",
      subtitle: "토성의 고리·밀도·타이탄 퀴즈 (questions.csv)",
      prefix: "SATURN"
    },
    uranus: {
      title: "천왕성 문제 카드",
      subtitle: "천왕성의 자전축·메테인 대기·발견사 퀴즈 (questions.csv)",
      prefix: "URANUS"
    },
    neptune: {
      title: "해왕성 문제 카드",
      subtitle: "해왕성의 예측 발견·초음속 바람·트리톤 퀴즈 (questions.csv)",
      prefix: "NEPTUNE"
    }
  };

  const quizTriggers = document.querySelectorAll("[data-quiz-set]");
  const modalTitleEl = document.getElementById("quiz-modal-title");
  const modalSubtitleEl = document.getElementById("quiz-modal-subtitle");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const listEl = document.getElementById("quiz-card-list");
  const scoreEl = document.getElementById("score-display");
  const resetBtn = document.getElementById("reset-quiz-btn");
  const progressFillEl = document.getElementById("quiz-progress-fill");
  const stepLabelEl = document.getElementById("quiz-step-label");
  const dotsEl = document.getElementById("quiz-slide-dots");
  const prevBtn = document.getElementById("prev-slide-btn");
  const nextBtn = document.getElementById("next-slide-btn");

  let currentQuizKey = "mercury";
  let csvLoaded = false;
  let csvError = "";
  const quizDataByPlanet = {};
  const quizStates = {};
  const slideIndices = {};

  Object.keys(planetMeta).forEach((key) => {
    quizDataByPlanet[key] = [];
    quizStates[key] = {};
    slideIndices[key] = 0;
  });

  async function loadQuestionsFromCSV() {
    try {
      const res = await fetch("questions.csv", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const text = await res.text();
      const records = parseCSV(text);

      Object.keys(quizDataByPlanet).forEach((k) => {
        quizDataByPlanet[k] = [];
      });

      records.forEach((rec) => {
        const planet = rec.planet;
        if (!planet || !quizDataByPlanet[planet]) return;
        quizDataByPlanet[planet].push({
          id: Number(rec.id),
          category: rec.category,
          question: rec.question,
          options: [rec.option_a, rec.option_b, rec.option_c].filter(Boolean),
          answer: Number(rec.answer),
          explanation: rec.explanation
        });
      });

      csvLoaded = true;
      csvError = "";
    } catch (err) {
      csvLoaded = false;
      csvError = "questions.csv 파일을 불러오지 못했습니다. 로컬 서버(http://) 환경에서 열어 주세요.";
    }
  }

  function updateScore() {
    const questions = quizDataByPlanet[currentQuizKey] || [];
    const currentState = quizStates[currentQuizKey] || {};
    const correctCount = Object.values(currentState).filter((entry) => entry.isCorrect).length;
    scoreEl.textContent = `${correctCount} / ${questions.length} 정답`;
  }

  function updateResultSlide() {
    const meta = planetMeta[currentQuizKey] || planetMeta.mercury;
    const questions = quizDataByPlanet[currentQuizKey] || [];
    const currentState = quizStates[currentQuizKey] || {};
    const correctCount = Object.values(currentState).filter((entry) => entry.isCorrect).length;
    const wrongItems = questions.filter((q) => {
      const saved = currentState[q.id];
      return saved && !saved.isCorrect;
    });

    const scoreBig = listEl.querySelector(".result-score-big");
    const summaryText = listEl.querySelector(".result-summary-text");
    const reviewContainer = listEl.querySelector("[data-wrong-review]");

    if (scoreBig) {
      scoreBig.textContent = `${correctCount} / ${questions.length} 정답`;
    }
    if (summaryText) {
      if (correctCount === questions.length && questions.length > 0) {
        summaryText.textContent = "완벽합니다! 이 행성의 핵심 우주과학 지식을 모두 마스터했습니다.";
      } else if (correctCount >= Math.ceil(questions.length / 2)) {
        summaryText.textContent = "훌륭해요! 아래 오답 풀이에서 틀린 이유를 확인해 보세요.";
      } else {
        summaryText.textContent = "좋은 시작입니다! 아래 오답 풀이를 복습한 뒤 다시 도전해 보세요.";
      }
    }

    if (reviewContainer) {
      if (wrongItems.length === 0) {
        reviewContainer.innerHTML = `
          <div class="perfect-review-box">
            틀린 문제가 없습니다! 모든 문제를 정확히 맞혔습니다.
          </div>
        `;
      } else {
        const itemsHtml = wrongItems
          .map((q) => {
            const saved = currentState[q.id];
            const pickedText = q.options[saved.picked] || "";
            const correctText = q.options[q.answer] || "";
            return `
              <article class="wrong-review-item">
                <div class="wrong-review-q">${meta.prefix} 0${q.id}. ${q.question}</div>
                <div class="wrong-review-compare">
                  <span class="review-chip picked-wrong">내 선택: ${pickedText}</span>
                  <span class="review-chip correct-ans">정답: ${correctText}</span>
                </div>
                <p class="wrong-review-reason"><strong>틀린 이유 &amp; 풀이:</strong> ${q.explanation}</p>
              </article>
            `;
          })
          .join("");

        reviewContainer.innerHTML = `
          <div class="wrong-review-section">
            <div class="wrong-review-header">
              <h3>오답 풀이</h3>
              <span class="wrong-review-count">틀린 문제 ${wrongItems.length}개</span>
            </div>
            <div class="wrong-review-list">${itemsHtml}</div>
          </div>
        `;
      }
    }
  }

  function updateSliderControls() {
    const questions = quizDataByPlanet[currentQuizKey] || [];
    const currentState = quizStates[currentQuizKey] || {};
    const totalQuestions = questions.length;
    const totalSlides = totalQuestions > 0 ? totalQuestions + 1 : 0; // +1 for result slide
    let idx = slideIndices[currentQuizKey] || 0;
    if (idx >= totalSlides) idx = Math.max(0, totalSlides - 1);
    slideIndices[currentQuizKey] = idx;

    listEl.style.transform = `translateX(-${idx * 100}%)`;

    if (totalQuestions === 0) {
      if (progressFillEl) progressFillEl.style.width = "0%";
      if (stepLabelEl) stepLabelEl.textContent = "0 / 0";
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      return;
    }

    const isResultSlide = idx === totalQuestions;
    const progressPct = isResultSlide ? 100 : ((idx + 1) / totalQuestions) * 100;
    if (progressFillEl) progressFillEl.style.width = `${progressPct}%`;
    if (stepLabelEl) stepLabelEl.textContent = isResultSlide ? "완료" : `${idx + 1} / ${totalQuestions}`;

    if (prevBtn) {
      prevBtn.disabled = idx === 0;
    }

    if (nextBtn) {
      if (isResultSlide) {
        nextBtn.textContent = "처음으로 ↺";
        nextBtn.disabled = false;
        nextBtn.classList.add("primary");
      } else {
        const currentQuestion = questions[idx];
        const answered = currentQuestion && currentState[currentQuestion.id] !== undefined;
        nextBtn.textContent = idx === totalQuestions - 1 ? "결과 보기 →" : "다음 문제 →";
        nextBtn.disabled = !answered;
        nextBtn.classList.toggle("primary", Boolean(answered));
      }
    }

    // Update dots
    if (dotsEl) {
      const dots = dotsEl.querySelectorAll(".slide-dot");
      dots.forEach((dot, dotIdx) => {
        dot.classList.toggle("active", dotIdx === idx);
        dot.classList.remove("is-correct", "is-wrong");
        if (dotIdx < totalQuestions) {
          const saved = currentState[questions[dotIdx].id];
          if (saved) {
            dot.classList.add(saved.isCorrect ? "is-correct" : "is-wrong");
          }
        }
      });
    }

    if (isResultSlide) {
      updateResultSlide();
    }
  }

  function renderQuizCards() {
    const meta = planetMeta[currentQuizKey] || planetMeta.mercury;
    const questions = quizDataByPlanet[currentQuizKey] || [];
    const currentState = quizStates[currentQuizKey] || {};

    modalTitleEl.textContent = meta.title;
    modalSubtitleEl.textContent = meta.subtitle;
    listEl.innerHTML = "";
    if (dotsEl) dotsEl.innerHTML = "";

    if (csvError) {
      listEl.innerHTML = `<div class="quiz-slide"><div class="quiz-card"><p class="quiz-question">${csvError}</p></div></div>`;
      scoreEl.textContent = "0 / 0 정답";
      updateSliderControls();
      return;
    }

    if (!csvLoaded) {
      listEl.innerHTML = `<div class="quiz-slide"><div class="quiz-card"><p class="quiz-question">questions.csv에서 문제를 불러오는 중입니다...</p></div></div>`;
      scoreEl.textContent = "로딩 중";
      updateSliderControls();
      return;
    }

    questions.forEach((item, qIdx) => {
      const saved = currentState[item.id];
      const slide = document.createElement("div");
      slide.className = "quiz-slide";

      const card = document.createElement("article");
      card.className = "quiz-card";
      card.dataset.quizId = item.id;

      const optionsHtml = item.options
        .map(
          (opt, idx) => `
            <button type="button" class="quiz-option" data-index="${idx}">
              <span class="option-key">${OPTION_KEYS[idx]}</span>
              <span>${opt}</span>
            </button>
          `
        )
        .join("");

      card.innerHTML = `
        <div class="quiz-card-top">
          <span class="quiz-num">${meta.prefix} 0${item.id}</span>
          <span class="quiz-badge">${item.category}</span>
        </div>
        <p class="quiz-question">${item.question}</p>
        <div class="quiz-options">${optionsHtml}</div>
        <div class="quiz-feedback" role="status"></div>
      `;

      const buttons = card.querySelectorAll(".quiz-option");
      const feedbackEl = card.querySelector(".quiz-feedback");

      function applyAnswer(picked) {
        const isCorrect = picked === item.answer;
        buttons.forEach((b, idx) => {
          b.disabled = true;
          if (idx === item.answer) {
            b.classList.add("correct");
          } else if (idx === picked && !isCorrect) {
            b.classList.add("wrong");
          }
        });

        card.classList.add(isCorrect ? "answered-correct" : "answered-wrong");
        feedbackEl.classList.add("show", isCorrect ? "is-correct" : "is-wrong");
        feedbackEl.innerHTML = `<strong>${isCorrect ? "정답입니다!" : "오답입니다."}</strong> ${item.explanation}`;
      }

      if (saved !== undefined) {
        applyAnswer(saved.picked);
      }

      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (currentState[item.id] !== undefined) return;
          const picked = Number(btn.dataset.index);
          currentState[item.id] = { picked, isCorrect: picked === item.answer };
          applyAnswer(picked);
          updateScore();
          updateSliderControls();
        });
      });

      slide.appendChild(card);
      listEl.appendChild(slide);

      // Dot for this question
      if (dotsEl) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "slide-dot";
        dot.setAttribute("aria-label", `${qIdx + 1}번 문제로 이동`);
        dot.addEventListener("click", () => {
          slideIndices[currentQuizKey] = qIdx;
          updateSliderControls();
        });
        dotsEl.appendChild(dot);
      }
    });

    // Final Result Slide (with Wrong Answer Review)
    const resultSlide = document.createElement("div");
    resultSlide.className = "quiz-slide";
    resultSlide.innerHTML = `
      <div class="quiz-card quiz-result-slide">
        <span class="quiz-badge">QUIZ COMPLETE</span>
        <div class="result-score-big">0 / ${questions.length} 정답</div>
        <p class="result-summary-text"></p>
        <div data-wrong-review style="width: 100%;"></div>
        <button type="button" class="slide-nav-btn primary" data-result-reset>다시 풀기</button>
      </div>
    `;
    resultSlide.querySelector("[data-result-reset]").addEventListener("click", () => {
      quizStates[currentQuizKey] = {};
      slideIndices[currentQuizKey] = 0;
      renderQuizCards();
    });
    listEl.appendChild(resultSlide);

    updateScore();
    updateSliderControls();
  }

  async function openQuizModal(quizKey) {
    currentQuizKey = planetMeta[quizKey] ? quizKey : "mercury";
    modalBackdrop.classList.add("open");
    modalBackdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    if (!csvLoaded) {
      renderQuizCards();
      await loadQuestionsFromCSV();
    }
    renderQuizCards();
  }

  function closeQuizModal() {
    modalBackdrop.classList.remove("open");
    modalBackdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      const idx = slideIndices[currentQuizKey] || 0;
      if (idx > 0) {
        slideIndices[currentQuizKey] = idx - 1;
        updateSliderControls();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      const totalQuestions = (quizDataByPlanet[currentQuizKey] || []).length;
      const idx = slideIndices[currentQuizKey] || 0;
      if (idx >= totalQuestions) {
        slideIndices[currentQuizKey] = 0;
      } else {
        slideIndices[currentQuizKey] = idx + 1;
      }
      updateSliderControls();
    });
  }

  // -------------------------------------------------------
  // Right Sidebar CBT Mock Exam (Triggered by Mercury)
  // -------------------------------------------------------
  const cbtSidebar = document.getElementById("cbt-sidebar");
  const cbtCloseBtn = document.getElementById("cbt-close-btn");
  const cbtTimerEl = document.getElementById("cbt-timer");
  const cbtOmrGridEl = document.getElementById("cbt-omr-grid");
  const cbtProgressEl = document.getElementById("cbt-progress-text");
  const cbtBodyEl = document.getElementById("cbt-body");
  const cbtPrevBtn = document.getElementById("cbt-prev-btn");
  const cbtNextBtn = document.getElementById("cbt-next-btn");
  const cbtSubmitBtn = document.getElementById("cbt-submit-btn");

  const CBT_TOTAL_SECONDS = 300; // 5 minutes
  let cbtRemaining = CBT_TOTAL_SECONDS;
  let cbtTimerId = null;
  let cbtCurrentIdx = 0;
  let cbtSubmitted = false;
  let cbtAnswers = {}; // { questionId: pickedIndex }

  function formatMMSS(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function stopCbtTimer() {
    if (cbtTimerId) {
      clearInterval(cbtTimerId);
      cbtTimerId = null;
    }
  }

  function startCbtTimer() {
    stopCbtTimer();
    if (cbtTimerEl) cbtTimerEl.textContent = formatMMSS(cbtRemaining);
    cbtTimerId = setInterval(() => {
      if (cbtSubmitted) {
        stopCbtTimer();
        return;
      }
      cbtRemaining = Math.max(0, cbtRemaining - 1);
      if (cbtTimerEl) cbtTimerEl.textContent = formatMMSS(cbtRemaining);
      if (cbtRemaining === 0) {
        submitCbtExam();
      }
    }, 1000);
  }

  function resetCbtExam() {
    cbtAnswers = {};
    cbtCurrentIdx = 0;
    cbtSubmitted = false;
    cbtRemaining = CBT_TOTAL_SECONDS;
    renderCbtSidebar();
    startCbtTimer();
  }

  function submitCbtExam() {
    cbtSubmitted = true;
    stopCbtTimer();
    renderCbtSidebar();
  }

  function renderCbtSidebar() {
    if (!cbtSidebar || !cbtBodyEl || !cbtOmrGridEl) return;
    const questions = quizDataByPlanet.mercury || [];

    if (csvError) {
      cbtBodyEl.innerHTML = `<div class="quiz-card"><p class="quiz-question">${csvError}</p></div>`;
      return;
    }
    if (!csvLoaded || questions.length === 0) {
      cbtBodyEl.innerHTML = `<div class="quiz-card"><p class="quiz-question">questions.csv에서 모의고사 문항을 불러오는 중입니다...</p></div>`;
      return;
    }

    const answeredCount = Object.keys(cbtAnswers).length;
    if (cbtProgressEl) {
      cbtProgressEl.textContent = cbtSubmitted
        ? "채점 완료"
        : `${answeredCount} / ${questions.length} 선택`;
    }

    // OMR Grid
    cbtOmrGridEl.innerHTML = "";
    questions.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cbt-omr-btn";
      btn.textContent = String(idx + 1);
      btn.setAttribute("aria-label", `${idx + 1}번 문항`);

      if (!cbtSubmitted) {
        if (idx === cbtCurrentIdx) btn.classList.add("current");
        if (cbtAnswers[q.id] !== undefined) btn.classList.add("answered");
      } else {
        const picked = cbtAnswers[q.id];
        if (picked === q.answer) {
          btn.classList.add("graded-correct");
        } else {
          btn.classList.add("graded-wrong");
        }
      }

      btn.addEventListener("click", () => {
        if (cbtSubmitted) return;
        cbtCurrentIdx = idx;
        renderCbtSidebar();
      });
      cbtOmrGridEl.appendChild(btn);
    });

    // Body Content
    if (!cbtSubmitted) {
      const item = questions[cbtCurrentIdx];
      const picked = cbtAnswers[item.id];
      const optionsHtml = item.options
        .map(
          (opt, idx) => `
            <button type="button" class="quiz-option cbt-option ${picked === idx ? "selected" : ""}" data-cbt-opt="${idx}">
              <span class="option-key">${OPTION_KEYS[idx]}</span>
              <span>${opt}</span>
            </button>
          `
        )
        .join("");

      cbtBodyEl.innerHTML = `
        <article class="quiz-card">
          <div class="quiz-card-top">
            <span class="quiz-num">문항 0${cbtCurrentIdx + 1} / 0${questions.length}</span>
            <span class="quiz-badge">${item.category}</span>
          </div>
          <p class="quiz-question">${item.question}</p>
          <div class="quiz-options">${optionsHtml}</div>
        </article>
      `;

      cbtBodyEl.querySelectorAll("[data-cbt-opt]").forEach((optBtn) => {
        optBtn.addEventListener("click", () => {
          cbtAnswers[item.id] = Number(optBtn.dataset.cbtOpt);
          renderCbtSidebar();
        });
      });

      if (cbtPrevBtn) {
        cbtPrevBtn.style.visibility = "visible";
        cbtPrevBtn.disabled = cbtCurrentIdx === 0;
      }
      if (cbtNextBtn) {
        cbtNextBtn.style.visibility = "visible";
        cbtNextBtn.disabled = cbtCurrentIdx >= questions.length - 1;
      }
      if (cbtSubmitBtn) {
        cbtSubmitBtn.textContent = `최종 제출 및 채점 (${answeredCount}/${questions.length})`;
      }
    } else {
      // Graded Result + Wrong Answer Review
      let correctCount = 0;
      const wrongItems = [];
      questions.forEach((q) => {
        const picked = cbtAnswers[q.id];
        if (picked === q.answer) {
          correctCount++;
        } else {
          wrongItems.push({ q, picked });
        }
      });

      const score100 = Math.round((correctCount / questions.length) * 100);
      const passed = score100 >= 75;
      const elapsedSec = CBT_TOTAL_SECONDS - cbtRemaining;

      const reviewHtml =
        wrongItems.length === 0
          ? `<div class="perfect-review-box">틀린 문항이 없습니다! 만점으로 합격했습니다.</div>`
          : `
            <div class="wrong-review-section">
              <div class="wrong-review-header">
                <h3>오답 풀이</h3>
                <span class="wrong-review-count">틀린 문항 ${wrongItems.length}개</span>
              </div>
              <div class="wrong-review-list">
                ${wrongItems
                  .map(({ q, picked }) => {
                    const pickedText = picked !== undefined ? q.options[picked] : "미응답";
                    const correctText = q.options[q.answer];
                    return `
                      <article class="wrong-review-item">
                        <div class="wrong-review-q">문항 0${q.id}. ${q.question}</div>
                        <div class="wrong-review-compare">
                          <span class="review-chip picked-wrong">내 답안: ${pickedText}</span>
                          <span class="review-chip correct-ans">정답: ${correctText}</span>
                        </div>
                        <p class="wrong-review-reason"><strong>오답 풀이:</strong> ${q.explanation}</p>
                      </article>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          `;

      cbtBodyEl.innerHTML = `
        <div class="cbt-result-banner">
          <div class="cbt-result-top">
            <span class="cbt-score-num">${score100}점 (${correctCount}/${questions.length})</span>
            <span class="cbt-grade-badge ${passed ? "pass" : "retry"}">${passed ? "PASS" : "RETRY"}</span>
          </div>
          <p class="cbt-result-meta">소요 시간: ${formatMMSS(elapsedSec)} · 합격 기준 75점 이상</p>
        </div>
        ${reviewHtml}
      `;

      if (cbtPrevBtn) cbtPrevBtn.style.visibility = "hidden";
      if (cbtNextBtn) cbtNextBtn.style.visibility = "hidden";
      if (cbtSubmitBtn) cbtSubmitBtn.textContent = "모의고사 재응시 ↺";
    }
  }

  async function openCbtSidebar() {
    if (!cbtSidebar) return;
    closeQuizModal();
    cbtSidebar.classList.add("open");
    cbtSidebar.setAttribute("aria-hidden", "false");

    if (!csvLoaded) {
      renderCbtSidebar();
      await loadQuestionsFromCSV();
    }
    renderCbtSidebar();
    if (!cbtSubmitted && !cbtTimerId) {
      startCbtTimer();
    }
  }

  function closeCbtSidebar() {
    if (!cbtSidebar) return;
    cbtSidebar.classList.remove("open");
    cbtSidebar.setAttribute("aria-hidden", "true");
    stopCbtTimer();
  }

  if (cbtCloseBtn) cbtCloseBtn.addEventListener("click", closeCbtSidebar);
  if (cbtPrevBtn) {
    cbtPrevBtn.addEventListener("click", () => {
      if (cbtCurrentIdx > 0) {
        cbtCurrentIdx--;
        renderCbtSidebar();
      }
    });
  }
  if (cbtNextBtn) {
    cbtNextBtn.addEventListener("click", () => {
      const total = (quizDataByPlanet.mercury || []).length;
      if (cbtCurrentIdx < total - 1) {
        cbtCurrentIdx++;
        renderCbtSidebar();
      }
    });
  }
  if (cbtSubmitBtn) {
    cbtSubmitBtn.addEventListener("click", () => {
      if (cbtSubmitted) {
        resetCbtExam();
      } else {
        submitCbtExam();
      }
    });
  }

  quizTriggers.forEach((trigger) => {
    const quizKey = trigger.dataset.quizSet;
    const handleOpen = () => {
      if (quizKey === "mercury") {
        playMercurySFX();
        trigger.classList.remove("sfx-pulse");
        void trigger.offsetWidth;
        trigger.classList.add("sfx-pulse");
        openCbtSidebar();
        return;
      }
      closeCbtSidebar();
      openQuizModal(quizKey);
    };
    trigger.addEventListener("click", handleOpen);
    trigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleOpen();
      }
    });
  });

  closeModalBtn.addEventListener("click", closeQuizModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) {
      closeQuizModal();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cbtSidebar && cbtSidebar.classList.contains("open")) {
      closeCbtSidebar();
      return;
    }
    if (!modalBackdrop.classList.contains("open")) return;
    if (e.key === "Escape") {
      closeQuizModal();
    } else if (e.key === "ArrowLeft" && prevBtn && !prevBtn.disabled) {
      prevBtn.click();
    } else if (e.key === "ArrowRight" && nextBtn && !nextBtn.disabled) {
      nextBtn.click();
    }
  });

  resetBtn.addEventListener("click", () => {
    quizStates[currentQuizKey] = {};
    slideIndices[currentQuizKey] = 0;
    renderQuizCards();
  });

  loadQuestionsFromCSV();
}

// ---------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  initStarfield();
  initHomeQuizSidebar();
  initSolarSystemPage();
});
