import { fireEvent, screen } from '@testing-library/react';
import { ApiError } from '../api/client';
import { notesApi } from '../api/notes';
import { makeNote, renderLoggedIn } from './helpers/renderApp';

const note = makeNote();

function setTitle(value: string): void {
  fireEvent.change(screen.getByLabelText('Title'), { target: { value } });
}

describe('NoteEditor', () => {
  beforeEach(() => {
    // Saving and cancelling go back to the dashboard, which loads the list
    jest.spyOn(notesApi, 'list').mockResolvedValue([]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  describe('new note', () => {
    it('creates the note with a trimmed title and goes back to the dashboard', () => {
      const create = jest.spyOn(notesApi, 'create').mockResolvedValue(note);
      renderLoggedIn('/notes/new');

      return screen.findByRole('heading', { name: 'New note' }).then(() => {
        setTitle('  Shopping list  ');
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(create).toHaveBeenCalledWith({ title: 'Shopping list', content: '' });
        return screen.findByRole('heading', { name: 'Your notes' });
      });
    });

    it('asks for a title instead of saving an untitled note', () => {
      const create = jest.spyOn(notesApi, 'create');
      renderLoggedIn('/notes/new');

      return screen.findByRole('heading', { name: 'New note' }).then(() => {
        setTitle('   ');
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(create).not.toHaveBeenCalled();
        expect(screen.getByText('Title is required')).toBeInTheDocument();
        expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('limits the title to 150 characters', () => {
      renderLoggedIn('/notes/new');

      return screen.findByRole('heading', { name: 'New note' }).then(() => {
        expect(screen.getByLabelText('Title')).toHaveAttribute('maxLength', '150');
      });
    });

    it('shows the server error and lets the user try again', () => {
      jest.spyOn(notesApi, 'create').mockRejectedValue(new ApiError('Content is too long', 400));
      renderLoggedIn('/notes/new');

      return screen.findByRole('heading', { name: 'New note' }).then(() => {
        setTitle('Ideas');
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        return screen.findByRole('alert').then((alert) => {
          expect(alert).toHaveTextContent('Content is too long');
          expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
        });
      });
    });

    it('goes back to the dashboard on Cancel without saving', () => {
      const create = jest.spyOn(notesApi, 'create');
      renderLoggedIn('/notes/new');

      return screen.findByRole('heading', { name: 'New note' }).then(() => {
        fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));

        expect(create).not.toHaveBeenCalled();
        return screen.findByRole('heading', { name: 'Your notes' });
      });
    });
  });

  describe('existing note', () => {
    it('loads the note into the form', () => {
      const get = jest.spyOn(notesApi, 'get').mockResolvedValue(note);
      renderLoggedIn(`/notes/${note.id}`);

      return screen.findByRole('heading', { name: 'Edit note' }).then(() => {
        expect(get).toHaveBeenCalledWith(note.id);
        expect(screen.getByLabelText('Title')).toHaveValue('Shopping list');
        expect(screen.getByRole('textbox', { name: 'Content' })).toHaveTextContent('Milk and eggs');
      });
    });

    it('saves changes to the same note', () => {
      jest.spyOn(notesApi, 'get').mockResolvedValue(note);
      const update = jest.spyOn(notesApi, 'update').mockResolvedValue(note);
      renderLoggedIn(`/notes/${note.id}`);

      return screen.findByRole('heading', { name: 'Edit note' }).then(() => {
        setTitle('Groceries');
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(update).toHaveBeenCalledWith(note.id, { title: 'Groceries', content: note.content });
        return screen.findByRole('heading', { name: 'Your notes' });
      });
    });

    it('shows the error and a way back when the note cannot be loaded', () => {
      jest.spyOn(notesApi, 'get').mockRejectedValue(new ApiError('Note not found', 404));
      renderLoggedIn('/notes/665f1c2b8a1e4b00aaaa9999');

      return screen.findByRole('alert').then((alert) => {
        expect(alert).toHaveTextContent('Note not found');
        expect(screen.getByRole('link', { name: 'Back to your notes' })).toHaveAttribute('href', '/');
        expect(screen.queryByLabelText('Title')).not.toBeInTheDocument();
      });
    });
  });
});
