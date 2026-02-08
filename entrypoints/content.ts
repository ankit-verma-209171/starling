import { getMappings } from '@/utils/storage';

export default defineContentScript({
  matches: ['<all_urls>'],
  allFrames: true,
  main() {
    browser.runtime.onMessage.addListener(async (message) => {
      if (message.type === 'TRIGGER_AUTOFILL') {
        await autofillForm();
      }
    });
  },
});

async function autofillForm() {
  const mappings = await getMappings();
  if (mappings.length === 0) return;

  const inputs = document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select');

  inputs.forEach((input) => {
    const htmlInput = input as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

    // Skip if already filled or disabled
    if (htmlInput.disabled || htmlInput.readOnly) return;

    for (const mapping of mappings) {
      if (isMatch(htmlInput, mapping.key)) {
        htmlInput.value = mapping.value;
        // Dispatch events to notify the site of the change
        htmlInput.dispatchEvent(new Event('input', { bubbles: true }));
        htmlInput.dispatchEvent(new Event('change', { bubbles: true }));
        break;
      }
    }
  });
}

function isMatch(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, key: string): boolean {
  const lowerKey = key.toLowerCase().trim();

  // Check attributes
  const attributesToCheck = [
    element.name,
    element.id,
    element.placeholder,
    element.getAttribute('aria-label'),
    element.getAttribute('autocomplete'),
  ];

  for (const attr of attributesToCheck) {
    if (attr && attr.toLowerCase().includes(lowerKey)) {
      return true;
    }
  }

  // Check associated labels
  const labels = document.querySelectorAll(`label[for="${element.id}"]`);
  for (const label of labels) {
    if (label.textContent?.toLowerCase().includes(lowerKey)) {
      return true;
    }
  }

  // Check parent label
  let parent = element.parentElement;
  while (parent) {
    if (parent.tagName === 'LABEL') {
      if (parent.textContent?.toLowerCase().includes(lowerKey)) {
        return true;
      }
      break;
    }
    parent = parent.parentElement;
  }

  return false;
}
