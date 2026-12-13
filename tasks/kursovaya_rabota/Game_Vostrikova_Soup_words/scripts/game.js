// ядро игры (сами контроллеры уровней лежат в отдельных файлах)
const { el, pick, shuffle, sample, randInt, plural } = Utils;

// режим преподавателя - игра без рейтинга
const singleLevel = (() => {
  const p = Number(new URLSearchParams(window.location.search).get("level"));
  return p >= 1 && p <= 3 ? p - 1 : null;
})();

let player = SoupStore.getPlayer();

// если это режим преподавателя, всегда принудительно ставим имя Преподаватель
if (singleLevel !== null) {
  player = "Преподаватель";
} else if (!player) {
  // если это обычная игра и имени нет — выкидываем на заставку
  window.location.replace("../index.html");
}

// баланс и параметры уровеней (время, очки, количество раундов, правила)
const LEVELS = [
  {
    title: "Спагетти судьбы",
    rounds: 4,
    time: 110,
    maxErrors: 5,
    reward: 10,
    penalty: 5,
    mult: 1,
    // Число пар и лишних слов в раундах; последний раунд собирает тройки
    pairs: [4, 5, 5, 3], // количество пар в каждом раунде
    extra: [1, 1, 2, 1], // лишние слова в каждом раунде
    rules: [
      "Слова стоят в колонках, а задание меняется от раунда к раунду.",
      "Зажмите кнопку мыши на слове и протяните макаронину к его паре в соседней колонке.",
      "Лишние слова пары не имеют, их нужно оставить нетронутыми.",
      "В последнем раунде собираются тройки: самец - самка - детёныш.",
    ],
  },
  {
    title: "Разлить по мискам",
    rounds: 4,
    time: 150,
    maxErrors: 6,
    reward: 10,
    penalty: 5,
    mult: 2,
    perBowl: 3, // слов должно быть в миске
    strangers: 2, // лишних слов
    fallTime: 12, // за сколько секунд слово тонет в первом раунде
    spawnEvery: 2.3, // интервал между словами в первом раунде
    speedup: 0.82, // во сколько раз быстрее становится каждый следующий раунд
    rules: [
      "Слова падают в кастрюлю сверху и тонут, а с каждым раундом всё быстрее.",
      "Схватите слово мышью и перетащите в подходящую миску справа.",
      "Люди в данном супе - это соринки. Выловите их двойным щелчком.",
      "Утонувшее слово и слово в чужой миске считаются ошибкой.",
    ],
  },
  {
    title: "Выловить лишнее",
    rounds: 3,
    time: 180,
    maxErrors: 15,
    reward: 5,
    penalty: 3,
    mult: 3,
    fragments: [3, 4, 5], // количество чужих фрагментов в рассказе
    boil: [0.6, 1, 1.4], // степень кипения
    rules: [
      "В рассказ вкраплены чужие фразы: целые предложения и вставки внутри предложений.",
      "Щелчок отмечает слово, а протяжка с зажатой кнопкой отмечает несколько слов подряд.",
      "Клавиши <- -> двигают курсор, пробел отмечает слово, Enter запускает проверку.",
      "Очки начисляются за каждое слово: верно выделено, неверно выделено, пропущено.",
      "Суп закипает, поэтому со временем слова начинают дрожать всё сильнее.",
    ],
  },
];

const ROMAN = ["I", "II", "III"];

// ссылки на нужные DOM-элементы
const els = {
  playerName: document.querySelector(".hud__player-name"),
  levelNum: document.querySelector(".hud__level-num"),
  title: document.querySelector(".hud__title"),
  courses: document.querySelector(".hud__courses"),
  round: document.querySelector(".hud__round"),
  score: document.querySelector(".hud__score"),
  errors: document.querySelector(".hud__errors"),
  time: document.querySelector(".hud__time"),
  quit: document.querySelector(".hud__quit"),
  thermo: document.querySelector(".thermo"),
  thermoFill: document.querySelector(".thermo__fill"),
  taskText: document.querySelector(".task__text"),
  taskTools: document.querySelector(".task__tools"),
  stage: document.querySelector(".stage"),
  modal: document.querySelector(".modal"),
  modalLabel: document.querySelector(".modal__label"),
  modalTitle: document.querySelector(".modal__title"),
  modalContent: document.querySelector(".modal__content"),
  modalActions: document.querySelector(".modal__actions"),
};

