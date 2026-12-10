import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import FlagList from './components/FlagList.jsx';

export default function App() {
  const [flags, setFlags] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    api.list().then((res) => setFlags(res.data)).catch((e) => setError(e.message));
  }, []);

  function handleSearch(e) {
    const value = e.target.value;
    setSearch(value);
    api.list(value).then((res) => setFlags(res.data));
  }

  async function handleToggle(key) {
    const flag = flags.find((f) => f.key === key);
    flag.enabled = !flag.enabled;
    await api.toggle(key);
  }

  return (
    <div className="app">
      <h1>Flagship</h1>
      {error && <div className="error">{error}</div>}
      <input placeholder="Search flags…" value={search} onChange={handleSearch} />
      <FlagList flags={flags} onToggle={handleToggle} />
    </div>
  );
}
