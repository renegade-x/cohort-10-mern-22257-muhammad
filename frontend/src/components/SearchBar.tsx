import { NoteFilters } from '../types';

// Same limit as the server
const SEARCH_MAX_LENGTH = 100;

interface SearchBarProps {
  filters: NoteFilters;
  onChange: (filters: NoteFilters) => void;
}

export default function SearchBar({ filters, onChange }: SearchBarProps) {
  return (
    <div className="search-bar" role="search">
      <div className="field search-text">
        <label htmlFor="search">Search</label>
        <input
          id="search"
          className="input"
          type="search"
          placeholder="Title or text"
          maxLength={SEARCH_MAX_LENGTH}
          value={filters.q}
          onChange={(event) => onChange({ ...filters, q: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="period">Updated</label>
        <select
          id="period"
          className="input"
          value={filters.period}
          onChange={(event) => onChange({ ...filters, period: event.target.value as NoteFilters['period'] })}
        >
          <option value="">Any time</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="sort">Sort by</label>
        <select
          id="sort"
          className="input"
          value={filters.sort}
          onChange={(event) => onChange({ ...filters, sort: event.target.value as NoteFilters['sort'] })}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>
    </div>
  );
}
