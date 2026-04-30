// 常數
const CIRCLE_RADIUS = 90;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

// 預設運動資料庫
const DEFAULT_EXERCISES = [
    { id: 'ex-1', name: '走路', unit: '分鐘', calPerUnit: 3 },
    { id: 'ex-2', name: '快走', unit: '分鐘', calPerUnit: 5 },
    { id: 'ex-3', name: '樓梯', unit: '樓層', calPerUnit: 10 },
    { id: 'ex-4', name: '超慢跑', unit: '分鐘', calPerUnit: 5 }
];

// 初始狀態
let state = {
    waterGoal: 2000,
    exerciseGoal: 500,
    exerciseDB: [...DEFAULT_EXERCISES],
    history: {}, // { "YYYY-MM-DD": { waterCurrent, waterGoal, exerciseCurrent, exerciseGoal } }
    lastDate: '',
    activeTab: 'water'
};

// 執行期狀態
let viewDate = new Date();
let waterCurrent = 0;
let exerciseCurrent = 0;

// 月曆與彈窗狀態
let calendarDate = new Date();
let datePickerDate = new Date();

// DOM 元素
const pageTitle = document.getElementById('page-title');
const dateDisplay = document.getElementById('date-display');
const isTodayTag = document.getElementById('is-today-tag');
const prevDateBtn = document.getElementById('prev-date-btn');
const nextDateBtn = document.getElementById('next-date-btn');
const confettiContainer = document.getElementById('confetti-container');

// 喝水 DOM
const waterCard = document.getElementById('water-card');
const waterCircle = document.getElementById('water-circle');
const waterCurrentText = document.getElementById('water-current');
const waterGoalText = document.getElementById('water-goal');
const waterPercentage = document.getElementById('water-percentage');
const waterCustomInput = document.getElementById('water-custom');

// 運動 DOM
const exerciseCard = document.getElementById('exercise-card');
const exerciseCurrentText = document.getElementById('exercise-current');
const exerciseGoalText = document.getElementById('exercise-goal');
const exercisePercentage = document.getElementById('exercise-percentage');
const exerciseList = document.getElementById('exercise-list');
const exerciseProgressFill = document.getElementById('exercise-progress-fill');

// 管理區塊 DOM
const toggleCustomBtn = document.getElementById('toggle-custom-form');
const customForm = document.getElementById('custom-exercise-form');
const toggleGoalBtn = document.getElementById('toggle-goal-form');
const goalForm = document.getElementById('goal-management-form');
const formModeTitle = document.getElementById('form-mode-title');
const editExIdInput = document.getElementById('edit-ex-id');
const newExName = document.getElementById('new-ex-name');
const newExUnit = document.getElementById('new-ex-unit');
const newExCal = document.getElementById('new-ex-cal');
const addNewExBtn = document.getElementById('add-new-ex-btn');
const cancelExBtn = document.getElementById('cancel-ex-btn');
const mgmtWaterGoalInput = document.getElementById('mgmt-water-goal');
const mgmtExerciseGoalInput = document.getElementById('mgmt-exercise-goal');
const saveGoalsBtn = document.getElementById('save-goals-btn');
const cancelGoalBtn = document.getElementById('cancel-goal-btn');

// 歷史分頁 DOM
const calendarGrid = document.getElementById('calendar-grid');
const calendarMonthYear = document.getElementById('calendar-month-year');
const calPrevMonthBtn = document.getElementById('cal-prev-month');
const calNextMonthBtn = document.getElementById('cal-next-month');
const dayDetail = document.getElementById('day-detail');
const detailDate = document.getElementById('detail-date');
const detailWater = document.getElementById('detail-water');
const detailExercise = document.getElementById('detail-exercise');

// 日期選取彈窗 DOM
const datepickerModal = document.getElementById('datepicker-modal');
const dpGrid = document.getElementById('dp-grid');
const dpMonthYear = document.getElementById('dp-month-year');
const dpPrevBtn = document.getElementById('dp-prev-month');
const dpNextBtn = document.getElementById('dp-next-month');
const closeDpBtn = document.getElementById('close-datepicker');

// 設定彈窗 DOM
const settingsModal = document.getElementById('settings-modal');
const goalWaterInput = document.getElementById('goal-water-input');
const goalExerciseInput = document.getElementById('goal-exercise-input');

