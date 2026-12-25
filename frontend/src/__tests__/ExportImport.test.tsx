import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiError } from '../api/client';
import { notesApi } from '../api/notes';
import ExportImport from '../components/ExportImport';
import * as download from '../utils/downloadJson';

jest.mock('../utils/downloadJson', () => ({ downloadJson: jest.fn() }));

// jsdom's File has no text(), so the test files bring their own
function makeFile(content: string, size = content.length): File {
  const file = new File([content], 'notes.json', { type: 'application/json' });
  Object.defineProperty(file, 'text', { value: jest.fn(() => Promise.resolve(content)) });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function chooseFile(file: File): void {
  fireEvent.change(screen.getByLabelText('Notes file'), { target: { files: [file] } });
}

describe('ExportImport', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.mocked(download.downloadJson).mockClear();
  });

  it('downloads the exported notes as notes.json', () => {
    const file = { notes: [{ title: 'Shopping', content: '', createdAt: '2026-12-01', updatedAt: '2026-12-01' }] };
    jest.spyOn(notesApi, 'exportAll').mockResolvedValue(file);
    render(<ExportImport onImported={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Export notes' }));
    expect(screen.getByRole('button', { name: 'Exporting...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Import notes' })).toBeDisabled();

    return screen.findByRole('button', { name: 'Export notes' }).then(() => {
      expect(download.downloadJson).toHaveBeenCalledWith(file, 'notes.json');
    });
  });

  it('does not download an empty file', () => {
    jest.spyOn(notesApi, 'exportAll').mockResolvedValue({ notes: [] });
    render(<ExportImport onImported={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Export notes' }));

    return screen.findByRole('alert').then((alert) => {
      expect(alert).toHaveTextContent('You have no notes to export');
      expect(download.downloadJson).not.toHaveBeenCalled();
    });
  });

  it('sends the chosen file and says how many notes were added', () => {
    const importAll = jest.spyOn(notesApi, 'importAll').mockResolvedValue(2);
    const onImported = jest.fn<void, []>();
    render(<ExportImport onImported={onImported} />);

    chooseFile(makeFile('{"notes":[{"title":"One"},{"title":"Two"}]}'));

    return screen.findByText('Imported 2 notes').then(() => {
      expect(importAll).toHaveBeenCalledWith({ notes: [{ title: 'One' }, { title: 'Two' }] });
      expect(onImported).toHaveBeenCalledTimes(1);
    });
  });

  it('rejects a file that is not JSON without calling the server', () => {
    const importAll = jest.spyOn(notesApi, 'importAll');
    render(<ExportImport onImported={jest.fn()} />);

    chooseFile(makeFile('not json'));

    return screen.findByRole('alert').then((alert) => {
      expect(alert).toHaveTextContent('This file is not valid JSON');
      expect(importAll).not.toHaveBeenCalled();
    });
  });

  it('rejects a file over 5 MB without reading it', () => {
    const file = makeFile('{}', 5 * 1024 * 1024 + 1);
    render(<ExportImport onImported={jest.fn()} />);

    chooseFile(file);

    expect(screen.getByRole('alert')).toHaveTextContent('This file is over the 5 MB limit');
    expect(file.text).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Import notes' })).toBeEnabled();
  });

  it('shows which note the server rejected, then clears that once an import works', () => {
    jest
      .spyOn(notesApi, 'importAll')
      .mockRejectedValueOnce(new ApiError('Note 2: Title is required', 400))
      .mockResolvedValueOnce(1);
    const onImported = jest.fn<void, []>();
    render(<ExportImport onImported={onImported} />);

    chooseFile(makeFile('{"notes":[]}'));

    return screen
      .findByRole('alert')
      .then((alert) => {
        expect(alert).toHaveTextContent('Note 2: Title is required');
        expect(onImported).not.toHaveBeenCalled();
        return waitFor(() => expect(screen.getByRole('button', { name: 'Import notes' })).toBeEnabled());
      })
      .then(() => {
        chooseFile(makeFile('{"notes":[{"title":"One"}]}'));
        return screen.findByText('Imported 1 note');
      })
      .then(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      });
  });
});
