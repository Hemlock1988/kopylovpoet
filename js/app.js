// ============================================================
// ЛОГИКА САЙТА
// Этот файл отвечает за загрузку стихов и работу каталога.
// ============================================================

// 1. Глобальные переменные
let allPoems = []; // Здесь будет храниться массив всех стихов после загрузки

// Находим элементы на странице каталога
const poemsGrid = document.getElementById("poemsGrid");
const searchInput = document.getElementById("searchInput");
const genreFilter = document.getElementById("genreFilter");
const sortSelect = document.getElementById("sortSelect");
const emptyMessage = document.getElementById("emptyMessage");

// ============================================================
// 2. ЗАГРУЗКА ДАННЫХ
// ============================================================
async function loadPoems() {
  try {
    // Запрашиваем файл data/poems.json
    const response = await fetch("data/poems.json");

    // Если файл не найден или произошла ошибка — выбрасываем ошибку
    if (!response.ok) throw new Error("Не удалось загрузить файл данных");

    // Превращаем ответ в массив объектов JavaScript
    allPoems = await response.json();

    // Если в ссылке есть параметры, применяем их к фильтрам
    const urlParams = new URLSearchParams(window.location.search);
    const sortParam = urlParams.get("sort");
    const genreParam = urlParams.get("genre");

    // Ставим нужную сортировку (если она была)
    if (sortParam && sortSelect) sortSelect.value = sortParam;

    // Если был выбран жанр — ставим его в плашку, но чуть позже,
    // так как список жанров заполняется прямо перед этим
    if (genreParam && genreFilter) {
      setTimeout(() => {
        genreFilter.value = genreParam;
        applyFilters();
      }, 50);
    }

    // Если на странице есть фильтр по жанрам — заполняем его
    if (genreFilter) fillGenreFilter(allPoems);

    // Если есть сетка для стихов — применяем фильтры
    if (poemsGrid) applyFilters();
  } catch (error) {
    console.error(error);
    if (poemsGrid) {
      poemsGrid.innerHTML = `<p class="error">Ошибка загрузки стихов. Проверьте файл data/poems.json.</p>`;
    }
  }
}

// ============================================================
// 3. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ============================================================

// Превращает "2023-10-12" в "12 октября 2023 г."
function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// Заполняет выпадающий список жанров уникальными значениями
function fillGenreFilter(poems) {
  // Собираем все жанры, убираем дубликаты через Set и сортируем
  const genres = [...new Set(poems.map((p) => p.genre))].sort();

  genres.forEach((genre) => {
    const option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    genreFilter.appendChild(option);
  });
}

// ============================================================
// 4. ОТРИСОВКА КАРТОЧЕК (рендер)
// ============================================================
function renderPoems(poems) {
  // Очищаем контейнер перед новой отрисовкой
  poemsGrid.innerHTML = "";

  // Если ничего не найдено — показываем сообщение
  if (poems.length === 0) {
    if (emptyMessage) emptyMessage.hidden = false;
    return;
  }
  if (emptyMessage) emptyMessage.hidden = true;

  // Проходимся по каждому стихотворению и создаем HTML-карточку
  poems.forEach((poem) => {
    // Создаем саму ссылку-карточку
    const card = document.createElement("a");
    // Берем текущие значения из фильтров (если они есть на странице)
    const currentSort = sortSelect ? sortSelect.value : "date-desc";
    const currentGenre = genreFilter ? genreFilter.value : "";

    // Создаем ссылку с параметрами (id + сортировка + жанр)
    card.href = `poem.html?id=${poem.id}&sort=${currentSort}&genre=${encodeURIComponent(currentGenre)}`;
    card.className = "card";

    // Форматируем дату для красоты
    const dateFormatted = formatDate(poem.date);

    // Наполняем карточку содержимым
    // Обратите внимание на onerror="this.style.display='none'" — это и есть умная заглушка!
    card.innerHTML = `
      <img class="card__cover" src="${poem.cover}" alt="Обложка: ${poem.title}" onerror="this.style.display='none'" loading="lazy" />
      <div class="card__body">
        <h2 class="card__title">${poem.title}</h2>
        <p class="card__meta">${poem.genre} · ${dateFormatted}</p>
      </div>
    `;

    // Добавляем готовую карточку на страницу
    poemsGrid.appendChild(card);
  });
}

