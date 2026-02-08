export default defineBackground(() => {
  browser.action.onClicked.addListener(async (tab) => {
    if (tab.id) {
      try {
        await browser.tabs.sendMessage(tab.id, { type: 'TRIGGER_AUTOFILL' });
      } catch (err) {
        console.error('Failed to send message to content script:', err);
      }
    }
  });
});
