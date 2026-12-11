import React, { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import FlagList from './components/FlagList.jsx';

export default function App() {
  const [flags, setFlags] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const latestRequest = useRef(0);

  // Debounced search that ignores stale responses. Also handles the initial load.
  useEffect(() => {
    const id = ++latestRequest.current;
    const timer = setTimeout(() => {
      api
        .list(search)
        .then((res) => {
          if (id !== latestRequest.current) return; // a newer query exists
          setFlags(res.data);
          setError(null);
        })
        .catch((e) => {
          if (id === latestRequest.current) setError(e.message);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  async function handleToggle(key) {
    const previous = flags.find((f) => f.key === key)?.enabled;
    const setEnabled = (value) =>
      setFlags((prev) => prev.map((f) => (f.key === key ? { ...f, enabled: value } : f)));

    setEnabled(!previous); // optimistic, immutable update
    try {
      const updated = await api.toggle(key);
      setFlags((prev) => prev.map((f) => (f.key === key ? updated : f)));
      setError(null);
    } catch (e) {
      setEnabled(previous); // roll back
      setError(`Could not toggle ${key}: ${e.message}`);
    }
  }

  return (
    <div className="app">
      <h1>Flagship</h1>
      {error && <div className="error">{error}</div>}
      <input
        placeholder="Search flags…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <FlagList flags={flags} onToggle={handleToggle} />
    </div>
  );
}