// уровень 1. Спагетти судьбы
const SVG_NS = "http://www.w3.org/2000/svg";

const pairsLevel = {
  setup() {
    els.stage.classList.add("stage--pairs");
    this.used = [];
    this.onResize = () => this.redraw();
    window.addEventListener("resize", this.onResize);
  },

  // вызывается в начале каждого раунда
  round() {
    const cfg = level();
    const r = state.round;
    const isTriple = r === cfg.rounds - 1; // в последнем раунде собираем тройку
    // вопрос не повторяется в пределах уровня
    const question = isTriple
      ? Lexicon.TRIPLE_QUESTION
      : pick(Lexicon.PAIR_QUESTIONS.filter((q) => !this.used.includes(q.id)));
    this.used.push(question.id);

    const count = cfg.pairs[r]; // сколько пар/троек нужно собрать
    // собираем колонки и перемешиваем слова внутри каждой
    const columns = question.build(count, cfg.extra[r]).map((column) => shuffle(column));
    this.required = count * (columns.length - 1);
    this.links = [];

    setTask(
      `${question.prompt} Нужно соединений: ${this.required}. Лишние слова оставьте без пары.`,
    );
    this.renderBoard(question.heads, columns);
  },

  // отрисовка доски со словами и SVG-слоя линий
  renderBoard(heads, columns) {
    this.board = el("div", `board board--cols-${columns.length}`);
    this.svg = document.createElementNS(SVG_NS, "svg");
    this.svg.classList.add("board__noodles");

    // пробегаем по колонкам и создаём список слов
    columns.forEach((column, c) => {
      const col = el("div", "board__column");
      col.append(el("h3", "board__head", heads[c]));
      const list = el("ul", "board__words");
      column.forEach((item, i) => {
        const li = el("li", "board__item");
        const word = el("span", "word", item.text);
        word.dataset.col = c; // номер колонки
        word.dataset.key = item.key; // ключ для проверки правильности связи

        // добавляем случайный сдвиг и наклон
        word.style.setProperty("--shift", `${randInt(-16, 16)}px`);
        word.style.setProperty("--tilt", `${randInt(-4, 4)}deg`);
        word.style.setProperty("--delay", `${(c * column.length + i) * 45}ms`); // задержка появления
        word.addEventListener("pointerdown", (event) => this.startDrag(event, word));
        li.append(word);
        list.append(li);
      });
      col.append(list);
      this.board.append(col);
    });

    this.board.append(this.svg); // накладываем SVG поверх доски
    els.stage.replaceChildren(this.board);
  },

  // вычисляем точку крепления
  anchor(word, side) {
    const b = this.board.getBoundingClientRect();
    const r = word.getBoundingClientRect();
    return {
      x: (side === "right" ? r.right - 4 : r.left + 4) - b.left,
      y: r.top + r.height / 2 - b.top,
    };
  },

  // провисающая макаронина
  noodlePath(a, b) {
    const dx = b.x - a.x;
    const sag = 14 + Math.abs(b.y - a.y) * 0.12 + Math.abs(dx) * 0.08;
    return `M ${a.x} ${a.y} C ${a.x + dx * 0.4} ${a.y + sag}, ${b.x - dx * 0.4} ${b.y + sag}, ${b.x} ${b.y}`;
  },

  // отрисовка макаронины двумя слоями
  makeNoodle(extraClass = "") {
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", `noodle ${extraClass}`.trim());
    for (const part of ["noodle__edge", "noodle__body"]) {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("class", part);
      // для анимации укладки
      path.setAttribute("pathLength", "1");
      g.append(path);
    }
    this.svg.append(g);
    return g;
  },


  // обновление координаты линий внутри группы
  setNoodle(g, a, b) {
    const d = this.noodlePath(a, b);
    for (const path of g.children) path.setAttribute("d", d);
  },

  // начало перетаскивания слова
  startDrag(event, word) {
    if (!state.active || this.drag) return;
    event.preventDefault();
    const col = Number(word.dataset.col);
    this.drag = { word, col, noodle: this.makeNoodle("noodle--draft"), target: null };
    word.classList.add("word--active");

    const move = (e) => this.moveDrag(e);
    const up = (e) => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      this.endDrag(e);
    };
    this.drag.release = up;
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    this.moveDrag(event);
  },

  // поиск слова под курсором
  targetAt(x, y, col) {
    const hit = document.elementFromPoint(x, y)?.closest(".word");
    if (!hit || !this.board.contains(hit)) return null;
    return Math.abs(Number(hit.dataset.col) - col) === 1 ? hit : null;
  },

  // движение мыши
  moveDrag(event) {
    const drag = this.drag;
    if (!drag) return;
    const b = this.board.getBoundingClientRect();
    const pointer = { x: event.clientX - b.left, y: event.clientY - b.top };
    // определяем, от какого края слова тянем линию
    const start = this.anchor(
      drag.word,
      pointer.x >= this.anchor(drag.word, "left").x ? "right" : "left",
    );
    const target = this.targetAt(event.clientX, event.clientY, drag.col);
    if (target !== drag.target) {
      drag.target?.classList.remove("word--target");
      target?.classList.add("word--target");
      drag.target = target;
    }
    this.setNoodle(drag.noodle, start, pointer);
  },

  // отпускаем мышь
  endDrag(event) {
    const drag = this.drag;
    this.drag = null;
    if (!drag) return;
    drag.word.classList.remove("word--active");
    drag.target?.classList.remove("word--target");
    const target =
      event.type === "pointerup" ? this.targetAt(event.clientX, event.clientY, drag.col) : null;
    if (!target || !state.active) {
      drag.noodle.remove();
      return;
    }

    // сортируем слова: левое долно быть с меньшей колонкой
    const [a, b] =
      Number(target.dataset.col) > drag.col ? [drag.word, target] : [target, drag.word];
    // у слова не должно быть больше одной связи с каждой соседней колонкой
    if (this.links.some(([x, y]) => x === a || y === b)) {
      drag.noodle.remove();
      a.classList.add("word--busy");
      b.classList.add("word--busy");
      setTimeout(() => {
        a.classList.remove("word--busy");
        b.classList.remove("word--busy");
      }, 400);
      return;
    }

    // если ключи совпали, то связь правильная
    if (a.dataset.key === b.dataset.key) {
      drag.noodle.setAttribute("class", "noodle noodle--cooked");
      this.links.push([a, b, drag.noodle]);
      this.setNoodle(drag.noodle, this.anchor(a, "right"), this.anchor(b, "left"));
      for (const w of [a, b]) w.classList.add("word--linked");
      award(b);
      if (this.links.length === this.required) roundComplete();
    } else {
      // неверная связь: макаронина краснеет, дёргается и исчезает
      drag.noodle.setAttribute("class", "noodle noodle--burnt");
      this.setNoodle(drag.noodle, this.anchor(a, "right"), this.anchor(b, "left"));
      for (const w of [a, b]) {
        w.classList.add("word--wrong");
        setTimeout(() => w.classList.remove("word--wrong"), 500);
      }
      setTimeout(() => drag.noodle.remove(), 600);
      penalize(b);
    }
  },

  // при изменении размеров окна макаронины перекладываются по новым координатам слов
  redraw() {
    if (!this.links) return;
    for (const [a, b, noodle] of this.links) {
      this.setNoodle(noodle, this.anchor(a, "right"), this.anchor(b, "left"));
    }
  },

  // вызывается при завершении уровня
  teardown() {
    this.drag?.release?.({ type: "pointercancel" });
    this.drag = null;
    window.removeEventListener("resize", this.onResize);
  },
};

CONTROLLERS[0] = pairsLevel; // контроллер для первого уровня
