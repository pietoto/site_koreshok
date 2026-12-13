// уровень 3. Выловить лишнее
const textLevel = {
  setup() {
    els.stage.classList.add("stage--text");
    this.usedTitles = []; // рассказы, которые уже были, чтобы не повторялись

    // кнопка проверки ответов
    this.checkButton = el("button", "button task__check", "Проверка");
    this.checkButton.type = "button";
    this.checkButton.addEventListener("click", () => this.onButton());
    els.taskTools.replaceChildren(this.checkButton);

    // обработчики клавиатуры и отпускания мыши (для протяжки)
    this.onKeyDown = (event) => this.keyDown(event);
    this.onPointerUp = () => {
      this.paint = null; // завершение отрисовки выделения
    };
    document.addEventListener("keydown", this.onKeyDown);
    document.addEventListener("pointerup", this.onPointerUp);
  },

  round() {
    const cfg = level();
    // собираем рассказ с нужным количеством чужих фрагментов
    const story = Lexicon.buildStory(cfg.fragments[state.round], this.usedTitles);
    this.usedTitles.push(story.title);

    this.checked = false; // проверка ещё не выполнена
    this.cursor = 0; // индекс текущего слова (для клавиатуры)
    this.paint = null; // режим отрисовки выделения мышью
    this.boilMax = cfg.boil[state.round]; // степень кипения в раунде
    this.boilStart = performance.now();
    this.checkButton.textContent = "Проверка";
    this.checkButton.disabled = false;
    this.checkButton.blur();

    setTask(
      `В рассказ вкрапили чужие фрагменты: ${story.fragments}. Отметьте все их слова и нажмите «Проверка».`,
    );

    // создаём карточку с рассказом
    const card = el("article", "recipe");
    card.append(el("p", "recipe__label", `Рассказ ${state.round + 1} из ${cfg.rounds}`));
    card.append(el("h3", "recipe__title", story.title));
    const text = el("p", "recipe__text");
    // превращаем каждое слово в отдельнй span для взаимодействия
    this.tokens = story.tokens.map((token, i) => {
      const span = el("span", "token", token.text);
      span.dataset.index = i;
      // у каждого слова свой ритм дрожания
      span.style.setProperty("--jitter-time", `${(0.18 + Math.random() * 0.25).toFixed(2)}s`);
      span.style.setProperty("--jitter-delay", `${(-Math.random()).toFixed(2)}s`);
      // обработчик выделения мышью
      span.addEventListener("pointerdown", (event) => this.startPaint(event, i));
      span.addEventListener("pointerenter", () => this.continuePaint(i));
      text.append(span, " ");
      return { ...token, node: span, selected: false };
    });
    card.append(text);
    card.append(
      el(
        "p",
        "recipe__hint",
        "Щелчок или протяжка отмечают слова. Клавиши: <- -> курсор, пробел отметить, Enter проверка.",
      ),
    );
    els.stage.replaceChildren(card);
    this.moveCursor(0);
    this.boil();
  },

  // анимация кипения
  boil() {
    cancelAnimationFrame(this.boilFrame);
    const step = (now) => {
      if (state.ticking && !this.checked) {
        const t = Math.min(1, (now - this.boilStart) / 60000);
        els.stage.style.setProperty("--boil", (this.boilMax * (0.25 + 0.75 * t)).toFixed(3));
      } else if (!state.ticking) {
        // на паузе кипение не нарастает
        this.boilStart += 16;
      }
      this.boilFrame = requestAnimationFrame(step);
    };
    this.boilFrame = requestAnimationFrame(step);
  },

  setSelected(i, value) {
    const token = this.tokens[i];
    token.selected = value;
    token.node.classList.toggle("token--selected", value);
  },

  // начало выделения (клик или начало протяжки)
  startPaint(event, i) {
    if (!state.active || this.checked) return;
    event.preventDefault();
    // если слово не выделено, то начинаем выделять; если выделено, то снимаем выделение
    this.paint = { value: !this.tokens[i].selected };
    this.setSelected(i, this.paint.value);
    this.moveCursor(i);
  },

  // продолжение протяжки (при наведении мыши на следующее слово)
  continuePaint(i) {
    if (!this.paint || !state.active || this.checked) return;
    this.setSelected(i, this.paint.value);
    this.moveCursor(i);
  },

  // перемещение курсора (подсветка текущего слова)
  moveCursor(i) {
    this.tokens[this.cursor]?.node.classList.remove("token--cursor");
    this.cursor = Math.max(0, Math.min(this.tokens.length - 1, i));
    this.tokens[this.cursor].node.classList.add("token--cursor");
  },

  // обработка клавиатуры
  keyDown(event) {
    // если проверка пройдена, то Enter нажимает Дальше
    if (event.key === "Enter" && this.checked && !els.modal.open) {
      event.preventDefault();
      this.onButton();
      return;
    }
    if (!state.active || this.checked) return;
    if (event.key === "ArrowRight") this.moveCursor(this.cursor + 1);
    else if (event.key === "ArrowLeft") this.moveCursor(this.cursor - 1);
    else if (event.key === "ArrowDown") this.moveCursor(this.cursor + 8);
    else if (event.key === "ArrowUp") this.moveCursor(this.cursor - 8);
    else if (event.key === " ") this.setSelected(this.cursor, !this.tokens[this.cursor].selected);
    else if (event.key === "Enter") this.check();
    else return;
    event.preventDefault();
  },

  onButton() {
    if (this.checked) {
      this.checkButton.disabled = true;
      this.checked = false;
      roundComplete(200); // переход к следующему раунду
    } else if (state.active) {
      this.check();
    }
  },

  // проверка ответов
  check() {
    this.checked = true;
    state.active = false;
    state.ticking = false;
    updateHud();
    els.stage.style.setProperty("--boil", "0");
    let hit = 0; // выделено верно
    let falseHit = 0; // выделено неверно
    let missed = 0; // пропущено
    for (const token of this.tokens) {
      token.node.classList.remove("token--cursor");
      if (token.selected && token.foreign) {
        hit++;
        token.node.classList.add("token--hit");
      } else if (token.selected) {
        falseHit++;
        token.node.classList.add("token--false");
      } else if (token.foreign) {
        missed++;
        token.node.classList.add("token--miss");
      }
    }

    // показываем статистику под рассказом
    const card = els.stage.querySelector(".recipe");
    const report = el("dl", "report");
    const rows = {};
    for (const [term, value, kind] of [
      ["Верно выделено", hit, "hit"],
      ["Неверно выделено", falseHit, "false"],
      ["Не выделено", missed, "miss"],
    ]) {
      const row = el("div", `report__row report__row--${kind}`);
      row.append(el("dt", "report__term", term), el("dd", "report__value", String(value)));
      report.append(row);
      rows[kind] = row;
    }
    card.append(report);
    setTask(`Проверка: верно выделено ${hit}, неверно ${falseHit}, пропущено ${missed}.`);

    // начисляем очки за верные слова
    award(rows.hit, hit);
    // штрафуем за ошибки. если уровень провален, то выходим
    if (
      penalize(rows.miss, falseHit + missed, "Слишком много ошибок: чужие слова остались в супе.")
    ) {
      return;
    }
    this.checkButton.textContent = "Дальше";
    this.checkButton.focus();
  },

  teardown() {
    cancelAnimationFrame(this.boilFrame); // остановка анимации кипения
    els.stage.style.removeProperty("--boil");
    document.removeEventListener("keydown", this.onKeyDown);
    document.removeEventListener("pointerup", this.onPointerUp);
    this.paint = null;
  },
};

CONTROLLERS[2] = textLevel;
