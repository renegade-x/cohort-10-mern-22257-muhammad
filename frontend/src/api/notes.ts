import {
  ExportFile,
  ImportResponse,
  Note,
  NoteFilters,
  NoteInput,
  NoteResponse,
  NotesResponse,
  NoteUpdate,
} from '../types';
import { apiRequest } from './client';

function notePath(id: string): string {
  return `/notes/${encodeURIComponent(id)}`;
}

export const notesApi = {
  list(filters: NoteFilters): Promise<Note[]> {
    const params = new URLSearchParams({ sort: filters.sort });
    if (filters.q.trim()) {
      params.set('q', filters.q.trim());
    }
    if (filters.period) {
      params.set('period', filters.period);
    }
    return apiRequest<NotesResponse>(`/notes?${params}`).then((data) => data.notes);
  },

  exportAll(): Promise<ExportFile> {
    return apiRequest<ExportFile>('/notes/export');
  },

  // The server checks the file, so whatever it contains is passed on as it is
  importAll(file: unknown): Promise<number> {
    return apiRequest<ImportResponse>('/notes/import', { method: 'POST', body: file }).then((data) => data.imported);
  },

  get(id: string): Promise<Note> {
    return apiRequest<NoteResponse>(notePath(id)).then((data) => data.note);
  },

  create(input: NoteInput): Promise<Note> {
    return apiRequest<NoteResponse>('/notes', { method: 'POST', body: input }).then((data) => data.note);
  },

  update(id: string, input: NoteUpdate): Promise<Note> {
    return apiRequest<NoteResponse>(notePath(id), { method: 'PUT', body: input }).then((data) => data.note);
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(notePath(id), { method: 'DELETE' });
  },
};
