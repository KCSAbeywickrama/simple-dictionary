const params = new URLSearchParams(window.location.search);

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

const result = parseResult(params.get("result"));

if (result?.error) {
  renderError(result.error, result.word);
} else if (result?.definition) {
  renderResult(result);
} else {
  renderError("network_error", "");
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

function parseResult(encodedResult) {
  if (!encodedResult) {
    return null;
  }

  try {
    return JSON.parse(encodedResult);
  } catch {
    return null;
  }
}
