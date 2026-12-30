import {
  BookDeleteKey,
  BookSortKey,
  DatasetId,
  ReaderDeleteKey,
  ReaderSortKey,
} from "./types";

export type DemoLocale = "en" | "ru";

export function ruPlural(n: number, one: string, few: string, many: string): string {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
}

export interface DemoStrings {
  backToPresentation: string;
  menusLabel: string;
  scrollHint: string;
  appTitle: string;
  menus: {
    file: string;
    books: string;
    readers: string;
    dataset: string;
  };
  fileMenu: {
    saveToBrowser: string;
    importBin: string;
    exportBin: string;
    resetOriginal: string;
    switchToLight: string;
    switchToDark: string;
    switchLanguage: string;
  };
  common: {
    showAll: string;
    add: string;
    edit: string;
    editSelected: string;
    editSelectedReader: string;
    delete: string;
    deleteSelected: string;
    deleteSelectedReader: string;
    deleteShown: (count: number) => string;
    shown: string;
    deleteBy: string;
    sort: string;
    saveChanges: string;
    saved: string;
    unsavedChanges: string;
    cancel: string;
    apply: string;
    discard: string;
    save: string;
    from: string;
    to: string;
    none: string;
    onLoan: string;
    currentlyBorrowedBy: (holder: string) => string;
    closeDialog: string;
  };
  datasets: Record<DatasetId, { label: string; detail: string }>;
  datasetFull: Record<DatasetId, string>;
  genres: readonly string[];
  unknownGenre: string;
  guard: {
    switchDataset: (dataset: string) => string;
    reset: (dataset: string) => string;
    importBin: string;
  };
  bookDeleteBy: Record<BookDeleteKey, string>;
  bookDeleteCaption: Record<BookDeleteKey, string>;
  bookSort: Record<BookSortKey, string>;
  readerDeleteBy: Record<ReaderDeleteKey, string>;
  readerDeleteCaption: Record<ReaderDeleteKey, string>;
  readerSort: Record<ReaderSortKey, string>;
  booksPane: {
    heading: string;
    showingOf: (shown: number, total: number) => string;
    filterByTitle: string;
    filterByYear: string;
    filterByPrice: string;
    placeholderTitle: string;
    placeholderYearFrom: string;
    placeholderYearTo: string;
    placeholderPriceFrom: string;
    placeholderPriceTo: string;
    emptyCatalogTitle: string;
    emptyCatalogBody: string;
    emptyFilterTitle: string;
    emptyFilterBody: string;
    addFirst: string;
    showAllBooks: string;
    colIsbn: string;
    colTitle: string;
    colYear: string;
    colPrice: string;
    colGenre: string;
  };
  readersPane: {
    heading: string;
    showingOf: (shown: number, total: number) => string;
    activeLoans: (count: number) => string;
    filterBySurname: string;
    filterByName: string;
    filterByBorrowed: string;
    placeholderSurname: string;
    placeholderName: string;
    placeholderDateFrom: string;
    placeholderDateTo: string;
    emptyCatalogTitle: string;
    emptyCatalogBody: string;
    emptyFilterTitle: string;
    emptyFilterBody: string;
    addFirst: string;
    showAllReaders: string;
    colCode: string;
    colSurname: string;
    colName: string;
    colBook: string;
    colBorrowed: string;
    colReturn: string;
  };
  statsBar: {
    books: string;
    totalValue: string;
    avgPrice: string;
    emptyLibrary: string;
    loans: string;
    loanValue: string;
    noLoans: string;
  };
  dialogs: {
    addBook: string;
    editBook: string;
    isbnPlaceholder: string;
    titlePlaceholder: string;
    yearPlaceholder: (min: number, max: number) => string;
    pricePlaceholder: string;
    priceLabel: string;
    chooseGenre: string;
    addReader: string;
    editReader: string;
    codePlaceholder: string;
    surnamePlaceholder: string;
    namePlaceholder: string;
    bookIsbnLabel: string;
    bookIsbnPlaceholder: string;
    dateBorrowedLabel: string;
    returnDateLabel: string;
    deleteBookTitle: string;
    deleteReaderTitle: string;
    deleteShownTitle: string;
    deleteBooksByTitle: (caption: string) => string;
    deleteReadersByTitle: (caption: string) => string;
    enterDeleteBooksBy: (caption: string) => string;
    enterDeleteReadersBy: (caption: string) => string;
    booksMatchCount: (count: number) => string;
    readersMatchCount: (count: number) => string;
    startYear: string;
    endYear: string;
    minEur: string;
    maxEur: string;
    isbn13Placeholder: string;
    partOfTitlePlaceholder: string;
    readerCodePlaceholder: string;
    partOfFieldPlaceholder: (caption: string) => string;
    unsavedTitle: string;
    importTitle: string;
    importDescPrefix: string;
    importDescMid: string;
    importDescSuffix: string;
    importButton: string;
    importingButton: string;
    selectBothBinsError: string;
    cppErrorHint: string;
  };
}

