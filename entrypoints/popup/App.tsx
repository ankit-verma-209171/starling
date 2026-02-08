import React from 'react';
import './App.css';

function App() {
  const handleAutofill = async () => {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      const activeTab = tabs[0];

      if (activeTab?.id) {
        await browser.tabs.sendMessage(activeTab.id, { type: 'TRIGGER_AUTOFILL' });
        // Close popup after triggering for that "lightning fast" feel
        window.close();
      }
    } catch (err) {
      console.error('Failed to trigger autofill:', err);
    }
  };

  const openOptions = () => {
    browser.runtime.openOptionsPage();
  };

  return (
    <div className="popup-container">
      <header>
        <img src="/wxt.svg" alt="Logo" className="logo-small" />
        <h2>Lightning Autofill</h2>
      </header>

      <button className="autofill-btn" onClick={handleAutofill}>
        <span>⚡</span> Autofill Fields
      </button>

      <footer>
        <a href="#" onClick={openOptions} className="settings-link">
          <span>⚙️</span> Options
        </a>
        <span className="status-text">v1.0.0</span>
      </footer>
    </div>
  );
}

export default App;
