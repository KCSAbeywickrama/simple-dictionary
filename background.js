const MENU_ID = "explain-word";
const MAX_WORD_LENGTH = 48;
const RESULT_WINDOW_WIDTH = 420;
const RESULT_WINDOW_HEIGHT = 520;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Explain word",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== MENU_ID) {
    return;
  }

  const resultUrl = chrome.runtime.getURL(
    `result.html?word=${encodeURIComponent(normalizeSelection(info.selectionText || ""))}`
  );

  chrome.windows.create({
    url: resultUrl,
    type: "popup",
    width: RESULT_WINDOW_WIDTH,
    height: RESULT_WINDOW_HEIGHT,
    focused: true
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "lookup-word") {
    return false;
  }

  lookupWord(message.word)
    .then(sendResponse)
    .catch(() => {
      sendResponse({
        word: normalizeSelection(message.word || ""),
        error: "network_error"
      });
    });

  return true;
});

async function lookupWord(selection) {
  const word = normalizeSelection(selection);

  if (!isValidWord(word)) {
    return {
      word,
      error: "invalid_selection"
    };
  }

  const response = await fetch(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
  );

  if (response.status === 404) {
    return {
      word,
      error: "not_found"
    };
  }

  if (!response.ok) {
    return {
      word,
      error: "network_error"
    };
  }

  const entries = await response.json();
  return formatDictionaryResult(word, entries);
}

function normalizeSelection(selection) {
  return selection
    .trim()
    .replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")
    .toLowerCase();
}

function isValidWord(word) {
  return (
    word.length > 0 &&
    word.length <= MAX_WORD_LENGTH &&
    /^[a-z]+(?:[-'][a-z]+)?$/.test(word)
  );
}

function formatDictionaryResult(word, entries) {
  const entry = Array.isArray(entries) ? entries[0] : null;
  const meaning = entry?.meanings?.find((item) => item.definitions?.length);
  const definition = meaning?.definitions?.[0];
  const synonyms = [
    ...(definition?.synonyms || []),
    ...(meaning?.synonyms || [])
  ];

  if (!entry || !meaning || !definition?.definition) {
    return {
      word,
      error: "not_found"
    };
  }

  return {
    word: entry.word || word,
    phonetic: findPhonetic(entry),
    partOfSpeech: meaning.partOfSpeech,
    definition: definition.definition,
    example: definition.example,
    synonyms: uniqueValues(synonyms).slice(0, 6)
  };
}

function findPhonetic(entry) {
  if (entry.phonetic) {
    return entry.phonetic;
  }

  const phonetic = entry.phonetics?.find((item) => item.text);
  return phonetic?.text;
}

function uniqueValues(values) {
  return [...new Set(values.filter(Boolean))];
}
