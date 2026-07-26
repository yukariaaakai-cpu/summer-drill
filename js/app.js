const DATA_KEY = 'summerDrillPrototype.v1';

const state = {
  questions: [],
  grade: null,
  subject: null,
  currentList: [],
  currentIndex: 0,
  selectedChoice: null,
  mode: 'quiz',
  records: loadRecords()
};

const subjectNames = { japanese: '国語', math: '算数', english: '英語' };

function defaultRecords() {
  return { answered: {}, mistakes: {}, history: [] };
}
function loadRecords() {
  try { return JSON.parse(localStorage.getItem(DATA_KEY)) || defaultRecords(); }
  catch { return defaultRecords(); }
}
function saveRecords() {
  localStorage.setItem(DATA_KEY, JSON.stringify(state.records));
}

async function loadQuestions() {
  const files = [
    'questions/grade2-japanese.json','questions/grade2-math.json','questions/grade2-english.json',
    'questions/grade4-japanese.json','questions/grade4-math.json','questions/grade4-english.json'
  ];
  const groups = await Promise.all(files.map(f => fetch(f).then(r => r.json())));
  state.questions = groups.flat();
  updateAllProgress();
}

function showView(id) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function updateAllProgress() {
  [2,4].forEach(grade => {
    const all = state.questions.filter(q => q.grade === grade);
    const done = all.filter(q => state.records.answered[q.id]).length;
    document.getElementById(`grade${grade}Progress`).textContent = `${done} / ${all.length || 15}問`;
    document.getElementById(`grade${grade}Bar`).style.width = `${all.length ? done / all.length * 100 : 0}%`;
  });
  if (state.grade) updateSubjectProgress();
}

function updateSubjectProgress() {
  document.getElementById('selectedGradeLabel').textContent = `小学${state.grade}年生`;
  Object.keys(subjectNames).forEach(subject => {
    const all = state.questions.filter(q => q.grade === state.grade && q.subject === subject);
    const done = all.filter(q => state.records.answered[q.id]).length;
    document.getElementById(`${subject}Progress`).textContent = `${done} / ${all.length}問`;
  });
  const reviewCount = Object.values(state.records.mistakes).filter(m => m.grade === state.grade && m.status !== 'completed').length;
  document.getElementById('reviewCount').textContent = `未復習 ${reviewCount}問`;
}

function startSubject(subject) {
  state.subject = subject;
  state.mode = 'quiz';
  const all = state.questions.filter(q => q.grade === state.grade && q.subject === subject);
  const unanswered = all.filter(q => !state.records.answered[q.id]);
  state.currentList = unanswered.length ? unanswered : all;
  state.currentIndex = 0;
  showView('quizView');
  renderQuestion();
}

function renderQuestion() {
  if (!state.currentList.length) {
    document.getElementById('questionText').textContent = 'この科目の問題はありません。';
    return;
  }
  const q = state.currentList[state.currentIndex];
  state.selectedChoice = null;
  document.getElementById('questionSubject').textContent = subjectNames[q.subject];
  document.getElementById('questionUnit').textContent = q.unit;
  document.getElementById('questionText').textContent = q.question;
  document.getElementById('quizCounter').textContent = `${state.currentIndex + 1} / ${state.currentList.length}`;
  document.getElementById('feedbackBox').hidden = true;
  document.getElementById('checkBtn').hidden = false;
  const area = document.getElementById('answerArea');
  area.innerHTML = '';

  if (q.type === 'choice') {
    q.choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = choice;
      btn.addEventListener('click', () => {
        area.querySelectorAll('.choice-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.selectedChoice = choice;
      });
      area.appendChild(btn);
    });
  } else {
    const input = document.createElement('input');
    input.id = 'textAnswer';
    input.type = q.inputMode === 'numeric' ? 'number' : 'text';
    input.inputMode = q.inputMode || 'text';
    input.autocomplete = 'off';
    input.placeholder = '答えを入力';
    area.appendChild(input);
  }
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, '');
}

function checkAnswer() {
  const q = state.currentList[state.currentIndex];
  const userAnswer = q.type === 'choice' ? state.selectedChoice : document.getElementById('textAnswer')?.value;
  if (userAnswer === null || userAnswer === undefined || String(userAnswer).trim() === '') {
    alert('答えを入力または選択してください。');
    return;
  }
  const accepted = Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : [q.answer];
  const correct = accepted.some(a => normalize(a) === normalize(userAnswer));
  const now = new Date().toISOString();

  state.records.answered[q.id] = {
    correct,
    lastAnswer: userAnswer,
    answeredAt: now,
    attempts: (state.records.answered[q.id]?.attempts || 0) + 1
  };
  state.records.history.push({ questionId: q.id, grade: q.grade, subject: q.subject, correct, answer: userAnswer, at: now });

  if (!correct) {
    const previous = state.records.mistakes[q.id];
    state.records.mistakes[q.id] = {
      questionId: q.id,
      grade: q.grade,
      subject: q.subject,
      unit: q.unit,
      firstWrongAnswer: previous?.firstWrongAnswer ?? userAnswer,
      lastWrongAnswer: userAnswer,
      wrongCount: (previous?.wrongCount || 0) + 1,
      lastWrongAt: now,
      status: 'unreviewed'
    };
  } else if (state.mode === 'review' && state.records.mistakes[q.id]) {
    state.records.mistakes[q.id].status = 'completed';
    state.records.mistakes[q.id].completedAt = now;
  }

  saveRecords();
  updateAllProgress();
  showFeedback(q, userAnswer, correct);
}