// глобальное состояние игрового процесса
const state = {
  levelIndex: 0,
  round: 0,
  score: 0,
  errors: 0,
  timeLeft: 0,
  correct: 0,
  wrong: 0,
  levelsPassed: 0,
  levelRunning: false, // уровень начат и ещё не завершён
  active: false, // принимается ли ввод игрока в текущий момент
  ticking: false, // идёт ли время
  pending: null, // таймер для паузы между раундами
  snapshot: null, // состояние на начало уровня, чтобы его можно было переиграть
  results: [], // итоги пройденных уровней для чека
  startedAt: Date.now(),
};

const CONTROLLERS = [];
let controller = null;

function level() {
  return LEVELS[state.levelIndex];
}

// отрисовка интерфейса
// обновление колец с отметкой о пройденных уровнях
function renderCourses() {
  els.courses.replaceChildren(
    ...LEVELS.map((cfg, i) => {
      const item = el("li", "hud__course", ROMAN[i]);
      item.title = cfg.title;
      if (i < state.levelsPassed) item.classList.add("hud__course--done");
      if (i === state.levelIndex) item.classList.add("hud__course--current");
      return item;
    }),
  );
}

// обновление всех цифр и термометра на панели состояния
function updateHud() {
  const cfg = level();
  els.levelNum.textContent = state.levelIndex + 1;
  els.title.textContent = cfg.title;
  els.round.textContent = `${Math.min(state.round + 1, cfg.rounds)}/${cfg.rounds}`;
  els.score.textContent = state.score;
  els.errors.textContent = `${state.errors}/${cfg.maxErrors}`;
  els.time.textContent = Math.ceil(state.timeLeft);
  // термометр. доля оставшегося времени становится высотой столбика
  const share = Math.max(0, state.timeLeft / cfg.time);
  els.thermo.style.setProperty("--heat", share.toFixed(3));
  els.thermo.classList.toggle("thermo--cold", share < 0.2); // синеет, если времени остаётся мало
  els.quit.disabled = !state.active;
}

// установка текста текущего задания с анимацией появления
function setTask(text) {
  els.taskText.textContent = text;
  els.taskText.classList.remove("task__text--fresh");
  // перезапуск анимации появления задания
  void els.taskText.offsetWidth;
  els.taskText.classList.add("task__text--fresh");
}

// всплывающая надпись баллов (+10, -5)
function popScore(target, delta) {
  const rect = target.getBoundingClientRect();
  const pop = el("span", `score-pop ${delta >= 0 ? "score-pop--plus" : "score-pop--minus"}`);
  pop.textContent = delta >= 0 ? `+${delta}` : `−${-delta}`;
  pop.style.left = `${rect.left + rect.width / 2}px`;
  pop.style.top = `${rect.top + rect.height / 3}px`;
  document.body.append(pop);
  pop.addEventListener("animationend", () => pop.remove());
}

// начисление за верные ответы
function award(target, count = 1) {
  if (count <= 0) return;
  const delta = level().reward * level().mult * count;
  state.score += delta;
  state.correct += count;
  popScore(target, delta);
  updateHud();
}

// штраф (возвращает true, если ошибка оказалась последней - т.е. уровень провален)
function penalize(target, count = 1, reason = "Суп пересолен: ошибок слишком много.") {
  if (count <= 0) return false;
  const delta = level().penalty * level().mult * count;
  state.score -= delta;
  state.wrong += count;
  state.errors += count;
  popScore(target, -delta);

  // анимация тряски экрана при ошибке
  els.stage.classList.remove("stage--oops");
  void els.stage.offsetWidth;
  els.stage.classList.add("stage--oops");
  updateHud();
  if (state.errors >= level().maxErrors) {
    failLevel(reason);
    return true;
  }
  return false;
}

