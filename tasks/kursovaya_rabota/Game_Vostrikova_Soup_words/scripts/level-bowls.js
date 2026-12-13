// уровень 2. Разлить по мискам
const bowlsLevel = {
  setup() {
    els.stage.classList.add("stage--bowls");
    this.lastQuestion = null; // для хранения последнего типа вопроса
  },

  round() {
    const cfg = level();
    // выбираем вопрос, чтобы он не совпадал с предыдущим
    const question = pick(Lexicon.BOWL_QUESTIONS.filter((q) => q.id !== this.lastQuestion));
    this.lastQuestion = question.id;
    const { bowls, items } = question.build(cfg.perBowl);
    // смешиваем слова и соринки в общую очередь падения
    this.queue = shuffle([...items, ...Lexicon.strangers(cfg.strangers)]);
    this.spawned = 0; // появившиеся слова
    this.resolved = 0; // слова уже убранные из кострюли
    this.caught = 0; // выявленные соринки
    this.strangers = cfg.strangers;
    this.drops = []; // массив падающих слов

    // ускорение: каждый раунд слова тонут быстрее и появляются чаще
    const factor = cfg.speedup ** state.round;
    this.fallTime = cfg.fallTime * factor;
    this.spawnEvery = cfg.spawnEvery * factor;
    this.spawnClock = this.spawnEvery - 0.4; // задержка перед появлением первого слова

    setTask(`${question.prompt} Слов в кастрюле: ${this.queue.length}.`);
    this.renderArena(bowls);
    this.updateSieve();

    this.last = performance.now();
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame((now) => this.tick(now)); // загрузка игрового цикла
  },

  // создание визуальной части (кастрюля, миски, сито)
  renderArena(bowls) {
    this.arena = el("div", "arena");
    this.pot = el("div", "pot");
    this.pot.append(
      el("span", "pot__handle pot__handle--left"),
      el("span", "pot__handle pot__handle--right"),
    );
    this.potSoup = el("div", "pot__soup");
    this.pot.append(this.potSoup);

    const shelf = el("div", "arena__bowls");
    this.bowls = bowls.map((bowl) => {
      const node = el("div", "bowl");
      node.append(el("span", "bowl__label", bowl.label));
      const content = el("div", "bowl__content");
      node.append(content);
      shelf.append(node);
      return { id: bowl.id, node, content };
    });

    this.arena.append(this.pot, shelf);
    els.stage.replaceChildren(this.arena);

    // сито: счётчик выловленных соринок
    this.sieve = el("p", "sieve");
    els.taskTools.replaceChildren(this.sieve);
  },

  updateSieve() {
    this.sieve.textContent = `Выловлено соринок: ${this.caught}/${this.strangers}`;
  },

  // движение слов (главный игровой цикл)
  tick(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); // ограничение шага времени
    this.last = now;
    if (state.ticking) {
      this.spawnClock += dt;
      // появлением новых слов с определённым интервалом
      if (this.spawned < this.queue.length && this.spawnClock >= this.spawnEvery) {
        this.spawnClock = 0;
        this.spawn();
      }
      const bottom = this.potSoup.clientHeight;
      // движение каждого слова вниз
      for (const drop of [...this.drops]) {
        // если слово ташится мышью, то оно не тонет
        if (drop.dragging) continue;
        drop.y += drop.speed * dt;
        if (drop.y > bottom - drop.node.offsetHeight * 0.4) {
          if (this.sink(drop)) return; // если слово утонуло, то проверяем не закончилась ли игра
        } else {
          this.place(drop);
        }
      }
    }
    this.frame = requestAnimationFrame((t) => this.tick(t));
  },
  
  // создание нового слова в кастрюле
  spawn() {
    const item = this.queue[this.spawned];
    const node = el("span", "drop");
    const inner = el("span", "drop__word", item.text);
    // каждое слово покачивается в своём ритме
    inner.style.setProperty("--sway", `${(1.6 + Math.random() * 1.4).toFixed(2)}s`);
    node.append(inner);
    this.potSoup.append(node);

    const width = this.potSoup.clientWidth;
    const drop = {
      item,
      node,
      x: randInt(8, Math.max(8, width - node.offsetWidth - 8)),
      y: -node.offsetHeight,
      // с каждым раундом слова тонут быстрее
      speed: (this.potSoup.clientHeight / this.fallTime) * (1 + this.spawned * 0.03),
      dragging: false,
    };
    this.spawned++;
    this.drops.push(drop);
    this.place(drop);
    this.bindDrop(drop);
  },

  place(drop) {
    drop.node.style.transform = `translate(${drop.x}px, ${drop.y}px)`;
  },

  // обработчик перетаскивания и двойного клика для каждого слова
  bindDrop(drop) {
    const { node } = drop;
    let grab = null;

    node.addEventListener("pointerdown", (event) => {
      if (!state.active || drop.done) return;
      event.preventDefault();
      node.setPointerCapture(event.pointerId);
      const rect = node.getBoundingClientRect();
      grab = {
        dx: event.clientX - rect.left,
        dy: event.clientY - rect.top,
        x0: event.clientX,
        y0: event.clientY,
        moved: false,
      };
      drop.dragging = true;
      node.classList.add("drop--held");
    });

    node.addEventListener("pointermove", (event) => {
      if (!grab) return;
      // если мышка сдвинулась больше чем на 5 пикселей, то это перетаскивание, а не простой клик
      if (Math.hypot(event.clientX - grab.x0, event.clientY - grab.y0) > 5) grab.moved = true;
      const soup = this.potSoup.getBoundingClientRect();
      drop.x = event.clientX - soup.left - grab.dx;
      drop.y = event.clientY - soup.top - grab.dy;
      this.place(drop);
      // подсветка миски, над которой находится слово
      const over = this.bowlAt(event.clientX, event.clientY);
      for (const bowl of this.bowls) bowl.node.classList.toggle("bowl--hover", bowl === over);
    });

    const release = (event) => {
      if (!grab) return;
      const moved = grab.moved;
      grab = null;
      drop.dragging = false;
      node.classList.remove("drop--held");
      for (const bowl of this.bowls) bowl.node.classList.remove("bowl--hover");
      if (!state.active || drop.done) return;
      // если слово перетащили и отпустили над миской
      const bowl =
        moved && event.type === "pointerup" ? this.bowlAt(event.clientX, event.clientY) : null;
      if (bowl) this.serve(drop, bowl);
      else this.returnToPot(drop); // иначе возвращение в кастрюлю
    };
    node.addEventListener("pointerup", release);
    node.addEventListener("pointercancel", release);

    // обработчик двойного клика
    node.addEventListener("dblclick", () => this.fish(drop));
  },

  bowlAt(x, y) {
    return this.bowls.find((bowl) => Utils.isInside(bowl.node, x, y)) || null;
  },

  // возврат слова в кастрюлю (если мимо)
  returnToPot(drop) {
    const maxX = this.potSoup.clientWidth - drop.node.offsetWidth - 4;
    drop.x = Math.max(4, Math.min(maxX, drop.x));
    drop.y = Math.max(
      -drop.node.offsetHeight / 2,
      Math.min(this.potSoup.clientHeight * 0.85, drop.y),
    );
    this.place(drop);
  },

  // убираем слово из кастрюли и проверяем не закончился ли раунд
  resolve(drop) {
    drop.done = true;
    this.drops = this.drops.filter((d) => d !== drop);
    this.resolved++;
    if (this.resolved === this.queue.length) roundComplete();
  },

  // бросок слова в миску
  serve(drop, bowl) {
    if (drop.item.bowl === bowl.id) {
      const chip = el("span", "bowl__word", drop.item.text);
      bowl.content.append(chip);
      bowl.node.classList.add("bowl--splash");
      setTimeout(() => bowl.node.classList.remove("bowl--splash"), 450);
      drop.node.remove();
      award(bowl.node);
      this.resolve(drop);
      return;
    }
    // слово не в своей миски
    bowl.node.classList.add("bowl--reject");
    setTimeout(() => bowl.node.classList.remove("bowl--reject"), 450);
    drop.node.classList.add("drop--bounce");
    setTimeout(() => drop.node.classList.remove("drop--bounce"), 450);
    this.returnToPot(drop);
    penalize(
      bowl.node,
      1,
      drop.item.bowl === null
        ? "Соринки попали в миски: суп испорчен."
        : "Слишком много слов попало не в свои миски.",
    );
  },

  // двойной щелчок вылавливает соринки
  fish(drop) {
    if (!state.active || drop.done) return;
    if (drop.item.bowl === null) {
      drop.node.classList.add("drop--fished");
      drop.node.addEventListener("animationend", () => drop.node.remove(), { once: true });
      this.caught++;
      this.updateSieve();
      award(drop.node);
      this.resolve(drop);
    } else {
      drop.node.classList.add("drop--bounce");
      setTimeout(() => drop.node.classList.remove("drop--bounce"), 450);
      penalize(drop.node, 1, "Из супа вылавливали нужные слова.");
    }
  },

  // слово утонуло (т.е. коснулось дна)
  sink(drop) {
    drop.node.classList.add("drop--sunk");
    drop.node.addEventListener("animationend", () => drop.node.remove(), { once: true });
    const failed = penalize(
      drop.node,
      1,
      drop.item.bowl === null ? "Соринки так и остались в супе." : "Слишком много слов утонуло.",
    );
    if (failed) return true;
    this.resolve(drop);
    return false;
  },

  teardown() {
    cancelAnimationFrame(this.frame);
    this.drops = [];
  },
};

CONTROLLERS[1] = bowlsLevel;
