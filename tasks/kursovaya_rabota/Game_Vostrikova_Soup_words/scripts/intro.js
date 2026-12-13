// экран заставки: анимация заголовка, интерактивная тарелка и форма входа
const { el, randInt } = Utils;

// покачивание каждой буквы
function splitTitle() {
  const title = document.querySelector(".intro__title");
  let index = 0;
  //  разбиение текста на слова (во избежание разрыва одного слова)
  const words = title.textContent.split(" ").map((word) => {
    const box = el("span", "intro__word");
    box.setAttribute("aria-hidden", "true");

    // каждую отдельную букву делаем элементом и задаём индекс для анимации
    for (const ch of word) {
      const span = el("span", "intro__letter", ch);
      span.style.setProperty("--i", index++);
      box.append(span);
    }
    return box;
  });

  // замена начального текста заголовка на слова
  title.replaceChildren(...words.flatMap((w, i) => (i ? [" ", w] : [w])));
}

// тарелка с физикой букв
function startPlate() {
  const soup = document.querySelector(".plate__soup");
  const ALPHABET ="СЛОВЕСНЫЙСУПАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЪЬЭЮЯ";
  const COUNT = 34;
  const spoon = { x: 0, y: 0, vx: 0, vy: 0, active: false };
  let size = soup.clientWidth;

  // создаём буквы и распределяем их по кругу
  const letters = Array.from({ length: COUNT }, (_, i) => {
    const node = el("span", "plate__letter", ALPHABET[i % ALPHABET.length]);
    soup.append(node);

    // корень из случайного числа позволяет равномерно распределиться по площади круга
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * size * 0.38;
    return {
      node,
      x: size / 2 + Math.cos(angle) * dist,
      y: size / 2 + Math.sin(angle) * dist,
      vx: (Math.random() - 0.5) * 20, // начальная скорость
      vy: (Math.random() - 0.5) * 20,
      rot: randInt(0, 359), // начальный угол
      spin: (Math.random() - 0.5) * 40, // скорость вращения
    };
  });

  // отсеживание движения мыши в тарелке
  soup.addEventListener("pointermove", (event) => {
    const rect = soup.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (spoon.active) {
      spoon.vx = x - spoon.x;
      spoon.vy = y - spoon.y;
    }
    spoon.x = x;
    spoon.y = y;
    spoon.active = true;
  });

  soup.addEventListener("pointerleave", () => {
    spoon.active = false;
  });

  // при изменении размера окна пересчитываем размеры тарелочки
  window.addEventListener("resize", () => {
    size = soup.clientWidth;
  });

  // основной цикл анимации
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); // ограничение шага времени
    last = now;
    const center = size / 2;
    const radius = size / 2 - 16;

    // буквы слегка расталкивают друг друга и не слипаются в комок
    for (let i = 0; i < letters.length; i++) {
      for (let j = i + 1; j < letters.length; j++) {
        const a = letters[i];
        const b = letters[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;

        if (d < 34) {
          const push = ((34 - d) / d) * 40 * dt;
          a.vx -= dx * push;
          a.vy -= dy * push;
          b.vx += dx * push;
          b.vy += dy * push;
        }
      }
    }

    for (const l of letters) {
      // лёгкое течение по кругу, как в кастрюле на медленном огне
      const dx = l.x - center;
      const dy = l.y - center;
      l.vx += -dy * 0.04 * dt;
      l.vy += dx * 0.04 * dt;

      // курсор расталкивает буквы и увлекает их за собой
      if (spoon.active) {
        const sx = l.x - spoon.x;
        const sy = l.y - spoon.y;
        const d2 = sx * sx + sy * sy;
        if (d2 < 4900) {
          const d = Math.sqrt(d2) || 1;
          const force = (70 - d) * 9;
          l.vx += (sx / d) * force * dt + spoon.vx * 0.6;
          l.vy += (sy / d) * force * dt + spoon.vy * 0.6;
          l.spin += (Math.random() - 0.5) * 30;
        }
      }

      // затухание скорости 
      l.vx *= 0.985;
      l.vy *= 0.985;
      l.spin *= 0.99;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.rot += l.spin * dt;

      // отскок от края тарелки
      const ex = l.x - center;
      const ey = l.y - center;
      const dist = Math.hypot(ex, ey);
      if (dist > radius) {
        const nx = ex / dist;
        const ny = ey / dist;
        l.x = center + nx * radius;
        l.y = center + ny * radius;
        const dot = l.vx * nx + l.vy * ny;
        // коэффициент упругости отскока
        l.vx -= 1.6 * dot * nx;
        l.vy -= 1.6 * dot * ny;
      }

      // применение трансформации к DOM-элементу
      l.node.style.transform = `translate(${l.x - 10}px, ${l.y - 12}px) rotate(${l.rot}deg)`;
    }
    // затухание скорости курсора
    spoon.vx *= 0.5;
    spoon.vy *= 0.5;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// вход по имени

function setupLogin() {
  const form = document.querySelector(".login");
  const input = form.querySelector(".login__input");
  const error = form.querySelector(".login__error");
  const known = form.querySelector(".login__known");
  // допустимые символы (от 2 до 18)
  const NAME_RE = /^[A-Za-zА-Яа-яЁё0-9 _-]{2,18}$/;

  // подсказка о прошлых обедах этого игрока
  function showKnown(name) {
    const best = SoupStore.getRating().find((r) => r.name.toLowerCase() === name.toLowerCase());
    known.hidden = !best;
    if (best) {
      known.textContent = `С возвращением! Лучший счёт: ${best.score}, сыграно партий: ${best.games}.`;
    }
  }

  // если игрок уже вводил имя ранее, то подставляем его и показываем статистику
  const saved = SoupStore.getPlayer();
  if (saved) {
    input.value = saved;
    showKnown(saved);
  }

  input.addEventListener("input", () => {
    input.classList.remove("login__input--invalid");
    error.textContent = "";
    showKnown(input.value.trim());
  });

  // обработка отправки формы
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = input.value.trim().replace(/\s+/g, " ");
    // если имя не проходит проверку
    if (!NAME_RE.test(name)) {
      error.textContent =
        name.length < 2
          ? "Имя должно быть не короче двух символов."
          : "Используйте буквы, цифры, пробел, дефис или подчёркивание.";
      input.classList.remove("login__input--invalid");
      void input.offsetWidth;
      input.classList.add("login__input--invalid");
      input.focus();
      return;
    }
    // сохранение имени в противном случае
    SoupStore.setPlayer(name);
    window.location.href = "pages/game.html";
  });
}


splitTitle();
startPlate();
setupLogin();
