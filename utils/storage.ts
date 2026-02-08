import { storage } from 'wxt/utils/storage';

export interface FieldMapping {
    id: string;
    key: string;
    value: string;
}

export interface LlmSettings {
    enabled: boolean;
    modelReady: boolean;
}

export const mappingsStorage = storage.defineItem<FieldMapping[]>(
    'local:mappings',
    {
        defaultValue: [],
    },
);

export const llmSettingsStorage = storage.defineItem<LlmSettings>(
    'local:llm-settings',
    {
        defaultValue: {
            enabled: false,
            modelReady: false,
        },
    },
);

export async function getMappings(): Promise<FieldMapping[]> {
    return (await mappingsStorage.getValue()) || [];
}

export async function getLlmSettings(): Promise<LlmSettings> {
    return (await llmSettingsStorage.getValue()) || { enabled: false, modelReady: false };
}

export async function setLlmSettings(settings: LlmSettings): Promise<void> {
    await llmSettingsStorage.setValue(settings);
}

export async function saveMapping(key: string, value: string): Promise<void> {
    const mappings = await getMappings();
    const newMapping: FieldMapping = {
        id: crypto.randomUUID(),
        key: key.toLowerCase().trim(),
        value: value.trim(),
    };
    await mappingsStorage.setValue([...mappings, newMapping]);
}

export async function removeMapping(id: string): Promise<void> {
    const mappings = await getMappings();
    await mappingsStorage.setValue(mappings.filter((m) => m.id !== id));
}

export async function updateMapping(id: string, key: string, value: string): Promise<void> {
    const mappings = await getMappings();
    await mappingsStorage.setValue(
        mappings.map((m) =>
            m.id === id ? { ...m, key: key.toLowerCase().trim(), value: value.trim() } : m
        )
    );
}
