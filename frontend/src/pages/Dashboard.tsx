import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { notesApi } from '../api/notes';
import ExportImport from '../components/ExportImport';
import NoteCard from '../components/NoteCard';
import SearchBar from '../components/SearchBar';
import { Note, NoteFilters } from '../types';

const SEARCH_DELAY_MS = 300;
const NO_FILTERS: NoteFilters = { q: '', period: '', sort: 'newest' };

export default function Dashboard() {
  const [filters, setFilters] = useState(NO_FILTERS);
  // Changing this loads the list again with the same filters
  const [reloads, setReloads] = useState(0);
  const [notes, setNotes] = useState<Note[] | null>(null);
  // Whether the notes on screen were filtered, to tell "no matches" from "no notes at all"
  const [narrowed, setNarrowed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A set, because a second note can be deleted while the first request is still running
  const [deletingIds, setDeletingIds] = useState<ReadonlySet<string>>(new Set());

  const deletedIds = useRef(new Set<string>());

  useEffect(() => {
    let active = true;
    // Wait for a pause in typing instead of sending a request for every letter
    const timer = setTimeout(
      () => {
        notesApi
          .list(filters)
          .then((loaded) => {
            if (active) {
              // The request may have started before a delete finished, and still include that note
              setNotes(loaded.filter((note) => !deletedIds.current.has(note.id)));
              setNarrowed(filters.q.trim() !== '' || filters.period !== '');
              setError(null);
            }
          })
          .catch((err: unknown) => {
            if (active) {
              // Don't leave the previous results under filters they don't match
              setNotes(null);
              setError(errorMessage(err));
            }
          });
      },
      filters.q ? SEARCH_DELAY_MS : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, reloads]);

  function handleDelete(note: Note) {
    if (!window.confirm(`Delete "${note.title}"? This can't be undone.`)) {
      return;
    }
    setError(null);
    setDeletingIds((current) => new Set(current).add(note.id));
    notesApi
      .remove(note.id)
      .then(() => {
        deletedIds.current.add(note.id);
        setNotes((current) => current?.filter((item) => item.id !== note.id) ?? null);
      })
      .catch((err: unknown) => {
        setError(errorMessage(err));
      })
      .finally(() => {
        setDeletingIds((current) => new Set([...current].filter((id) => id !== note.id)));
      });
  }

  return (
    <main className="container">
      <div className="page-header">
        <h1>Your notes</h1>
        <Link className="btn btn-primary" to="/notes/new">
          New note
        </Link>
      </div>

      <SearchBar filters={filters} onChange={setFilters} />
      <ExportImport onImported={() => setReloads((count) => count + 1)} />

      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}

      {notes === null && !error && <p className="page-message">Loading...</p>}

      {notes?.length === 0 && narrowed && (
        <div className="empty-state">
          <p>No notes match your search.</p>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => setFilters({ ...NO_FILTERS, sort: filters.sort })}
          >
            Clear search
          </button>
        </div>
      )}

      {notes?.length === 0 && !narrowed && (
        <div className="empty-state">
          <p>You don't have any notes yet.</p>
          <Link className="btn btn-primary" to="/notes/new">
            New note
          </Link>
        </div>
      )}

      {notes && notes.length > 0 && (
        <div className="notes-grid">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} deleting={deletingIds.has(note.id)} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </main>
  );
}
