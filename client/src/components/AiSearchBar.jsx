import { useState } from 'react';
import { Sparkles } from 'lucide-react';

const SUGGESTIONS = [
  'Band rehearsal with a drum kit in Milan',
  'White-wall gallery for a photo opening in Florence',
  'Small theater with stage lights in Rome',
];

export default function AiSearchBar({ onSearch, loading }) {
  const [prompt, setPrompt] = useState('');

  function submit(event) {
    event.preventDefault();
    const text = prompt.trim();
    if (!text || loading) return;
    onSearch(text);
  }

  return (
    <div className="ai-search">
      <form className="ai-bar" onSubmit={submit}>
        <Sparkles size={18} aria-hidden />
        <label className="sr-only" htmlFor="ai-prompt">
          Describe the event you want a room for
        </label>
        <input
          id="ai-prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="A quiet gallery for a 20-person opening in Florence"
          maxLength={500}
        />
        <button className="btn btn-primary" type="submit" disabled={loading || prompt.trim().length < 8}>
          {loading ? 'Searching…' : 'Find a room'}
        </button>
      </form>
      <div className="suggestion-row">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="suggestion"
            onClick={() => {
              setPrompt(suggestion);
              onSearch(suggestion);
            }}
            disabled={loading}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
