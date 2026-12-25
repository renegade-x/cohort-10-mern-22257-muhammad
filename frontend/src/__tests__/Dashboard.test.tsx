import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { ApiError } from '../api/client';
import { notesApi } from '../api/notes';
import { makeNote, renderLoggedIn } from './helpers/renderApp';

const shopping = makeNote();
const ideas = makeNote({ id: '665f1c2b8a1e4b00aaaa0002', title: 'Ideas', content: '<p>Write more tests</p>' });

describe('Dashboard', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('lists the user notes', () => {
    jest.spyOn(notesApi, 'list').mockResolvedValue([shopping, ideas]);
    renderLoggedIn('/');

    return screen.findByRole('heading', { name: 'Shopping list' }).then(() => {
      expect(screen.getByRole('heading', { name: 'Ideas' })).toBeInTheDocument();
      expect(screen.getByText('Write more tests')).toBeInTheDocument();
    });
  });

  it('shows an empty state with a New note button when there are no notes', () => {
    jest.spyOn(notesApi, 'list').mockResolvedValue([]);
    renderLoggedIn('/');

    return screen.findByText("You don't have any notes yet.").then(() => {
      expect(screen.getAllByRole('link', { name: 'New note' })).toHaveLength(2);
    });
  });

  it('shows the error when the notes cannot be loaded', () => {
    jest.spyOn(notesApi, 'list').mockRejectedValue(new ApiError('Could not reach the server, please check your connection', 0));
    renderLoggedIn('/');

    return screen.findByRole('alert').then((alert) => {
      expect(alert).toHaveTextContent('Could not reach the server');
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });
  });

  it('searches once the user pauses, not for every letter', () => {
    const list = jest.spyOn(notesApi, 'list').mockResolvedValue([shopping, ideas]);
    renderLoggedIn('/');

    return screen
      .findByRole('heading', { name: 'Ideas' })
      .then(() => {
        list.mockResolvedValue([shopping]);
        ['m', 'mi', 'milk'].forEach((value) => {
          fireEvent.change(screen.getByLabelText('Search'), { target: { value } });
        });
        return waitFor(() => expect(screen.queryByRole('heading', { name: 'Ideas' })).not.toBeInTheDocument());
      })
      .then(() => {
        expect(list.mock.calls).toEqual([
          [{ q: '', period: '', sort: 'newest' }],
          [{ q: 'milk', period: '', sort: 'newest' }],
        ]);
        expect(screen.getByRole('heading', { name: 'Shopping list' })).toBeInTheDocument();
      });
  });

  it('says when nothing matches, and clearing the search brings the notes back', () => {
    jest
      .spyOn(notesApi, 'list')
      .mockImplementation((filters) => Promise.resolve(filters.period === 'today' ? [] : [shopping]));
    renderLoggedIn('/');

    return screen
      .findByRole('heading', { name: 'Shopping list' })
      .then(() => {
        fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'oldest' } });
        fireEvent.change(screen.getByLabelText('Updated'), { target: { value: 'today' } });
        return screen.findByText('No notes match your search.');
      })
      .then(() => {
        expect(screen.queryByText("You don't have any notes yet.")).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
        return screen.findByRole('heading', { name: 'Shopping list' });
      })
      .then(() => {
        expect(screen.getByLabelText('Updated')).toHaveValue('');
        expect(screen.getByLabelText('Sort by')).toHaveValue('oldest');
      });
  });

  it('ignores a slow answer to an earlier filter', () => {
    let answerSlowly: () => void = () => undefined;
    jest.spyOn(notesApi, 'list').mockImplementation((filters) => {
      if (filters.period === '30d') {
        return new Promise((resolve) => {
          answerSlowly = () => resolve([shopping]);
        });
      }
      return Promise.resolve(filters.period === '7d' ? [ideas] : [shopping, ideas]);
    });
    renderLoggedIn('/');

    return screen
      .findByRole('heading', { name: 'Shopping list' })
      .then(() => {
        fireEvent.change(screen.getByLabelText('Updated'), { target: { value: '30d' } });
        return waitFor(() => expect(notesApi.list).toHaveBeenCalledTimes(2));
      })
      .then(() => {
        fireEvent.change(screen.getByLabelText('Updated'), { target: { value: '7d' } });
        return waitFor(() => expect(screen.queryByRole('heading', { name: 'Shopping list' })).not.toBeInTheDocument());
      })
      .then(() =>
        act(() => {
          answerSlowly();
          return Promise.resolve();
        }),
      )
      .then(() => {
        expect(screen.queryByRole('heading', { name: 'Shopping list' })).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Ideas' })).toBeInTheDocument();
      });
  });

  it('does not bring back a note that was deleted while the list was loading', () => {
    let answerSlowly: () => void = () => undefined;
    jest.spyOn(notesApi, 'list').mockImplementation((filters) => {
      if (filters.sort === 'oldest') {
        return new Promise((resolve) => {
          answerSlowly = () => resolve([ideas, shopping]);
        });
      }
      return Promise.resolve([shopping, ideas]);
    });
    jest.spyOn(notesApi, 'remove').mockResolvedValue(undefined);
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    renderLoggedIn('/');

    return screen
      .findByRole('heading', { name: 'Shopping list' })
      .then(() => {
        fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'oldest' } });
        return waitFor(() => expect(notesApi.list).toHaveBeenCalledTimes(2));
      })
      .then(() => {
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        return waitFor(() => expect(screen.queryByRole('heading', { name: 'Shopping list' })).not.toBeInTheDocument());
      })
      .then(() =>
        act(() => {
          answerSlowly();
          return Promise.resolve();
        }),
      )
      .then(() => {
        expect(screen.queryByRole('heading', { name: 'Shopping list' })).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Ideas' })).toBeInTheDocument();
      });
  });

  it('shows imported notes without a page reload', () => {
    const list = jest.spyOn(notesApi, 'list').mockResolvedValue([]);
    jest.spyOn(notesApi, 'importAll').mockResolvedValue(1);
    renderLoggedIn('/');

    return screen
      .findByText("You don't have any notes yet.")
      .then(() => {
        list.mockResolvedValue([shopping]);
        const file = new File([], 'notes.json');
        Object.defineProperty(file, 'text', { value: () => Promise.resolve('{"notes":[{"title":"Shopping list"}]}') });
        fireEvent.change(screen.getByLabelText('Notes file'), { target: { files: [file] } });
        return screen.findByRole('heading', { name: 'Shopping list' });
      })
      .then(() => {
        expect(screen.getByRole('status')).toHaveTextContent('Imported 1 note');
      });
  });

  it('deletes a note after the user confirms', () => {
    jest.spyOn(notesApi, 'list').mockResolvedValue([shopping, ideas]);
    const remove = jest.spyOn(notesApi, 'remove').mockResolvedValue(undefined);
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
    renderLoggedIn('/');

    return screen.findByRole('heading', { name: 'Shopping list' }).then(() => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);

      expect(confirm).toHaveBeenCalledWith('Delete "Shopping list"? This can\'t be undone.');
      expect(remove).toHaveBeenCalledWith(shopping.id);
      return waitFor(() => {
        expect(screen.queryByRole('heading', { name: 'Shopping list' })).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Ideas' })).toBeInTheDocument();
      });
    });
  });

  it('keeps a pending delete disabled while another one finishes', () => {
    jest.spyOn(notesApi, 'list').mockResolvedValue([shopping, ideas]);
    // The first delete never settles, the second one succeeds
    jest
      .spyOn(notesApi, 'remove')
      .mockImplementation((id) => (id === shopping.id ? new Promise<never>(() => undefined) : Promise.resolve()));
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    renderLoggedIn('/');

    return screen.findByRole('heading', { name: 'Shopping list' }).then(() => {
      const [deleteShopping, deleteIdeas] = screen.getAllByRole('button', { name: 'Delete' });
      fireEvent.click(deleteShopping);
      fireEvent.click(deleteIdeas);
      expect(deleteShopping).toBeDisabled();

      return waitFor(() => {
        expect(screen.queryByRole('heading', { name: 'Ideas' })).not.toBeInTheDocument();
      }).then(() => {
        expect(screen.getByRole('button', { name: 'Deleting...' })).toBeDisabled();
      });
    });
  });

  it('keeps the note when the user cancels', () => {
    jest.spyOn(notesApi, 'list').mockResolvedValue([shopping]);
    const remove = jest.spyOn(notesApi, 'remove');
    jest.spyOn(window, 'confirm').mockReturnValue(false);
    renderLoggedIn('/');

    return screen.findByRole('heading', { name: 'Shopping list' }).then(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

      expect(remove).not.toHaveBeenCalled();
      expect(screen.getByRole('heading', { name: 'Shopping list' })).toBeInTheDocument();
    });
  });

  it('keeps the note and shows the error when deleting fails', () => {
    jest.spyOn(notesApi, 'list').mockResolvedValue([shopping]);
    jest.spyOn(notesApi, 'remove').mockRejectedValue(new ApiError('Note not found', 404));
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    renderLoggedIn('/');

    return screen.findByRole('heading', { name: 'Shopping list' }).then(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

      return screen.findByRole('alert').then((alert) => {
        expect(alert).toHaveTextContent('Note not found');
        expect(screen.getByRole('heading', { name: 'Shopping list' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
      });
    });
  });
});