// ============================================================
// 5. ФИЛЬТРАЦИЯ И СОРТИРОВКА
// ============================================================
function applyFilters() {
  // Если элементов управления нет на этой странице — выходим
  if (!searchInput) return;

  const query = searchInput.value.trim().toLowerCase();
  const genre = genreFilter.value;
  const sort = sortSelect.value;

  // 1. Фильтрация (поиск по названию и тексту, плюс жанр)
  let result = allPoems.filter((poem) => {
    const matchesQuery =
      poem.title.toLowerCase().includes(query) ||
      poem.text.toLowerCase().includes(query);
    const matchesGenre = !genre || poem.genre === genre;
    return matchesQuery && matchesGenre;
  });

  // 2. Сортировка
  result.sort((a, b) => {
    switch (sort) {
      case "date-asc":
        return new Date(a.date) - new Date(b.date); // Сначала старые
      case "title-asc":
        return a.title.localeCompare(b.title, "ru"); // По алфавиту
      case "genre-asc":
        return a.genre.localeCompare(b.genre, "ru"); // По жанру
      case "date-desc":
      default:
        return new Date(b.date) - new Date(a.date); // Сначала новые (по умолчанию)
    }
  });

  // 3. Отрисовка результата
  renderPoems(result);
}

// ============================================================
// 6. СОБЫТИЯ И ЗАПУСК
// ============================================================
// Подписываемся на изменения в полях поиска и фильтрах
if (searchInput) searchInput.addEventListener("input", applyFilters);
if (genreFilter) genreFilter.addEventListener("change", applyFilters);
if (sortSelect) sortSelect.addEventListener("change", applyFilters);

// Запускаем загрузку данных при открытии страницы
loadPoems();

// ============================================================
// 7. ЛОГИКА ДЛЯ СТРАНИЦЫ ОДНОГО СТИХОТВОРЕНИЯ (poem.html)
// ============================================================

const poemContainer = document.getElementById("poemContainer");

// Если мы находимся на странице poem.html (контейнер существует)
if (poemContainer) {
  // Запускаем функцию загрузки и отрисовки одного стиха
  loadSinglePoem();
}

