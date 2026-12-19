import { Note, NoteInput, NoteResponse, NotesResponse } from '../types';
import { apiRequest } from './client';

function notePath(id: string): string {
  return `/notes/${encodeURIComponent(id)}`;
}

export const notesApi = {
  list(): Promise<Note[]> {
    return apiRequest<NotesResponse>('/notes').then((data) => data.notes);
  },

  get(id: string): Promise<Note> {
    return apiRequest<NoteResponse>(notePath(id)).then((data) => data.note);
  },

  create(input: NoteInput): Promise<Note> {
    return apiRequest<NoteResponse>('/notes', { method: 'POST', body: input }).then((data) => data.note);
  },

  update(id: string, input: NoteInput): Promise<Note> {
    return apiRequest<NoteResponse>(notePath(id), { method: 'PUT', body: input }).then((data) => data.note);
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(notePath(id), { method: 'DELETE' });
  },
};
