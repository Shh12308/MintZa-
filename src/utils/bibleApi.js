// src/utils/bibleApi.js

const BIBLE_API = "https://bible-api.com";

// Book data with chapter counts
export const BIBLE_BOOKS = [
  { name: "Genesis", abbr: "Gen", chapters: 50, testament: "OT" },
  { name: "Exodus", abbr: "Exod", chapters: 40, testament: "OT" },
  { name: "Leviticus", abbr: "Lev", chapters: 27, testament: "OT" },
  { name: "Numbers", abbr: "Num", chapters: 36, testament: "OT" },
  { name: "Deuteronomy", abbr: "Deut", chapters: 34, testament: "OT" },
  { name: "Joshua", abbr: "Josh", chapters: 24, testament: "OT" },
  { name: "Judges", abbr: "Judg", chapters: 21, testament: "OT" },
  { name: "Ruth", abbr: "Ruth", chapters: 4, testament: "OT" },
  { name: "1 Samuel", abbr: "1Sam", chapters: 31, testament: "OT" },
  { name: "2 Samuel", abbr: "2Sam", chapters: 24, testament: "OT" },
  { name: "1 Kings", abbr: "1Kgs", chapters: 22, testament: "OT" },
  { name: "2 Kings", abbr: "2Kgs", chapters: 25, testament: "OT" },
  { name: "1 Chronicles", abbr: "1Chr", chapters: 29, testament: "OT" },
  { name: "2 Chronicles", abbr: "2Chr", chapters: 36, testament: "OT" },
  { name: "Ezra", abbr: "Ezra", chapters: 10, testament: "OT" },
  { name: "Nehemiah", abbr: "Neh", chapters: 13, testament: "OT" },
  { name: "Esther", abbr: "Esth", chapters: 10, testament: "OT" },
  { name: "Job", abbr: "Job", chapters: 42, testament: "OT" },
  { name: "Psalms", abbr: "Ps", chapters: 150, testament: "OT" },
  { name: "Proverbs", abbr: "Prov", chapters: 31, testament: "OT" },
  { name: "Ecclesiastes", abbr: "Eccl", chapters: 12, testament: "OT" },
  { name: "Song of Solomon", abbr: "Song", chapters: 8, testament: "OT" },
  { name: "Isaiah", abbr: "Isa", chapters: 66, testament: "OT" },
  { name: "Jeremiah", abbr: "Jer", chapters: 52, testament: "OT" },
  { name: "Lamentations", abbr: "Lam", chapters: 5, testament: "OT" },
  { name: "Ezekiel", abbr: "Ezek", chapters: 48, testament: "OT" },
  { name: "Daniel", abbr: "Dan", chapters: 12, testament: "OT" },
  { name: "Hosea", abbr: "Hos", chapters: 14, testament: "OT" },
  { name: "Joel", abbr: "Joel", chapters: 3, testament: "OT" },
  { name: "Amos", abbr: "Amos", chapters: 9, testament: "OT" },
  { name: "Obadiah", abbr: "Obad", chapters: 1, testament: "OT" },
  { name: "Jonah", abbr: "Jonah", chapters: 4, testament: "OT" },
  { name: "Micah", abbr: "Mic", chapters: 7, testament: "OT" },
  { name: "Nahum", abbr: "Nah", chapters: 3, testament: "OT" },
  { name: "Habakkuk", abbr: "Hab", chapters: 3, testament: "OT" },
  { name: "Zephaniah", abbr: "Zeph", chapters: 3, testament: "OT" },
  { name: "Haggai", abbr: "Hag", chapters: 2, testament: "OT" },
  { name: "Zechariah", abbr: "Zech", chapters: 14, testament: "OT" },
  { name: "Malachi", abbr: "Mal", chapters: 4, testament: "OT" },
  { name: "Matthew", abbr: "Matt", chapters: 28, testament: "NT" },
  { name: "Mark", abbr: "Mark", chapters: 16, testament: "NT" },
  { name: "Luke", abbr: "Luke", chapters: 24, testament: "NT" },
  { name: "John", abbr: "John", chapters: 21, testament: "NT" },
  { name: "Acts", abbr: "Acts", chapters: 28, testament: "NT" },
  { name: "Romans", abbr: "Rom", chapters: 16, testament: "NT" },
  { name: "1 Corinthians", abbr: "1Cor", chapters: 16, testament: "NT" },
  { name: "2 Corinthians", abbr: "2Cor", chapters: 13, testament: "NT" },
  { name: "Galatians", abbr: "Gal", chapters: 6, testament: "NT" },
  { name: "Ephesians", abbr: "Eph", chapters: 6, testament: "NT" },
  { name: "Philippians", abbr: "Phil", chapters: 4, testament: "NT" },
  { name: "Colossians", abbr: "Col", chapters: 4, testament: "NT" },
  { name: "1 Thessalonians", abbr: "1Thess", chapters: 5, testament: "NT" },
  { name: "2 Thessalonians", abbr: "2Thess", chapters: 3, testament: "NT" },
  { name: "1 Timothy", abbr: "1Tim", chapters: 6, testament: "NT" },
  { name: "2 Timothy", abbr: "2Tim", chapters: 4, testament: "NT" },
  { name: "Titus", abbr: "Titus", chapters: 3, testament: "NT" },
  { name: "Philemon", abbr: "Phlm", chapters: 1, testament: "NT" },
  { name: "Hebrews", abbr: "Heb", chapters: 13, testament: "NT" },
  { name: "James", abbr: "Jas", chapters: 5, testament: "NT" },
  { name: "1 Peter", abbr: "1Pet", chapters: 5, testament: "NT" },
  { name: "2 Peter", abbr: "2Pet", chapters: 3, testament: "NT" },
  { name: "1 John", abbr: "1John", chapters: 5, testament: "NT" },
  { name: "2 John", abbr: "2John", chapters: 1, testament: "NT" },
  { name: "3 John", abbr: "3John", chapters: 1, testament: "NT" },
  { name: "Jude", abbr: "Jude", chapters: 1, testament: "NT" },
  { name: "Revelation", abbr: "Rev", chapters: 22, testament: "NT" },
];

