// общие вспомогательные функции для всех страниц
const Utils = {
  // случайное целое из отрезка
  randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  },

  // выбор случайного элемента
  pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  },

  // перемешивание Фишера-Йетса, возвращает тот же массив
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  },

  // несколько разных случайных элементов массива
  sample(list, count) {
    return Utils.shuffle([...list]).slice(0, count);
  },

  // создание DOM-элемента с классом и текстом
  el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  },

  capitalize(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
  },

  // склонение существительного после числа: 1 очко, 2 очка, 5 очков
  plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  },

  formatDuration(seconds) {
    const m = Math.floor(seconds / 60);
    const s = String(seconds % 60).padStart(2, "0");
    return `${m}:${s}`;
  },

  formatDate(iso) {
    return new Date(iso).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  },

  // попадает ли точка экрана в прямоугольник элемента
  isInside(node, x, y) {
    const r = node.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  },
};
