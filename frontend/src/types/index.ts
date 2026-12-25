export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResult {
  user: User;
  token: string;
}

export interface UserResponse {
  user: User;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotesResponse {
  notes: Note[];
}

export interface NoteFilters {
  q: string;
  // An empty period means any time
  period: '' | 'today' | '7d' | '30d';
  sort: 'newest' | 'oldest';
}

export interface ExportFile {
  notes: Omit<Note, 'id'>[];
}

export interface ImportResponse {
  imported: number;
}

export interface NoteResponse {
  note: Note;
}

export interface NoteInput {
  title: string;
  content: string;
}

export interface NoteUpdate extends NoteInput {
  // As it was when the note was loaded, so the server can refuse to overwrite newer changes
  updatedAt: string;
}

export interface ErrorResponse {
  error: {
    message: string;
    status: number;
  };
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface SignupInput extends LoginInput {
  name: string;
}
