import React, { useEffect, useState } from 'react';
import {
    getMappings,
    saveMapping,
    removeMapping,
    updateMapping,
    FieldMapping,
    getLlmSettings,
    setLlmSettings,
    LlmSettings,
} from '@/utils/storage';
import { ensureEmbedder } from '@/utils/llm';
import './App.css';

function App() {
    const [mappings, setMappings] = useState<FieldMapping[]>([]);
    const [newKey, setNewKey] = useState('');
    const [newValue, setNewValue] = useState('');
    const [llmSettings, setLocalLlmSettings] = useState<LlmSettings>({
        enabled: false,
        modelReady: false,
    });
    const [llmStatus, setLlmStatus] = useState<'idle' | 'downloading' | 'ready' | 'error'>('idle');

    useEffect(() => {
        loadMappings();
        loadLlmSettings();
    }, []);

    const loadMappings = async () => {
        const data = await getMappings();
        setMappings(data);
    };

    const loadLlmSettings = async () => {
        const settings = await getLlmSettings();
        setLocalLlmSettings(settings);
        setLlmStatus(settings.modelReady ? 'ready' : 'idle');
    };

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newKey.trim() || !newValue.trim()) return;
        await saveMapping(newKey, newValue);
        setNewKey('');
        setNewValue('');
        loadMappings();
    };

    const handleDelete = async (id: string) => {
        await removeMapping(id);
        loadMappings();
    };

    const handleUpdate = async (id: string, key: string, value: string) => {
        await updateMapping(id, key, value);
        loadMappings();
    };

    const toggleLlmEnabled = async (enabled: boolean) => {
        const next = { ...llmSettings, enabled };
        setLocalLlmSettings(next);
        await setLlmSettings(next);
    };

    const handleDownloadModel = async () => {
        try {
            setLlmStatus('downloading');
            await ensureEmbedder();
            const next = { ...llmSettings, modelReady: true };
            setLocalLlmSettings(next);
            await setLlmSettings(next);
            setLlmStatus('ready');
        } catch (err) {
            console.error('LLM model download failed:', err);
            setLlmStatus('error');
        }
    };

    return (
        <div className="container">
            <header>
                <h1>Lightning Fast Autofill</h1>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Define your field mappings below. The extension will automatically find and fill these values on any site.
                </p>
            </header>

            <section className="card">
                <form onSubmit={handleAdd} className="input-group">
                    <input
                        type="text"
                        placeholder="Field Name (e.g. Full Name)"
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                    />
                    <input
                        type="text"
                        placeholder="Value (e.g. Ankit Verma)"
                        value={newValue}
                        onChange={(e) => setNewValue(e.target.value)}
                    />
                    <button type="submit" className="btn-primary">Add Mapping</button>
                </form>
            </section>

            <section className="mappings-list">
                {mappings.length === 0 ? (
                    <div className="card empty-state">
                        <p>No mappings yet. Add your first one above!</p>
                    </div>
                ) : (
                    mappings.map((mapping) => (
                        <div key={mapping.id} className="mapping-item">
                            <input
                                type="text"
                                value={mapping.key}
                                onChange={(e) => handleUpdate(mapping.id, e.target.value, mapping.value)}
                            />
                            <input
                                type="text"
                                value={mapping.value}
                                onChange={(e) => handleUpdate(mapping.id, mapping.key, e.target.value)}
                            />
                            <button
                                onClick={() => handleDelete(mapping.id)}
                                className="btn-danger"
                            >
                                Delete
                            </button>
                        </div>
                    ))
                )}
            </section>

            <section className="card" style={{ marginTop: '2rem' }}>
                <h2 style={{ marginBottom: '0.75rem' }}>LLM Autofill Fallback</h2>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                        type="checkbox"
                        checked={llmSettings.enabled}
                        onChange={(e) => toggleLlmEnabled(e.target.checked)}
                    />
                    Enable local LLM fallback (runs only for unmatched mappings)
                </label>
                <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={handleDownloadModel}
                        disabled={llmStatus === 'downloading' || llmSettings.modelReady}
                    >
                        {llmSettings.modelReady ? 'Model Ready' : llmStatus === 'downloading' ? 'Downloading…' : 'Download Model'}
                    </button>
                    <span style={{ color: 'var(--text-muted)' }}>
                        {llmStatus === 'error' ? 'Download failed. Check console and retry.' : llmSettings.modelReady ? 'Cached on this browser.' : 'Manual download required.'}
                    </span>
                </div>
            </section>
        </div>
    );
}

export default App;
