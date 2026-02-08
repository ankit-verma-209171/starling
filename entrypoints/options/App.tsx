import React, { useEffect, useState } from 'react';
import { getMappings, saveMapping, removeMapping, updateMapping, FieldMapping } from '@/utils/storage';
import './App.css';

function App() {
    const [mappings, setMappings] = useState<FieldMapping[]>([]);
    const [newKey, setNewKey] = useState('');
    const [newValue, setNewValue] = useState('');

    useEffect(() => {
        loadMappings();
    }, []);

    const loadMappings = async () => {
        const data = await getMappings();
        setMappings(data);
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
        </div>
    );
}

export default App;