// модальные окна
function showModal({ label, title, paragraphs = [], list = [], actions }) {
  els.modalLabel.textContent = label;
  els.modalTitle.textContent = title;
  const content = paragraphs.map((p) => el("p", "modal__text", p));
  if (list.length) {
    const ul = el("ul", "modal__list");
    ul.append(...list.map((item) => el("li", "", item)));
    content.push(ul);
  }
  els.modalContent.replaceChildren(...content);

  // генерация кнопки с их обработчиками
  els.modalActions.replaceChildren(
    ...actions.map((action) => {
      const button = el("button", `button ${action.kind || ""}`.trim(), action.text);
      button.type = "button";
      button.addEventListener("click", () => {
        els.modal.close();
        action.onClick();
      });
      return button;
    }),
  );
  els.modal.showModal();
  els.modalActions.querySelector("button")?.focus();
}

// запрет на закрытие модального окна esc
els.modal.addEventListener("cancel", (event) => event.preventDefault());

// таймер
// главный игровой цикл времени (тик каждые 100 мс)
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = (now - lastTick) / 1000;
  lastTick = now;
  if (!state.ticking) return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    updateHud();
    failLevel("Суп остыл: время вышло.");
    return;
  }
  updateHud();
}, 100);

// управление ходом игры
// запуск уровня. показываем правила и сбрасываем параметры
function startLevel(index) {
  state.levelIndex = index;
  state.round = 0;
  state.errors = 0;
  state.timeLeft = LEVELS[index].time;
  // создание снапшота версии для возможной перезагрузки
  state.snapshot = { score: state.score, correct: state.correct, wrong: state.wrong };
  
  controller = CONTROLLERS[index];
  els.stage.replaceChildren();
  els.stage.className = "stage";
  els.taskText.textContent = "";
  els.taskTools.replaceChildren();
  renderCourses();
  updateHud();

  const cfg = level();
  const reward = cfg.reward * cfg.mult;
  const penalty = cfg.penalty * cfg.mult;
  const unit = index === 2 ? " за каждое слово" : "";

  showModal({
    label: `Блюдо ${ROMAN[index]} из III`,
    title: cfg.title,
    paragraphs: [
      `Раундов: ${cfg.rounds}. Время: ${cfg.time} с. На ${cfg.maxErrors}-й ошибке блюдо считается испорченным.`,
      `Верный ответ приносит ${reward} ${plural(reward, "очко", "очка", "очков")}${unit}, ошибка отнимает ${penalty}.`,
    ],
    list: cfg.rules,
    actions: [
      {
        text: "Подавайте",
        onClick: () => {
          state.levelRunning = true;
          controller.setup();
          beginRound();
        },
      },
    ],
  });
}

function beginRound() {
  controller.round();
  state.active = true;
  state.ticking = true;
  updateHud();
}

// завершение раунда. пауза, потом следующй раунд или шаг уровня
function roundComplete(delay = 1000) {
  state.active = false;
  state.ticking = false;
  els.stage.classList.add("stage--done");
  updateHud();

  state.pending = setTimeout(() => {
    state.pending = null;
    els.stage.classList.remove("stage--done");
    state.round++;
    if (state.round < level().rounds) beginRound();
    else completeLevel();
  }, delay);
}

// принудительная остановка уровня
function endLevel() {
  state.levelRunning = false;
  state.active = false;
  state.ticking = false;
  clearTimeout(state.pending);
  state.pending = null;
  controller.teardown();
  updateHud();
}

