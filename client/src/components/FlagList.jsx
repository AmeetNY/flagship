import React from 'react';

export default function FlagList({ flags, onToggle }) {
  if (flags.length === 0) return <p>No flags found.</p>;
  return (
    <div>
      {flags.map((flag) => (
        <div className="row" key={flag.key}>
          <div>
            <div>{flag.name}</div>
            <div className="key">{flag.key} · rollout {flag.rollout}%</div>
          </div>
          <div>
            <span className={flag.enabled ? 'on' : 'off'}>{flag.enabled ? 'ON' : 'OFF'}</span>{' '}
            <button onClick={() => onToggle(flag.key)}>Toggle</button>
          </div>
        </div>
      ))}
    </div>
  );
}
