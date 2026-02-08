import { getMappings } from '@/utils/storage';

export default defineContentScript({
  matches: ['<all_urls>'],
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

  const inputs = document.querySelectorAll('input, textarea, select');

  inputs.forEach((input) => {
    const htmlInput = input as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

    // Skip if already filled, disabled, or sensitive
    if (shouldSkip(htmlInput) || isAlreadyFilled(htmlInput)) return;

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

function shouldSkip(
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): boolean {
  if (element.disabled || element.readOnly) return true;

  if (element instanceof HTMLInputElement) {
    const type = element.type?.toLowerCase();
    const blockedTypes = new Set([
      'hidden',
      'submit',
      'button',
      'password',
      'file',
      'checkbox',
      'radio',
      'image',
      'reset',
    ]);
    if (type && blockedTypes.has(type)) return true;

    const autocomplete = element.getAttribute('autocomplete')?.toLowerCase() ?? '';
    const blockedAutocomplete = [
      'current-password',
      'new-password',
      'one-time-code',
      'otp',
      'cc-number',
      'cc-csc',
      'cc-exp',
      'cc-exp-month',
      'cc-exp-year',
      'cc-name',
    ];
    if (blockedAutocomplete.some((token) => autocomplete.includes(token))) return true;
  }

  return false;
}

function isAlreadyFilled(
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): boolean {
  if (element instanceof HTMLSelectElement) {
    return element.value !== '';
  }

  return element.value.trim() !== '';
}
