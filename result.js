const MAX_WORD_LENGTH = 48;
const params = new URLSearchParams(window.location.search);
const selectedWord = params.get("word") || "";

const elements = {
  word: document.querySelector("#word"),
  phonetic: document.querySelector("#phonetic"),
  status: document.querySelector("#status"),
  result: document.querySelector("#result"),
  partOfSpeech: document.querySelector("#partOfSpeech"),
  definition: document.querySelector("#definition"),
  example: document.querySelector("#example"),
  synonymGroup: document.querySelector("#synonymGroup"),
  synonyms: document.querySelector("#synonyms")
};

renderLoading(selectedWord);
lookupWord(selectedWord)
  .then((response) => {
    if (response.error) {
      renderError(response.error, response.word || selectedWord);
      return;
    }

    renderResult(response);
  })
  .catch(() => {
    renderError("network_error", normalizeSelection(selectedWord));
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

function renderLoading(word) {
  elements.word.textContent = word || "No word selected";
  elements.status.textContent = "Fetching definition";
}

function renderResult(result) {
  elements.word.textContent = result.word;
  elements.status.hidden = true;

  setOptionalText(elements.phonetic, result.phonetic);
  elements.partOfSpeech.textContent = result.partOfSpeech || "Definition";
  elements.definition.textContent = result.definition;
  setOptionalText(elements.example, result.example ? `"${result.example}"` : "");
  renderSynonyms(result.synonyms || []);

  elements.result.hidden = false;
}

function renderError(error, word) {
  elements.word.textContent = word || "No word selected";
  elements.status.hidden = false;
  elements.status.textContent = getErrorMessage(error);
  elements.status.classList.add("error");
  elements.result.hidden = true;
  elements.phonetic.hidden = true;
}

function getErrorMessage(error) {
  if (error === "invalid_selection") {
    return "Select one English word and try again.";
  }

  if (error === "not_found") {
    return "No definition was found for this word.";
  }

  return "Could not fetch a definition. Check your connection and try again.";
}

function setOptionalText(element, value) {
  if (!value) {
    element.hidden = true;
    element.textContent = "";
    return;
  }

  element.textContent = value;
  element.hidden = false;
}

function renderSynonyms(synonyms) {
  elements.synonyms.textContent = "";

  if (!synonyms.length) {
    elements.synonymGroup.hidden = true;
    return;
  }

  const fragment = document.createDocumentFragment();

  synonyms.forEach((synonym) => {
    const item = document.createElement("li");
    item.textContent = synonym;
    fragment.append(item);
  });

  elements.synonyms.append(fragment);
  elements.synonymGroup.hidden = false;
}