// --- 初始化 ---
function init() {
    loadState();
    loadDateData(viewDate);
    updateDateDisplay();
    renderExerciseList();
    switchTab(state.activeTab || 'water');
    registerEventListeners();
    registerServiceWorker();
}

function loadState() {
    const saved = localStorage.getItem('health_app_v8_state');
    if (saved) state = { ...state, ...JSON.parse(saved) };
}

function saveState() {
    const dateStr = getDateStr(viewDate);
    state.history[dateStr] = { waterCurrent, waterGoal: state.waterGoal, exerciseCurrent, exerciseGoal: state.exerciseGoal };
    localStorage.setItem('health_app_v8_state', JSON.stringify(state));
}

function getDateStr(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function loadDateData(date) {
    const dateStr = getDateStr(date);
    const record = state.history[dateStr];
    if (record) {
        waterCurrent = record.waterCurrent;
        exerciseCurrent = record.exerciseCurrent;
    } else {
        waterCurrent = 0;
        exerciseCurrent = 0;
    }
    delete waterCard.dataset.celebrated;
    delete exerciseCard.dataset.celebrated;
    updateUI();
}

function updateDateDisplay() {
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    dateDisplay.innerText = viewDate.toLocaleDateString('zh-TW', options);
    const isToday = getDateStr(viewDate) === getDateStr(new Date());
    isTodayTag.classList.toggle('hidden', !isToday);
}

function switchTab(tabId) {
    state.activeTab = tabId;
    saveState();
    document.querySelectorAll('.tab-item').forEach(btn => btn.classList.toggle('active', btn.dataset.page === tabId));
    document.querySelectorAll('.page').forEach(page => page.classList.toggle('active', page.id === `${tabId}-page`));
    pageTitle.innerText = tabId === 'water' ? '喝水紀錄' : (tabId === 'exercise' ? '運動紀錄' : '歷史成就');
    if (tabId === 'history') {
        calendarDate = new Date(viewDate);
        renderCalendar('main');
    }
}

// --- 通用月曆渲染 ---
function renderCalendar(type) {
    const baseDate = type === 'main' ? calendarDate : datePickerDate;
    const grid = type === 'main' ? calendarGrid : dpGrid;
    const label = type === 'main' ? calendarMonthYear : dpMonthYear;

    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    label.innerText = `${year}年${month + 1}月`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    grid.innerHTML = '';
    for (let i = 0; i < firstDay; i++) {
        grid.appendChild(Object.assign(document.createElement('div'), { className: 'calendar-day empty' }));
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        const record = state.history[dateStr];
        let isDone = record ? (record.waterCurrent >= record.waterGoal || record.exerciseCurrent >= record.exerciseGoal) : false;

        if (isDone) {
            dayEl.appendChild(Object.assign(document.createElement('img'), { src: 'icons/completed_stamp.png', className: 'completed-stamp' }));
        } else {
            dayEl.innerText = day;
        }

        if (dateStr === getDateStr(new Date())) dayEl.classList.add('today');
        if (dateStr === getDateStr(viewDate)) dayEl.classList.add('selected');

        dayEl.addEventListener('click', () => {
            viewDate = new Date(year, month, day);
            updateDateDisplay();
            loadDateData(viewDate);
            if (type === 'picker') datepickerModal.style.display = 'none';
            if (type === 'main') showDayDetail(dateStr, record);
            renderCalendar(type);
            if (navigator.vibrate) navigator.vibrate(20);
        });
        grid.appendChild(dayEl);
    }
}

function showDayDetail(dateStr, record) {
    dayDetail.classList.remove('hidden');
    detailDate.innerText = dateStr.replace(/-/g, '/');
    const displayRecord = record || { waterCurrent: 0, waterGoal: state.waterGoal, exerciseCurrent: 0, exerciseGoal: state.exerciseGoal };
    detailWater.innerText = `${displayRecord.waterCurrent} / ${displayRecord.waterGoal} ml`;
    detailExercise.innerText = `${displayRecord.exerciseCurrent} / ${displayRecord.exerciseGoal} kcal`;
}

// --- UI 更新 ---
function updateUI() {
    const waterPct = Math.round((waterCurrent / state.waterGoal) * 100);
    waterCurrentText.innerText = waterCurrent;
    waterGoalText.innerText = state.waterGoal;
    waterPercentage.innerText = waterCurrent >= state.waterGoal ? `達成！ ${waterPct}% 🥳` : `${waterPct}%`;
    waterCircle.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE - (Math.min(waterCurrent, state.waterGoal) / state.waterGoal) * CIRCLE_CIRCUMFERENCE;
    waterCard.classList.toggle('completed', waterCurrent >= state.waterGoal);
    if (waterCurrent >= state.waterGoal && waterCurrent > 0 && !waterCard.dataset.celebrated) {
        triggerCelebration(); waterCard.dataset.celebrated = "true";
    }

    const exPct = Math.round((exerciseCurrent / state.exerciseGoal) * 100);
    exerciseCurrentText.innerText = exerciseCurrent;
    exerciseGoalText.innerText = state.exerciseGoal;
    exercisePercentage.innerText = exerciseCurrent >= state.exerciseGoal ? `達成！ ${exPct}% 🥳` : `${exPct}%`;
    exerciseProgressFill.style.width = Math.min(exPct, 100) + '%';
    exerciseCard.classList.toggle('completed', exerciseCurrent >= state.exerciseGoal);
    if (exerciseCurrent >= state.exerciseGoal && exerciseCurrent > 0 && !exerciseCard.dataset.celebrated) {
        triggerCelebration(); exerciseCard.dataset.celebrated = "true";
    }
}

function triggerCelebration() {
    for (let i = 0; i < 40; i++) createConfetti();
}

function createConfetti() {
    const confetti = document.createElement('div');
    confetti.className = 'confetti';
    const colors = ['#FFCC00', '#34C759', '#007AFF', '#FF3B30', '#AF52DE', '#FF9500'];
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.left = Math.random() * 100 + 'vw';
    confetti.style.top = '-10px';
    confetti.style.borderRadius = '50%';
    confetti.style.width = Math.random() * 8 + 6 + 'px';
    confettiContainer.appendChild(confetti);
    confetti.animate([{ transform: `translate3d(0, 0, 0) rotate(0deg)`, opacity: 1 }, { transform: `translate3d(${(Math.random() - 0.5) * 300}px, 100vh, 0) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: Math.random() * 2000 + 1500, easing: 'cubic-bezier(0, .9, .57, 1)', delay: Math.random() * 200 }).onfinish = () => confetti.remove();
}

// --- 運動列表 ---
function renderExerciseList() {
    exerciseList.innerHTML = '';
    state.exerciseDB.forEach(ex => {
        const item = document.createElement('div');
        item.className = 'exercise-item';
        item.innerHTML = `
            <div class="ex-main-row">
                <div class="ex-info"><span class="ex-name">${ex.name}</span><span class="ex-hint">${ex.calPerUnit} kcal / ${ex.unit}</span></div>
                <div class="ex-input-group"><input type="number" id="input-${ex.id}" placeholder="單位" inputmode="numeric"><button class="ex-add-btn" data-id="${ex.id}">+</button></div>
            </div>
            <div class="ex-mgmt-btns"><button class="mgmt-btn edit-ex" data-id="${ex.id}">✏️ 編輯</button><button class="mgmt-btn delete-ex" data-id="${ex.id}">🗑️ 刪除</button></div>
        `;
        const addBtn = item.querySelector('.ex-add-btn');
        const input = item.querySelector('input');
        const addFn = () => {
            const val = parseFloat(input.value);
            if (!isNaN(val) && val > 0) {
                exerciseCurrent += Math.round(val * ex.calPerUnit);
                input.value = ''; saveState(); updateUI();
                if (navigator.vibrate) navigator.vibrate(50);
            }
        };
        addBtn.addEventListener('click', addFn);
        input.addEventListener('keypress', e => { if (e.key === 'Enter') addFn(); });
        item.querySelector('.edit-ex').addEventListener('click', () => startEditExercise(ex.id));
        item.querySelector('.delete-ex').addEventListener('click', () => deleteExercise(ex.id));
        exerciseList.appendChild(item);
    });
}

function startEditExercise(id) {
    const ex = state.exerciseDB.find(e => e.id === id);
    if (!ex) return;
    formModeTitle.innerText = '編輯運動項目';
    editExIdInput.value = ex.id;
    newExName.value = ex.name;
    newExUnit.value = ex.unit;
    newExCal.value = ex.calPerUnit;
    goalForm.classList.add('hidden');
    customForm.classList.remove('hidden');
    customForm.scrollIntoView({ behavior: 'smooth' });
}

function deleteExercise(id) {
    if (confirm('確定要刪除這個運動項目嗎？')) {
        state.exerciseDB = state.exerciseDB.filter(e => e.id !== id);
        saveState(); renderExerciseList();
    }
}

function registerEventListeners() {
    document.querySelectorAll('.tab-item').forEach(item => item.addEventListener('click', () => switchTab(item.dataset.page)));

    // 日期導覽
    prevDateBtn.addEventListener('click', () => { viewDate.setDate(viewDate.getDate() - 1); updateDateDisplay(); loadDateData(viewDate); });
    nextDateBtn.addEventListener('click', () => { viewDate.setDate(viewDate.getDate() + 1); updateDateDisplay(); loadDateData(viewDate); });

    // 點擊標頭日期開啟選取器
    dateDisplay.addEventListener('click', () => {
        datePickerDate = new Date(viewDate);
        datepickerModal.style.display = 'flex';
        renderCalendar('picker');
    });

    closeDpBtn.addEventListener('click', () => datepickerModal.style.display = 'none');
    dpPrevBtn.addEventListener('click', () => { datePickerDate.setMonth(datePickerDate.getMonth() - 1); renderCalendar('picker'); });
    dpNextBtn.addEventListener('click', () => { datePickerDate.setMonth(datePickerDate.getMonth() + 1); renderCalendar('picker'); });

    document.querySelectorAll('.water-add').forEach(btn => btn.addEventListener('click', () => {
        waterCurrent += parseInt(btn.dataset.amount);
        saveState(); updateUI(); if (navigator.vibrate) navigator.vibrate(50);
    }));

    document.getElementById('water-custom-btn').addEventListener('click', () => {
        const val = parseInt(waterCustomInput.value);
        if (val > 0) { waterCurrent += val; waterCustomInput.value = ''; saveState(); updateUI(); }
    });

    calPrevMonthBtn.addEventListener('click', () => { calendarDate.setMonth(calendarDate.getMonth() - 1); renderCalendar('main'); });
    calNextMonthBtn.addEventListener('click', () => { calendarDate.setMonth(calendarDate.getMonth() + 1); renderCalendar('main'); });

    toggleCustomBtn.addEventListener('click', () => { formModeTitle.innerText = '新增運動項目'; editExIdInput.value = ''; goalForm.classList.add('hidden'); customForm.classList.toggle('hidden'); });
    toggleGoalBtn.addEventListener('click', () => { mgmtWaterGoalInput.value = state.waterGoal; mgmtExerciseGoalInput.value = state.exerciseGoal; customForm.classList.add('hidden'); goalForm.classList.toggle('hidden'); });
    cancelExBtn.addEventListener('click', () => { customForm.classList.add('hidden'); });
    cancelGoalBtn.addEventListener('click', () => { goalForm.classList.add('hidden'); });

    addNewExBtn.addEventListener('click', () => {
        const id = editExIdInput.value;
        const name = newExName.value.trim();
        const unit = newExUnit.value.trim();
        const cal = parseFloat(newExCal.value);
        if (name && unit && !isNaN(cal)) {
            if (id) { const index = state.exerciseDB.findIndex(e => e.id === id); if (index !== -1) state.history[index] = { ...state.history[index], name, unit, calPerUnit: cal }; }
            else { state.exerciseDB.push({ id: 'ex-' + Date.now(), name, unit, calPerUnit: cal }); }
            saveState(); renderExerciseList(); cancelExBtn.click();
        }
    });

    saveGoalsBtn.addEventListener('click', () => { state.waterGoal = parseInt(mgmtWaterGoalInput.value) || 2000; state.exerciseGoal = parseInt(mgmtExerciseGoalInput.value) || 500; saveState(); updateUI(); cancelGoalBtn.click(); });

    document.getElementById('settings-btn').addEventListener('click', () => { goalWaterInput.value = state.waterGoal; goalExerciseInput.value = state.exerciseGoal; settingsModal.style.display = 'flex'; });
    document.getElementById('save-settings').addEventListener('click', () => { state.waterGoal = parseInt(goalWaterInput.value) || 2000; state.exerciseGoal = parseInt(goalExerciseInput.value) || 500; saveState(); updateUI(); settingsModal.style.display = 'none'; });
    document.getElementById('close-settings').addEventListener('click', () => settingsModal.style.display = 'none');
    
    window.addEventListener('click', e => { 
        if (e.target === settingsModal) settingsModal.style.display = 'none';
        if (e.target === datepickerModal) datepickerModal.style.display = 'none';
    });
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(console.error);
        });
    }
}

init();
