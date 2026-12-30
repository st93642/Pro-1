import { DemoLocale, ruPlural } from "./i18n";

const EXACT_RU: Record<string, string> = {
  "The ISBN is too long.": "ISBN слишком длинный.",
  "The ISBN must be 13 digits.": "ISBN должен состоять из 13 цифр.",
  "The book title is too long.": "Название книги слишком длинное.",
  "The reader code is too long.": "Код читателя слишком длинный.",
  "The reader surname is too long.": "Фамилия читателя слишком длинная.",
  "The reader name is too long.": "Имя читателя слишком длинное.",
  "Year is not a whole number.": "Год должен быть целым числом.",
  "Price is not a valid price.": "Некорректная цена.",
  "Choose a genre.": "Выберите жанр.",
  "The book genre is invalid.": "Недопустимый жанр книги.",
  "Cannot delete a book that is currently borrowed.":
    "Нельзя удалить книгу, которая сейчас выдана.",
  "Cannot delete the shown books because at least one is borrowed.":
    "Нельзя удалить показанные книги: хотя бы одна из них выдана.",
  "Cannot delete the matching books because at least one is borrowed.":
    "Нельзя удалить найденные книги: хотя бы одна из них выдана.",
  "That ISBN already exists.": "Книга с таким ISBN уже есть.",
  "The book was not found.": "Книга не найдена.",
  "The reader was not found.": "Читатель не найден.",
  "Enter at least one bound of the range.": "Укажите хотя бы одну границу диапазона.",
  "Enter the value that selects the records.":
    "Введите значение, по которому выбираются записи.",
  "A reader without a borrowed book must not have loan dates.":
    "У читателя без выданной книги не должно быть дат выдачи.",
  "The date borrowed is not a valid date.": "Некорректная дата выдачи.",
  "The return date is not a valid date.": "Некорректная дата возврата.",
  "The return date must not be before the date borrowed.":
    "Дата возврата не должна быть раньше даты выдачи.",
  "The borrowed book does not exist.": "Выданной книги нет в каталоге.",
  "That book is already borrowed by another reader.":
    "Эта книга уже выдана другому читателю.",
  "That reader code already exists.": "Читатель с таким кодом уже есть.",
  "Year from is not a whole number.": "Начальный год должен быть целым числом.",
  "Year to is not a whole number.": "Конечный год должен быть целым числом.",
  "Price from is not a valid price.": "Некорректная начальная цена.",
  "Price to is not a valid price.": "Некорректная конечная цена.",
  "Enter a valid date as DD.MM.YYYY.": "Введите дату в формате DD.MM.YYYY.",
  "The from value must not be after the to value.":
    "Начальное значение не должно быть больше конечного.",
  "A text field is not terminated.": "Текстовое поле не завершено нулевым байтом.",
  "Browser storage is unavailable.": "Хранилище браузера недоступно.",
  "Could not write to browser localStorage.":
    "Не удалось записать данные в хранилище браузера.",
  "Failed to load binary dataset.": "Не удалось загрузить двоичный набор данных.",
  "Could not reach dataset API route.": "Не удалось связаться с сервером наборов данных.",
  "Could not read selected binary files.": "Не удалось прочитать выбранные файлы.",
  "Loading dataset...": "Загрузка набора данных...",
  "Change applied. Press Save to write to browser storage.":
    "Изменение применено. Нажмите «Сохранить», чтобы записать данные в браузер.",
  "Exported books.bin and readers.bin (C++ Project-1 binary format).":
    "Экспортированы books.bin и readers.bin (двоичный формат C++ Project-1).",
};

const FIELD_RU: Record<string, [string, string]> = {
  "book title": ["Название книги", "о"],
  "reader code": ["Код читателя", ""],
  "reader surname": ["Фамилия читателя", "а"],
  "reader name": ["Имя читателя", "о"],
};

type Rule = [RegExp, (...m: string[]) => string];

function fieldMessage(field: string, empty: boolean): string {
  const f = FIELD_RU[field];
  if (!f) return field;
  if (!empty) return f[0] + " слишком длинн" + f[1] + ".";
  const verb = f[1] === "а" ? "должна" : f[1] === "" ? "должен" : "должно";
  return f[0] + " не " + verb + " быть пуст" + f[1] + ".";
}