export const TRANSLATIONS = [
  { id: "kjv", name: "King James Version" },
  { id: "rsv", name: "Revised Standard Version" },
  { id: "web", name: "World English Bible" },
  { id: "bbe", name: "Bible in Basic English" },
  { id: "darby", name: "Darby Translation" },
];

// Fetch a chapter
export async function fetchChapter(bookName, chapter, translation = "kjv") {
  const response = await fetch(
    `${BIBLE_API}/${bookName}+${chapter}?translation=${translation}`
  );
  
  if (!response.ok) {
    throw new Error(`Failed to fetch ${bookName} ${chapter}`);
  }
  
  return response.json();
}

// Fetch specific verses
export async function fetchVerses(bookName, chapter, fromVerse, toVerse, translation = "kjv") {
  const response = await fetch(
    `${BIBLE_API}/${bookName}+${chapter}:${fromVerse}-${toVerse}?translation=${translation}`
  );
  
  if (!response.ok) {
    throw new Error("Failed to fetch verses");
  }
  
  return response.json();
}

// Search the Bible
export async function searchBible(query, translation = "kjv") {
  const response = await fetch(
    `${BIBLE_API}/?search=${encodeURIComponent(query)}&translation=${translation}`
  );
  
  if (!response.ok) {
    throw new Error("Search failed");
  }
  
  return response.json();
}

// Get random verse
export async function getRandomVerse(translation = "kjv") {
  const books = ["Psalms", "Proverbs", "Isaiah", "Matthew", "John", "Romans", "Philippians"];
  const book = books[Math.floor(Math.random() * books.length)];
  const bookData = BIBLE_BOOKS.find((b) => b.name === book);
  const chapter = Math.floor(Math.random() * Math.min(bookData.chapters, 10)) + 1;
  
  const response = await fetch(
    `${BIBLE_API}/${book}+${chapter}?translation=${translation}`
  );
  
  if (!response.ok) return null;
  
  const data = await response.json();
  if (data.verses && data.verses.length > 0) {
    const verse = data.verses[Math.floor(Math.random() * data.verses.length)];
    return verse;
  }
  return null;
}

// Verse of the day (deterministic based on date)
export async function getVerseOfDay(translation = "kjv") {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24)
  );
  
  // Cycle through popular chapters
  const popularChapters = [
    "Psalms+23", "Psalms+91", "Psalms+121", "Proverbs+3", "Isaiah+40",
    "Isaiah+41", "Jeremiah+29", "Matthew+5", "Matthew+6", "John+3",
    "John+14", "John+15", "Romans+8", "Romans+12", "1+Corinthians+13",
    "Philippians+4", "Colossians+3", "Hebrews+11", "James+1", "Revelation+21",
  ];
  
  const chapterRef = popularChapters[dayOfYear % popularChapters.length];
  const response = await fetch(
    `${BIBLE_API}/${chapterRef}?translation=${translation}`
  );
  
  if (!response.ok) return null;
  
  const data = await response.json();
  if (data.verses && data.verses.length > 0) {
    const verseIndex = dayOfYear % data.verses.length;
    return data.verses[verseIndex];
  }
  return null;
}
