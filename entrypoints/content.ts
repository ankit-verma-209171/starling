import { getMappings, getLlmSettings } from '@/utils/storage';
import { cosineSimilarity, embedTexts } from '@/utils/llm';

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
  const matchedMappingIds = new Set<string>();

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
        matchedMappingIds.add(mapping.id);
        break;
      }
    }
  });

  const unmatchedMappings = mappings.filter((mapping) => !matchedMappingIds.has(mapping.id));
  if (unmatchedMappings.length === 0) return;

  const llmSettings = await getLlmSettings();
  if (!llmSettings.enabled || !llmSettings.modelReady) return;

  try {
    await llmAutofill(unmatchedMappings, inputs);
  } catch (err) {
    console.error('LLM autofill failed:', err);
  }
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

async function llmAutofill(
  mappings: { key: string; value: string }[],
  inputs: NodeListOf<Element>
): Promise<void> {
  const candidateFields: (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[] = [];
  const candidateTexts: string[] = [];

  inputs.forEach((input) => {
    const htmlInput = input as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    if (shouldSkip(htmlInput) || isAlreadyFilled(htmlInput)) return;
    const text = getFieldText(htmlInput);
    if (!text) return;
    candidateFields.push(htmlInput);
    candidateTexts.push(text);
  });

  if (candidateFields.length === 0) return;

  const maxCandidates = 200;
  const fields = candidateFields.slice(0, maxCandidates);
  const texts = candidateTexts.slice(0, maxCandidates);

  const mappingTexts = mappings.map((m) => m.key);
  const [fieldEmbeddings, mappingEmbeddings] = await Promise.all([
    embedTexts(texts),
    embedTexts(mappingTexts),
  ]);

  const similarityThreshold = 0.65;

  mappings.forEach((mapping, mappingIndex) => {
    let bestScore = 0;
    let bestIndex = -1;
    const mappingEmbedding = mappingEmbeddings[mappingIndex];
    if (!mappingEmbedding) return;

    for (let i = 0; i < fieldEmbeddings.length; i += 1) {
      const score = cosineSimilarity(mappingEmbedding, fieldEmbeddings[i]);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }

    if (bestIndex >= 0 && bestScore >= similarityThreshold) {
      const target = fields[bestIndex];
      if (shouldSkip(target) || isAlreadyFilled(target)) return;
      target.value = mapping.value;
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
}

function getFieldText(
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): string {
  const parts = [
    element.name,
    element.id,
    element.placeholder,
    element.getAttribute('aria-label'),
    element.getAttribute('autocomplete'),
  ].filter(Boolean) as string[];

  const labels = document.querySelectorAll(`label[for="${element.id}"]`);
  labels.forEach((label) => {
    if (label.textContent) parts.push(label.textContent);
  });

  let parent = element.parentElement;
  while (parent) {
    if (parent.tagName === 'LABEL' && parent.textContent) {
      parts.push(parent.textContent);
      break;
    }
    parent = parent.parentElement;
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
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