// успешное прохождение уровня
function completeLevel() {
  if (!state.levelRunning) return;
  endLevel();

  const cfg = level();
  const earned = state.score - state.snapshot.score;
  const seconds = Math.ceil(state.timeLeft);
  const bonus = seconds * cfg.mult; // система чаевых за скорость

  state.score += bonus;
  state.levelsPassed = Math.max(state.levelsPassed, state.levelIndex + 1);
  state.results[state.levelIndex] = { title: cfg.title, earned, bonus };
  renderCourses();
  updateHud();

  // ответвление для режима преподавателя: результат не сохраняем
  if (singleLevel !== null) {
    showModal({
      label: `Блюдо ${ROMAN[state.levelIndex]} готово`,
      title: "Уровень пройден",
      paragraphs: [
        `За блюдо: ${earned} ${plural(Math.abs(earned), "очко", "очка", "очков")}. Чаевые за скорость: +${bonus} (${seconds} с × ${cfg.mult}).`,
        `Ошибок: ${state.errors}. Итого очков: ${state.score}.`,
        "Режим преподавателя: результат не сохраняется в рейтинг.",
      ],
      actions: [
        {
          text: "На заставку",
          onClick: () => {
            window.location.href = "../index.html";
          },
        },
      ],
    });
    return;
  }

  // ветка обычной игры
  const isLast = state.levelIndex === LEVELS.length - 1;
  showModal({
    label: `Блюдо ${ROMAN[state.levelIndex]} готово`,
    title: isLast ? "Обед удался" : "Тарелка пуста",
    paragraphs: [
      `За блюдо: ${earned} ${plural(Math.abs(earned), "очко", "очка", "очков")}. Чаевые за скорость: +${bonus} (${seconds} с × ${cfg.mult}).`,
      `Ошибок на уровне: ${state.errors}. Всего очков: ${state.score}.`,
    ],
    actions: isLast
      ? [{ text: "Принести счёт", onClick: () => finishGame("victory") }]
      : [
          { text: "Следующее блюдо", onClick: () => startLevel(state.levelIndex + 1) },
          { text: "Закончить обед", kind: "button--ghost", onClick: () => finishGame("quit") },
        ],
  });
}

// провал уровня (из-за истёкшего времени или ошибок)
function failLevel(reason, status = "fail") {
  if (!state.levelRunning) return;
  endLevel();

  // ответвление для режима преподавателя: результат не сохраняется
  if (singleLevel !== null) {
    showModal({
      label: `Блюдо ${ROMAN[state.levelIndex]} не удалось`,
      title: "Суп испорчен",
      paragraphs: [reason, "Режим преподавателя: результат не сохраняется."],
      actions: [
        {
          text: "Сварить заново",
          onClick: () => {
            Object.assign(state, state.snapshot);
            startLevel(state.levelIndex);
          },
        },
        {
          text: "На заставку",
          kind: "button--ghost",
          onClick: () => {
            window.location.href = "../index.html";
          },
        },
      ],
    });
    return;
  }

  // ветка обычной игры
  showModal({
    label: `Блюдо ${ROMAN[state.levelIndex]} не удалось`,
    title: "Суп испорчен",
    paragraphs: [reason, "Следующее блюдо подают только после того, как удалось это."],
    actions: [
      {
        text: "Сварить заново",
        onClick: () => {
          Object.assign(state, state.snapshot);
          startLevel(state.levelIndex);
        },
      },
      { text: "Закончить обед", kind: "button--ghost", onClick: () => finishGame(status) },
    ],
  });
}

// подтверждение досрочного выхода
function askQuit() {
  if (!state.active) return;
  state.active = false;
  state.ticking = false;
  updateHud();
  showModal({
    label: "Пауза",
    title: "Убрать тарелку?",
    paragraphs: ["Уровень не будет засчитан, а очки за него сгорят."],
    actions: [
      {
        text: "Вернуться к столу",
        onClick: () => {
          state.active = true;
          state.ticking = true;
          updateHud();
        },
      },
      {
        text: "Завершить уровень",
        kind: "button--danger",
        onClick: () => failLevel("Уровень завершён досрочно по желанию повара.", "quit"),
      },
    ],
  });
}

els.quit.addEventListener("click", askQuit);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !els.modal.open) askQuit();
});

// финал игры и сохранение результата
function finishGame(status) {
  // в режме преподавателя ничего не сохраняется
  if (singleLevel !== null) {
    window.location.href = "../index.html";
    return;
  }
  // собираем итоговые данные партии и отправляем в базу
  SoupStore.saveResult({
    name: player,
    score: state.score,
    levelsPassed: state.levelsPassed,
    levels: state.results.filter(Boolean),
    correct: state.correct,
    wrong: state.wrong,
    status,
    duration: Math.round((Date.now() - state.startedAt) / 1000),
    date: new Date().toISOString(),
  });
  window.location.href = "rating.html";
}

// старт приложения
// запуск после загрузки всех скриптов
document.addEventListener("DOMContentLoaded", () => {
  if (!player) return;
  els.playerName.textContent = player;
  // для режима преподавателя сразу старт нужного уровня
  startLevel(singleLevel ?? 0);
});