const inputText = document.getElementById('input-text');
const btnParse = document.getElementById('btn-parse');
const block1 = document.getElementById('block-1');
const block2 = document.getElementById('block-2');
const block3 = document.getElementById('block-3');
const sortableContainer = document.getElementById('sortable-container');
const outputBox = document.getElementById('output-box');

let zIndexCounter = 10;

// генератор цветов
function getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

// разбор строки и создание элементов
btnParse.addEventListener('click', () => {
    // очистка контейнера с овалами и поле вывода
    sortableContainer.innerHTML = '';
    block2.innerHTML = '<span class="zone-label">2</span>';
    outputBox.innerHTML = '';

    // получение и разбиение текста
    const text = inputText.value;
    let words = text.split('-').map(w => w.trim()).filter(w => w !== '');

    // сортировка по категориям
    let lower = []; 
    let upper = []; 
    let numbers = [];

    
    words.forEach(word => {
        if (!isNaN(word)) {
            numbers.push(Number(word));
        } else if (word[0] === word[0].toUpperCase()) {
            upper.push(word);
        } else {
            lower.push(word);
        }
    });

    lower.sort();
    upper.sort();
    numbers.sort((a, b) => a - b);

    // итоговый массив с ключами
    let finalItems = [];
    lower.forEach((w, i) => finalItems.push({ key: `a${i + 1}`, text: w }));
    upper.forEach((w, i) => finalItems.push({ key: `b${i + 1}`, text: w }));
    numbers.forEach((w, i) => finalItems.push({ key: `n${i + 1}`, text: w }));

    // создание овалов
    finalItems.forEach((item, index) => {
        const el = document.createElement('div');
        el.className = 'word-item';
        el.textContent = `${item.key} ${item.text}`;
        el.draggable = true; // разрешение на перетаскивание элемента
        
        el.dataset.order = index; // сохранение индекса для восстановления порядка

        // const color = getRandomColor();
        const color = '#ec7676';
        el.style.backgroundColor = color;
        
        el.dataset.originalColor = color;
        el.dataset.text = item.text;

        sortableContainer.appendChild(el);
        
        setupDragAndDrop(el);
    });
});

// настройка событий для овала
function setupDragAndDrop(el) {
    // начало перетаскивания
    el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', '');
        e.dataTransfer.effectAllowed = 'move';
        el.classList.add('dragging');
        
        // поднимаем элемент на передний план
        zIndexCounter++;
        el.style.zIndex = zIndexCounter;
    });


    // конец перетаскивания
    el.addEventListener('dragend', () => {
        el.classList.remove('dragging');
        
    });

    // обработка клика для вывода в поле
    el.addEventListener('click', () => {
        if (el.parentNode.id === 'block-2') {
            
            const span = document.createElement('span');
            span.textContent = el.dataset.text + ' ';
            span.style.color = el.dataset.originalColor;
            span.style.fontWeight = 'bold';
            outputBox.appendChild(span);
        }
    });
}

// блок 2 - приём
// нахождение над зоной
block2.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
});

// сбрасывание в зону
block2.addEventListener('drop', (e) => {
    e.preventDefault();
    const draggedEl = document.querySelector('.dragging');
    
    if (draggedEl) {
        // сохраняем индекс, откуда пришел элемент
        if (draggedEl.parentNode.id !== 'block-2') {
            draggedEl.dataset.originalIndex = Array.from(sortableContainer.children).indexOf(draggedEl);
        }
        
        // перенос в блок 2
        block2.appendChild(draggedEl);
        
        // свободное позиционирование по координатам мыши
        draggedEl.style.position = 'absolute';
        const rect = block2.getBoundingClientRect();
        draggedEl.style.left = (e.clientX - rect.left - draggedEl.offsetWidth / 2) + 'px';
        draggedEl.style.top = (e.clientY - rect.top - draggedEl.offsetHeight / 2) + 'px';
    }
});

// возвращение в блок 3
// функция, которая определяет, перед каким элементом нужно вставить овал
function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.word-item:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        
        // ищем ближайший элемент, над которым находится курсор
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// бросок в блок 3
block3.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const draggedEl = document.querySelector('.dragging');
    if (!draggedEl) return;

    // элемент встаёт на своё место при наведении
    const afterElement = getDragAfterElement(sortableContainer, e.clientY);
    
    if (afterElement == null) {
        sortableContainer.appendChild(draggedEl);
    } else {
        sortableContainer.insertBefore(draggedEl, afterElement);
    }
});

// обрабатываем бросок в блок 3
block3.addEventListener('drop', (e) => {
    e.preventDefault();
    const draggedEl = document.querySelector('.dragging');
    
    if (draggedEl) {
        // возвращаем в общий поток flex
        draggedEl.style.position = 'static';
        draggedEl.style.left = 'auto';
        draggedEl.style.top = 'auto';

        
        // возвращаем первоначальный цвет
        draggedEl.style.backgroundColor = draggedEl.dataset.originalColor;
        
        // сортировка по изначальному порядку
        const allItems = Array.from(sortableContainer.children);
        
        allItems.sort((a, b) => {
            return Number(a.dataset.order) - Number(b.dataset.order);
        });
        
        // сборка контейнера в правильном порядке
        sortableContainer.innerHTML = '';
        allItems.forEach(item => {
            sortableContainer.appendChild(item);
        });
    }
});