function showFeedback(q, userAnswer, correct) {
  const box = document.getElementById('feedbackBox');
  box.hidden = false;
  box.className = `feedback-box ${correct ? 'correct' : 'incorrect'}`;
  document.getElementById('feedbackTitle').textContent = correct ? '⭕ 正解！' : '△ おしい！';
  document.getElementById('feedbackAnswer').textContent = correct
    ? `あなたの答え：${userAnswer}`
    : `あなたの答え：${userAnswer}　正しい答え：${q.answer}`;
  document.getElementById('explanationText').textContent = q.explanation;
  document.getElementById('checkBtn').hidden = true;
}

function nextQuestion() {
  if (state.currentIndex < state.currentList.length - 1) {
    state.currentIndex += 1;
    renderQuestion();
  } else {
    showView('subjectView');
    updateSubjectProgress();
  }
}

function openReview() {
  state.mode = 'review';
  const mistakes = Object.values(state.records.mistakes)
    .filter(m => m.grade === state.grade && m.status !== 'completed');
  renderReviewList(mistakes);
  showView('reviewView');
}

function renderReviewList(mistakes) {
  const summary = document.getElementById('reviewSummary');
  const bySubject = { japanese: 0, math: 0, english: 0 };
  mistakes.forEach(m => bySubject[m.subject]++);
  summary.innerHTML = `<strong>未復習 ${mistakes.length}問</strong><p>国語 ${bySubject.japanese}問／算数 ${bySubject.math}問／英語 ${bySubject.english}問</p>`;

  const list = document.getElementById('reviewList');
  list.innerHTML = '';
  if (!mistakes.length) {
    list.innerHTML = '<div class="empty">今週振り返る問題はありません。</div>';
    return;
  }

  mistakes.forEach(m => {
    const q = state.questions.find(x => x.id === m.questionId);
    const item = document.createElement('article');
    item.className = 'review-item';
    item.innerHTML = `
      <header><strong>${subjectNames[q.subject]}｜${q.unit}</strong><span>間違い ${m.wrongCount}回</span></header>
      <p><strong>問題：</strong>${q.question}</p>
      <p><strong>最初の答え：</strong>${m.firstWrongAnswer}<br><strong>正しい答え：</strong>${q.answer}</p>
      <p><strong>解説：</strong>${q.explanation}</p>
      <div class="review-actions">
        <button class="secondary-btn retry-btn" type="button">もう一度解く</button>
        <button class="primary-btn complete-btn" type="button">理解できた</button>
      </div>`;
    item.querySelector('.retry-btn').addEventListener('click', () => {
      state.currentList = [q];
      state.currentIndex = 0;
      showView('quizView');
      renderQuestion();
    });
    item.querySelector('.complete-btn').addEventListener('click', () => {
      state.records.mistakes[q.id].status = 'completed';
      state.records.mistakes[q.id].completedAt = new Date().toISOString();
      saveRecords();
      openReview();
      updateSubjectProgress();
    });
    list.appendChild(item);
  });
}

function renderParentStats() {
  const wrap = document.getElementById('parentStats');
  wrap.innerHTML = '';
  [2,4].forEach(grade => {
    const all = state.questions.filter(q => q.grade === grade);
    const done = all.filter(q => state.records.answered[q.id]).length;
    const wrong = Object.values(state.records.mistakes).filter(m => m.grade === grade && m.status !== 'completed').length;
    const completed = Object.values(state.records.mistakes).filter(m => m.grade === grade && m.status === 'completed').length;
    const cards = [
      [`小学${grade}年生 進捗`, `${done} / ${all.length}問`],
      [`小学${grade}年生 未復習`, `${wrong}問`],
      [`小学${grade}年生 復習完了`, `${completed}問`]
    ];
    cards.forEach(([label, value]) => {
      const div = document.createElement('div');
      div.className = 'stat-card';
      div.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
      wrap.appendChild(div);
    });
  });
}

function exportData() {
  const blob = new Blob([JSON.stringify(state.records, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `summer-drill-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state.records = JSON.parse(reader.result);
      saveRecords();
      updateAllProgress();
      renderParentStats();
      alert('バックアップを読み込みました。');
    } catch {
      alert('読み込みに失敗しました。');
    }
  };
  reader.readAsText(file);
}

function bindEvents() {
  document.querySelectorAll('.grade-card').forEach(btn => btn.addEventListener('click', () => {
    state.grade = Number(btn.dataset.grade);
    updateSubjectProgress();
    showView('subjectView');
  }));
  document.querySelectorAll('.subject-card').forEach(btn => btn.addEventListener('click', () => startSubject(btn.dataset.subject)));
  document.querySelectorAll('[data-back]').forEach(btn => btn.addEventListener('click', () => {
    const target = btn.dataset.back;
    if (target === 'home') showView('homeView');
    if (target === 'subjects') { showView('subjectView'); updateSubjectProgress(); }
  }));
  document.getElementById('checkBtn').addEventListener('click', checkAnswer);
  document.getElementById('nextBtn').addEventListener('click', nextQuestion);
  document.getElementById('startReviewBtn').addEventListener('click', openReview);
  document.getElementById('parentModeBtn').addEventListener('click', () => { renderParentStats(); showView('parentView'); });
  document.getElementById('exportBtn').addEventListener('click', exportData);
  document.getElementById('importInput').addEventListener('change', e => e.target.files[0] && importData(e.target.files[0]));
  document.getElementById('resetBtn').addEventListener('click', () => {
    if (confirm('試作版の学習記録をすべて消しますか？')) {
      state.records = defaultRecords(); saveRecords(); updateAllProgress(); renderParentStats();
    }
  });
}

bindEvents();
loadQuestions().catch(() => {
  document.body.innerHTML = '<main class="app-shell"><div class="hero-card"><h2>読み込みエラー</h2><p>この試作版は、フォルダをそのまま開くのではなく簡易サーバー上で起動してください。付属のREADMEをご確認ください。</p></div></main>';
});