export const DEMO_STRINGS: Record<DemoLocale, DemoStrings> = {
  en: {
    backToPresentation: "Presentation",
    appTitle: "Library Manager",
    menusLabel: "Workspace menus",
    scrollHint: "Scroll the table sideways to see all columns.",
    menus: {
      file: "File",
      books: "Books",
      readers: "Readers",
      dataset: "Dataset",
    },
    fileMenu: {
      saveToBrowser: "Save to browser",
      importBin: "Import .bin files...",
      exportBin: "Export .bin files",
      resetOriginal: "Reset to original .bin",
      switchToLight: "Switch to light mode",
      switchToDark: "Switch to dark mode",
      switchLanguage: "Language: Русский (RU)",
    },
    common: {
      showAll: "Show all",
      add: "Add",
      edit: "Edit",
      editSelected: "Edit selected",
      editSelectedReader: "Edit selected",
      delete: "Delete",
      deleteSelected: "Delete selected",
      deleteSelectedReader: "Delete selected",
      deleteShown: (n) => `Delete shown (${n})`,
      shown: "Shown",
      deleteBy: "Delete by",
      sort: "Sort",
      saveChanges: "Save changes",
      saved: "Saved",
      unsavedChanges: "Unsaved changes",
      cancel: "Cancel",
      apply: "Apply",
      discard: "Discard",
      save: "Save",
      from: "From",
      to: "To",
      none: "none",
      onLoan: "· On loan",
      currentlyBorrowedBy: (h) => `Currently borrowed by ${h}`,
      closeDialog: "Close dialog",
    },
    datasets: {
      demo: { label: "Demo", detail: "5 books · 3 readers" },
      large: { label: "Large", detail: "990 books · 120 readers" },
      empty: { label: "Empty", detail: "0 records" },
    },
    datasetFull: {
      demo: "Demo dataset",
      large: "Large dataset",
      empty: "Empty library",
    },
    genres: ["Fantasy", "Science fiction", "Crime and mystery", "Thriller", "Horror", "Romance",
      "Historical fiction", "Classic literature", "Poetry", "Drama", "Children", "Young adult",
      "Biography", "History", "Popular science", "Philosophy", "Psychology", "Computing",
      "Travel", "Cooking"],
    unknownGenre: "Unknown",
    guard: {
      switchDataset: (d) => "Save changes to " + d + " before switching datasets?",
      reset: (d) => "Save changes before resetting " + d + " to the original .bin files?",
      importBin: "Save changes before importing external .bin files?",
    },
    bookDeleteBy: {
      isbn: "By ISBN",
      title: "By title",
      year: "By year range",
      price: "By price range",
    },
    bookDeleteCaption: {
      isbn: "ISBN",
      title: "title",
      year: "year range",
      price: "price range",
    },
    bookSort: {
      title: "Title",
      year: "Year",
      price: "Price",
    },
    readerDeleteBy: {
      code: "By code",
      surname: "By surname",
      name: "By name",
      borrowed: "By borrowed range",
    },
    readerDeleteCaption: {
      code: "code",
      surname: "surname",
      name: "name",
      borrowed: "borrowed range",
    },
    readerSort: {
      surname: "Surname",
      name: "Name",
      borrowed: "Borrowed",
    },
    booksPane: {
      heading: "Books",
      showingOf: (s, t) => `Showing ${s} of ${t}`,
      filterByTitle: "Title",
      filterByYear: "Year",
      filterByPrice: "Price",
      placeholderTitle: "Type to filter by title",
      placeholderYearFrom: "From year",
      placeholderYearTo: "To year",
      placeholderPriceFrom: "From EUR",
      placeholderPriceTo: "To EUR",
      emptyCatalogTitle: "No books yet.",
      emptyCatalogBody: "Add a book record or switch datasets to populate the library catalog.",
      emptyFilterTitle: "No books match the filter.",
      emptyFilterBody: "Adjust your filter criteria or clear the filter to view all stored books.",
      addFirst: "Add first book",
      showAllBooks: "Show all books",
      colIsbn: "ISBN",
      colTitle: "Title",
      colYear: "Year",
      colPrice: "Price",
      colGenre: "Genre",
    },
    readersPane: {
      heading: "Readers",
      showingOf: (s, t) => `Showing ${s} of ${t}`,
      activeLoans: (n) => (n === 1 ? "active loan" : "active loans"),
      filterBySurname: "Surname",
      filterByName: "Name",
      filterByBorrowed: "Borrowed",
      placeholderSurname: "Type to filter by surname",
      placeholderName: "Type to filter by name",
      placeholderDateFrom: "From DD.MM.YYYY",
      placeholderDateTo: "To DD.MM.YYYY",
      emptyCatalogTitle: "No readers yet.",
      emptyCatalogBody: "Add a reader record to track library members and active book loans.",
      emptyFilterTitle: "No readers match the filter.",
      emptyFilterBody: "Adjust your filter criteria or clear the filter to view all readers.",
      addFirst: "Add first reader",
      showAllReaders: "Show all readers",
      colCode: "Code",
      colSurname: "Surname",
      colName: "Name",
      colBook: "Book",
      colBorrowed: "Borrowed",
      colReturn: "Return",
    },
    statsBar: {
      books: "Books: ",
      totalValue: "Total value: ",
      avgPrice: "Avg price: ",
      emptyLibrary: "none (empty library)",
      loans: "Loans: ",
      loanValue: "Loan value: ",
      noLoans: "none (no loans)",
    },
    dialogs: {
      addBook: "Add book",
      editBook: "Edit book",
      isbnPlaceholder: "13 digits (e.g. 9780132350884)",
      titlePlaceholder: "Book title",
      yearPlaceholder: (min, max) => `${min} to ${max}`,
      pricePlaceholder: "0.00 to 9999.99",
      priceLabel: "Price (EUR)",
      chooseGenre: "Choose a genre...",
      addReader: "Add reader",
      editReader: "Edit reader",
      codePlaceholder: "1 to 7 characters (e.g. R001)",
      surnamePlaceholder: "Surname",
      namePlaceholder: "Name",
      bookIsbnLabel: "Book ISBN",
      bookIsbnPlaceholder: "Leave empty for no loan",
      dateBorrowedLabel: "Date borrowed",
      returnDateLabel: "Return date",
      deleteBookTitle: "Delete book",
      deleteReaderTitle: "Delete reader",
      deleteShownTitle: "Delete shown",
      deleteBooksByTitle: (c) => `Delete books by ${c}`,
      deleteReadersByTitle: (c) => `Delete readers by ${c}`,
      enterDeleteBooksBy: (c) => `Enter the ${c} to delete by.`,
      enterDeleteReadersBy: (c) => `Enter the ${c} to delete by.`,
      booksMatchCount: (n) => (n === 1 ? "1 book matches." : `${n} books match.`),
      readersMatchCount: (n) => (n === 1 ? "1 reader matches." : `${n} readers match.`),
      startYear: "Start year",
      endYear: "End year",
      minEur: "Min EUR",
      maxEur: "Max EUR",
      isbn13Placeholder: "13-digit ISBN",
      partOfTitlePlaceholder: "Part of title",
      readerCodePlaceholder: "Reader code",
      partOfFieldPlaceholder: (c) => `Part of ${c}`,
      unsavedTitle: "Unsaved changes",
      importTitle: "Import binary dataset (.bin)",
      importDescPrefix: "Load a pair of Project-1 little-endian binary files (148-byte",
      importDescMid: "and 128-byte",
      importDescSuffix: ") into the current workspace.",
      importButton: "Import files",
      importingButton: "Importing...",
      selectBothBinsError: "Select both books.bin and readers.bin to import.",
      cppErrorHint: "",
    },
  },
  ru: {
    backToPresentation: "Презентация",
    appTitle: "Библиотека (Демо)",
    menusLabel: "Меню рабочей области",
    scrollHint: "Прокрутите таблицу вбок, чтобы увидеть все столбцы.",
    menus: {
      file: "Файл",
      books: "Книги",
      readers: "Читатели",
      dataset: "Набор данных",
    },
    fileMenu: {
      saveToBrowser: "Сохранить в браузер",
      importBin: "Импорт .bin файлов...",
      exportBin: "Экспорт .bin файлов",
      resetOriginal: "Сбросить к исходным .bin",
      switchToLight: "Светлая тема",
      switchToDark: "Тёмная тема",
      switchLanguage: "Язык: English (EN)",
    },
    common: {
      showAll: "Показать все",
      add: "Добавить",
      edit: "Изменить",
      editSelected: "Изменить выбранную",
      editSelectedReader: "Изменить выбранного",
      delete: "Удалить",
      deleteSelected: "Удалить выбранную",
      deleteSelectedReader: "Удалить выбранного",
      deleteShown: (n) => `Удалить показанные (${n})`,
      shown: "Показано",
      deleteBy: "Удалить по",
      sort: "Сортировка",
      saveChanges: "Сохранить",
      saved: "Сохранено",
      unsavedChanges: "Есть несохранённые изменения",
      cancel: "Отмена",
      apply: "Применить",
      discard: "Не сохранять",
      save: "Сохранить",
      from: "От",
      to: "До",
      none: "нет",
      onLoan: "· Выдана",
      currentlyBorrowedBy: (h) => `Выдана читателю: ${h}`,
      closeDialog: "Закрыть окно",
    },
    datasets: {
      demo: { label: "Демо", detail: "5 книг · 3 читателя" },
      large: { label: "Большой", detail: "990 книг · 120 читателей" },
      empty: { label: "Пустой", detail: "0 записей" },
    },
    datasetFull: {
      demo: "Демо",
      large: "Большой",
      empty: "Пустой",
    },
    genres: ["Фэнтези", "Научная фантастика", "Детектив", "Триллер", "Ужасы", "Мелодрама",
      "Исторический роман", "Классика", "Поэзия", "Драма", "Детская литература",
      "Подростковая литература", "Биография", "История", "Научно-популярная литература",
      "Философия", "Психология", "Компьютеры", "Путешествия", "Кулинария"],
    unknownGenre: "Неизвестно",
    guard: {
      switchDataset: (d) => "Сохранить изменения в наборе «" + d + "» перед переключением?",
      reset: (d) => "Сохранить изменения перед сбросом набора «" + d + "» к исходным .bin?",
      importBin: "Сохранить изменения перед импортом внешних файлов .bin?",
    },
    bookDeleteBy: {
      isbn: "По ISBN",
      title: "По названию",
      year: "По диапазону лет",
      price: "По диапазону цен",
    },
    bookDeleteCaption: {
      isbn: "ISBN",
      title: "названию",
      year: "диапазону лет",
      price: "диапазону цен",
    },
    bookSort: {
      title: "Название",
      year: "Год",
      price: "Цена",
    },
    readerDeleteBy: {
      code: "По коду",
      surname: "По фамилии",
      name: "По имени",
      borrowed: "По дате выдачи",
    },
    readerDeleteCaption: {
      code: "коду",
      surname: "фамилии",
      name: "имени",
      borrowed: "дате выдачи",
    },
    readerSort: {
      surname: "Фамилия",
      name: "Имя",
      borrowed: "Дата выдачи",
    },
    booksPane: {
      heading: "Книги",
      showingOf: (s, t) => `Показано ${s} из ${t}`,
      filterByTitle: "Название",
      filterByYear: "Год",
      filterByPrice: "Цена",
      placeholderTitle: "Фильтр по названию…",
      placeholderYearFrom: "Год от",
      placeholderYearTo: "Год до",
      placeholderPriceFrom: "Цена от EUR",
      placeholderPriceTo: "Цена до EUR",
      emptyCatalogTitle: "Книг пока нет.",
      emptyCatalogBody: "Добавьте запись о книге или переключите набор данных.",
      emptyFilterTitle: "Ни одна книга не подходит под фильтр.",
      emptyFilterBody: "Измените критерии или нажмите «Показать все».",
      addFirst: "Добавить первую книгу",
      showAllBooks: "Показать все книги",
      colIsbn: "ISBN",
      colTitle: "Название",
      colYear: "Год",
      colPrice: "Цена",
      colGenre: "Жанр",
    },
    readersPane: {
      heading: "Читатели",
      showingOf: (s, t) => `Показано ${s} из ${t}`,
      activeLoans: (n) => ruPlural(n, "выдача", "выдачи", "выдач"),
      filterBySurname: "Фамилия",
      filterByName: "Имя",
      filterByBorrowed: "Выдача",
      placeholderSurname: "Фильтр по фамилии…",
      placeholderName: "Фильтр по имени…",
      placeholderDateFrom: "От DD.MM.YYYY",
      placeholderDateTo: "До DD.MM.YYYY",
      emptyCatalogTitle: "Читателей пока нет.",
      emptyCatalogBody: "Добавьте читателя для учёта выдач книг.",
      emptyFilterTitle: "Ни один читатель не подходит под фильтр.",
      emptyFilterBody: "Измените критерии или нажмите «Показать все».",
      addFirst: "Добавить первого читателя",
      showAllReaders: "Показать всех читателей",
      colCode: "Код",
      colSurname: "Фамилия",
      colName: "Имя",
      colBook: "Книга",
      colBorrowed: "Выдана",
      colReturn: "Возврат",
    },
    statsBar: {
      books: "Книг: ",
      totalValue: "Сумма: ",
      avgPrice: "Средняя: ",
      emptyLibrary: "нет (каталог пуст)",
      loans: "Выдач: ",
      loanValue: "Сумма выдач: ",
      noLoans: "нет (выдач нет)",
    },
    dialogs: {
      addBook: "Добавить книгу",
      editBook: "Редактировать книгу",
      isbnPlaceholder: "13 цифр (напр. 9780132350884)",
      titlePlaceholder: "Название книги",
      yearPlaceholder: (min, max) => `от ${min} до ${max}`,
      pricePlaceholder: "от 0.00 до 9999.99",
      priceLabel: "Цена (EUR)",
      chooseGenre: "Выберите жанр…",
      addReader: "Добавить читателя",
      editReader: "Редактировать читателя",
      codePlaceholder: "От 1 до 7 символов (напр. R001)",
      surnamePlaceholder: "Фамилия",
      namePlaceholder: "Имя",
      bookIsbnLabel: "ISBN книги",
      bookIsbnPlaceholder: "Оставьте пустым, если без выдачи",
      dateBorrowedLabel: "Дата выдачи",
      returnDateLabel: "Дата возврата",
      deleteBookTitle: "Удалить книгу",
      deleteReaderTitle: "Удалить читателя",
      deleteShownTitle: "Удалить показанные",
      deleteBooksByTitle: (c) => `Удалить книги по ${c}`,
      deleteReadersByTitle: (c) => `Удалить читателей по ${c}`,
      enterDeleteBooksBy: (c) => `Введите значение (${c}) для удаления.`,
      enterDeleteReadersBy: (c) => `Введите значение (${c}) для удаления.`,
      booksMatchCount: (n) => `Найдено книг: ${n}.`,
      readersMatchCount: (n) => `Найдено читателей: ${n}.`,
      startYear: "Начальный год",
      endYear: "Конечный год",
      minEur: "Мин. EUR",
      maxEur: "Макс. EUR",
      isbn13Placeholder: "13-значный ISBN",
      partOfTitlePlaceholder: "Фрагмент названия",
      readerCodePlaceholder: "Код читателя",
      partOfFieldPlaceholder: (c) => `Фрагмент (${c})`,
      unsavedTitle: "Несохранённые изменения",
      importTitle: "Импорт бинарных файлов (.bin)",
      importDescPrefix: "Загрузите пару двоичных файлов формата Project-1 (148-байтный",
      importDescMid: "и 128-байтный",
      importDescSuffix: ") в текущую сессию.",
      importButton: "Импортировать",
      importingButton: "Импорт…",
      selectBothBinsError: "Выберите оба файла: books.bin и readers.bin.",
      cppErrorHint: "Оригинальное сообщение ядра C++:",
    },
  },
};