async function loadSinglePoem() {
  try {
    // 1. Получаем id из адресной строки (например, poem.html?id=2)
    const urlParams = new URLSearchParams(window.location.search);
    const poemId = parseInt(urlParams.get("id")); // Превращаем строку в число

    // 2. Если id нет или он невалидный — показываем ошибку
    if (!poemId) {
      poemContainer.innerHTML =
        "<h1>Стихотворение не найдено</h1><p>Не указан ID стихотворения.</p>";
      return;
    }

    // 3. Загружаем JSON
    const response = await fetch("data/poems.json");
    if (!response.ok) throw new Error("Ошибка загрузки данных");
    const poems = await response.json();

    // 4. Ищем нужный стих по id
    const poem = poems.find((p) => p.id === poemId);

    if (!poem) {
      poemContainer.innerHTML =
        "<h1>Стихотворение не найдено</h1><p>Возможно, оно было удалено.</p>";
      return;
    }

    // 5. Меняем заголовок вкладки браузера на название стиха
    document.title = `${poem.title} — Денис Копылов`;

    // 6. Форматируем дату и выводим всё на экран
    const dateFormatted = formatDate(poem.date);

    // Меняем ссылку "Назад к каталогу", чтобы она помнила фильтры
    const backLink = document.querySelector(".back-link");
    if (backLink) {
      // Берем параметры из текущего URL
      const currentSort = urlParams.get("sort") || "date-desc";
      const currentGenre = urlParams.get("genre") || "";

      // Формируем новую ссылку и подставляем её в кнопку
      backLink.href = `poems.html?sort=${currentSort}&genre=${encodeURIComponent(currentGenre)}`;
    }

    // Если у стиха есть цикл, добавляем плашку
    const cycleBadge = poem.cycle
      ? `<span class="poem-page__cycle">Цикл: ${poem.cycle}</span>`
      : "";

    // Подставляем данные в HTML
    poemContainer.innerHTML = `
      <h1 class="poem-page__title">${poem.title}</h1>
      <div class="poem-page__meta">
        ${cycleBadge}
        <span class="poem-page__genre">${poem.genre}</span>
        <span class="poem-page__date">${dateFormatted}</span>
      </div>
      
      <!-- Тут тоже добавляем onerror, чтобы битая картинка не ломала вид -->
      <img class="poem-page__cover" src="${poem.cover}" alt="Обложка: ${poem.title}" onerror="this.style.display='none'" />
      
      <div class="poem-page__text">${poem.text.replace(/\n/g, "<br>")}</div>
    `;

    // --- НАВИГАЦИЯ (Предыдущий / Следующий) ---

    // 1. Получаем настройки сортировки и фильтра из адресной строки
    const sortParam = urlParams.get("sort") || "date-desc";
    const genreParam = urlParams.get("genre") || "";

    // 2. Делаем копию массива и фильтруем его по жанру (если он был выбран)
    let filteredPoems = poems.filter(
      (p) => !genreParam || p.genre === genreParam,
    );

    // 3. Сортируем отфильтрованный список
    filteredPoems.sort((a, b) => {
      switch (sortParam) {
        case "date-asc":
          return new Date(a.date) - new Date(b.date);
        case "title-asc":
          return a.title.localeCompare(b.title, "ru");
        case "genre-asc":
          return a.genre.localeCompare(b.genre, "ru");
        default:
          return new Date(b.date) - new Date(a.date); // date-desc
      }
    });

    // 4. Ищем, под каким индексом в этом отфильтрованном списке находится наш стих
    const currentIndex = filteredPoems.findIndex((p) => p.id === poemId);

    // Находим элементы кнопок на странице
    const poemNavigation = document.getElementById("poemNavigation");
    const prevBtn = document.getElementById("prevPoemBtn");
    const nextBtn = document.getElementById("nextPoemBtn");

    if (poemNavigation && prevBtn && nextBtn && currentIndex !== -1) {
      poemNavigation.hidden = false;

      // 5. Смотрим на предыдущий стих в списке (если он есть)
      if (currentIndex > 0) {
        const prevPoem = filteredPoems[currentIndex - 1];
        prevBtn.href = `poem.html?id=${prevPoem.id}&sort=${sortParam}&genre=${encodeURIComponent(genreParam)}`;
        prevBtn.style.display = "inline-block";
      } else {
        prevBtn.style.display = "none"; // Прячем, если это первый в списке
      }

      // 6. Смотрим на следующий стих в списке (если он есть)
      if (currentIndex < filteredPoems.length - 1) {
        const nextPoem = filteredPoems[currentIndex + 1];
        nextBtn.href = `poem.html?id=${nextPoem.id}&sort=${sortParam}&genre=${encodeURIComponent(genreParam)}`;
        nextBtn.style.display = "inline-block";
      } else {
        nextBtn.style.display = "none"; // Прячем, если это последний в списке
      }
    }

    // --- КНОПКА "ПОДЕЛИТЬСЯ" ---
    const shareBtn = document.getElementById("shareBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        try {
          // Копируем текущий URL из адресной строки
          await navigator.clipboard.writeText(window.location.href);

          // Меняем текст кнопки, чтобы показать, что всё сработало
          const originalText = shareBtn.textContent;
          shareBtn.textContent = "✅ Скопировано!";
          shareBtn.style.color = "green"; // Временно делаем текст зеленым

          // Через 2 секунды возвращаем всё как было
          setTimeout(() => {
            shareBtn.textContent = originalText;
            shareBtn.style.color = "";
          }, 2000);
        } catch (err) {
          // Если браузер не разрешил скопировать (например, старая версия)
          console.error("Ошибка при копировании: ", err);
          alert(
            "Не удалось скопировать ссылку. Вы можете скопировать её из адресной строки браузера.",
          );
        }
      });
    }

    // --- КНОПКИ СОЦСЕТЕЙ (ВК и MAX) ---
    const socialLinks = document.getElementById("socialLinks");
    const linkVkBtn = document.getElementById("linkVkBtn");
    const linkMaxBtn = document.getElementById("linkMaxBtn");

    if (socialLinks && linkVkBtn && linkMaxBtn) {
      let hasLinks = false; // Флаг: есть ли хоть одна ссылка

      // Проверяем ссылку на ВК
      if (poem.linkVk) {
        linkVkBtn.href = poem.linkVk;
        linkVkBtn.style.display = "inline-block";
        hasLinks = true;
      } else {
        linkVkBtn.style.display = "none"; // Прячем, если ссылки нет
      }

      // Проверяем ссылку на MAX
      if (poem.linkMax) {
        linkMaxBtn.href = poem.linkMax;
        linkMaxBtn.style.display = "inline-block";
        hasLinks = true;
      } else {
        linkMaxBtn.style.display = "none"; // Прячем, если ссылки нет
      }

      // Если есть хоть одна ссылка — показываем весь блок
      if (hasLinks) {
        socialLinks.hidden = false;
      }
    }
  } catch (error) {
    console.error(error);
    poemContainer.innerHTML =
      "<h1>Ошибка</h1><p>Не удалось загрузить стихотворение.</p>";
  }
}