function books(n: string): string {
  return n + " " + ruPlural(+n, "книга", "книги", "книг");
}

function readers(n: string): string {
  return n + " " + ruPlural(+n, "читатель", "читателя", "читателей");
}

const RULES: Rule[] = [
  [/^The (.+) is too long\.$/, (_, f) => fieldMessage(f, false)],
  [/^The (.+) must not be empty\.$/, (_, f) => fieldMessage(f, true)],
  [/^The publication year must be from (\d+) to (\d+)\.$/, (_, a, b) =>
    "Год издания должен быть от " + a + " до " + b + "."],
  [/^The price must be from 0\.00 to ([\d.]+)\.$/, (_, a) =>
    "Цена должна быть от 0.00 до " + a + "."],
  [/^The book list is full \((\d+) books\)\.$/, (_, n) => "Список книг заполнен (" + n + ")."],
  [/^The reader list is full \((\d+) readers\)\.$/, (_, n) =>
    "Список читателей заполнен (" + n + ")."],
  [/^The file is too short: (.+)\.$/, (_, f) => "Файл слишком короткий: " + f + "."],
  [/^The file header is invalid: (.+)\.$/, (_, f) => "Некорректный заголовок файла: " + f + "."],
  [/^The file length does not match the header: (.+)\.$/, (_, f) =>
    "Длина файла не совпадает с заголовком: " + f + "."],
  [/^The stored data failed validation\. (.+) record (\d+): (.+)$/, (_, f, n, rest) =>
    "Сохранённые данные не прошли проверку. " + f + ", запись " + n + ": " +
    translateCoreMessage(rest, "ru")],
  [/^Save failed\. (.*)$/, (_, rest) =>
    "Не удалось сохранить. " + translateCoreMessage(rest, "ru")],
  [/^Loaded (\d+) books? and (\d+) readers?( \(browser storage\))?\.$/, (_, b, r, c) =>
    "Загружено: " + books(b) + ", " + readers(r) +
    (c ? " (из хранилища браузера)" : "") + "."],
  [/^Reset to original \.bin: (\d+) books? and (\d+) readers?\.$/, (_, b, r) =>
    "Восстановлены исходные .bin: " + books(b) + ", " + readers(r) + "."],
  [/^Saved (\d+) books? and (\d+) readers?\.$/, (_, b, r) =>
    "Сохранено: " + books(b) + ", " + readers(r) + "."],
  [/^Imported (\d+) books? and (\d+) readers?\. Press Save to store in browser\.$/, (_, b, r) =>
    "Импортировано: " + books(b) + ", " + readers(r) + ". " +
    "Нажмите «Сохранить», чтобы записать данные в браузер."],
  [/^Showing (\d+) of (\d+) (books?|readers?)\.$/, (_, s, total, kind) =>
    kind.startsWith("book")
      ? "Показано книг: " + s + " из " + total + "."
      : "Показано читателей: " + s + " из " + total + "."],
  [/^Deleted (\d+) shown (books?|readers?)\.$/, (_, n, kind) =>
    kind.startsWith("book")
      ? "Удалено показанных книг: " + n + "."
      : "Удалено показанных читателей: " + n + "."],
  [/^Deleted (\d+) (books?|readers?)\.$/, (_, n, kind) =>
    kind.startsWith("book") ? "Удалено книг: " + n + "." : "Удалено читателей: " + n + "."],
  [/^Delete (\d+) shown (books?|readers?)\?$/, (_, n, kind) =>
    kind.startsWith("book")
      ? "Удалить показанные книги (" + n + ")?"
      : "Удалить показанных читателей (" + n + ")?"],
  [/^Delete ISBN (.+)\?$/, (_, isbn) => "Удалить книгу с ISBN " + isbn + "?"],
  [/^Delete reader (.+) and release their book\?$/, (_, code) =>
    "Удалить читателя " + code + " и освободить его книгу?"],
  [/^Delete reader (.+)\?$/, (_, code) => "Удалить читателя " + code + "?"],
];

export function translateCoreMessage(message: string, locale: DemoLocale): string {
  if (locale !== "ru" || !message) return message;
  const exact = EXACT_RU[message];
  if (exact) return exact;
  for (const [pattern, build] of RULES) {
    const m = pattern.exec(message);
    if (m) return build(...m);
  }
  return message;
}
