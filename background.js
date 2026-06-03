const MENU_ID = "explain-word";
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

function normalizeSelection(selection) {
  return selection
    .trim()
    .replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")
    .toLowerCase();
}
