// страница итогов: чек последней партии, история игрока и доска почёта
const { el, plural, formatDate, formatDuration } = Utils;

// данные текущего игрока
const player = SoupStore.getPlayer();
const last = SoupStore.getLast();
const ROMAN = ["I", "II", "III"];

// статус партии
const STATUS = {
  victory: { stamp: "Обед удался", kind: "ok" },
  fail: { stamp: "Не доели", kind: "fail" },
  quit: { stamp: "Ушли раньше", kind: "fail" },
};

// строка чека: название, многоточие и сумма
function line(name, value, extraClass = "") {
  const item = el("li", `receipt__line ${extraClass}`.trim());
  item.append(
    el("span", "receipt__name", name),
    el("span", "receipt__leader"),
    el("span", "receipt__price", value),
  );
  return item;
}

// итог идёт от нуля, как на кассовом аппарате
function countUp(node, target) {
  const start = performance.now();
  const duration = 1300;
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    node.textContent = Math.round(target * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// бок отрисовки чека
function renderReceipt() {
  const meta = document.querySelector(".receipt__meta");
  const lines = document.querySelector(".receipt__lines");
  const receipt = document.querySelector(".receipt");

  // если игрок не авторизован
  if (!player) {
    meta.textContent = "Повар не представился.";
    lines.replaceChildren(line("Представьтесь на заставке", "-"));
    document.querySelector(".results__again").href = "../index.html";
    return;
  }

  // если это первый заход или имя не совпадает с последней игрой
  if (!last || last.name.toLowerCase() !== player.toLowerCase()) {
    meta.textContent = `Повар: ${player}. Обедов пока не было.`;
    lines.replaceChildren(line("Заказ ещё не сделан", "—"));
    return;
  }

  // номер чека получается из времени партии
  const number = String(new Date(last.date).getTime()).slice(-5);
  meta.textContent = `Повар: ${last.name} · ${formatDate(last.date)} · № ${number}`;

  // формируем список блюд и чаевых
  const items = [];
  last.levels.forEach((lvl, i) => {
    items.push(line(`${ROMAN[i]}. ${lvl.title}`, String(lvl.earned)));
    items.push(line("чаевые за скорость", `+${lvl.bonus}`, "receipt__line--tip"));
  });

  // невыполненные блюда тоже попадают в чек, но без суммы
  for (let i = last.levels.length; i < 3; i++) {
    items.push(line(`${ROMAN[i]}. не подано`, "—", "receipt__line--skip"));
  }
  items.forEach((item, i) => item.style.setProperty("--i", i));
  lines.replaceChildren(...items);

  countUp(document.querySelector(".receipt__sum"), last.score);

  // штамп со статусом партии
  const status = STATUS[last.status] || STATUS.fail;
  receipt.append(el("span", `stamp stamp--${status.kind}`, status.stamp));

  // статистика для нижнего блока чека
  const answers = last.correct + last.wrong;
  const accuracy = answers ? Math.round((last.correct / answers) * 100) : 0;
  
  const facts = [
    ["Пройдено блюд", `${last.levelsPassed} из 3`],
    ["Верных ответов", last.correct],
    ["Ошибок", last.wrong],
    ["Точность", `${accuracy}%`],
    ["Время за столом", formatDuration(last.duration)],
  ];
  document.querySelector(".receipt__facts").replaceChildren(
    ...facts.map(([term, value]) => {
      const row = el("div", "receipt__fact");
      row.append(el("dt", "", term), el("dd", "", String(value)));
      return row;
    }),
  );
}

// блок история игрока
function renderHistory() {
  const section = document.querySelector(".history");
  // берём только 6 последних игр 
  const games = player ? SoupStore.getHistory(player).slice(0, 6) : [];
  // если истории нет, то прячем блок
  if (!games.length) {
    section.hidden = true;
    return;
  }
  document.querySelector(".history__list").replaceChildren(
    ...games.map((g) => {
      const item = el("li", "history__item");
      item.append(
        el("span", "history__date", formatDate(g.date)),
        el("span", "history__levels", `${g.levelsPassed}/3 блюд`),
        el(
          "span",
          "history__score",
          `${g.score} ${plural(Math.abs(g.score), "очко", "очка", "очков")}`,
        ),
      );
      return item;
    }),
  );
}

// блок доска почёта
function renderFame() {
  // составляем топ-10
  const rating = SoupStore.getRating().slice(0, 10);
  const list = document.querySelector(".board-of-fame__list");
  // если пусто, то заглушка
  if (!rating.length) {
    list.hidden = true;
    document.querySelector(".board-of-fame__empty").hidden = false;
    return;
  }
  list.replaceChildren(
    ...rating.map((r, i) => {
      const item = el("li", "board-of-fame__row");
      if (player && r.name.toLowerCase() === player.toLowerCase()) {
        item.classList.add("board-of-fame__row--me");
      }
      item.style.setProperty("--i", i);
      item.append(
        el("span", "board-of-fame__place", String(i + 1)),
        el("span", "board-of-fame__name", r.name),
        el("span", "board-of-fame__dishes", ROMAN.slice(0, r.levelsPassed).join(" · ") || "—"),
        el("span", "board-of-fame__leader"),
        el("span", "board-of-fame__score", String(r.score)),
      );
      return item;
    }),
  );
}

// новая игра с другим именем: текущий игрок забывается, история остаётся
document.querySelector(".results__change").addEventListener("click", () => {
  SoupStore.clearPlayer();
  window.location.href = "../index.html";
});

renderReceipt();
renderHistory();
renderFame();
