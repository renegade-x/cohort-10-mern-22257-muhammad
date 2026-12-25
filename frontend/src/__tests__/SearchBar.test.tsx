import { fireEvent, render, screen } from '@testing-library/react';
import SearchBar from '../components/SearchBar';
import { NoteFilters } from '../types';

const filters: NoteFilters = { q: 'milk', period: '7d', sort: 'oldest' };

describe('SearchBar', () => {
  it('shows the current filters', () => {
    render(<SearchBar filters={filters} onChange={jest.fn()} />);

    expect(screen.getByLabelText('Search')).toHaveValue('milk');
    expect(screen.getByLabelText('Updated')).toHaveDisplayValue('Last 7 days');
    expect(screen.getByLabelText('Sort by')).toHaveDisplayValue('Oldest first');
  });

  it('changes one filter and keeps the others', () => {
    const onChange = jest.fn<void, [NoteFilters]>();
    render(<SearchBar filters={filters} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'eggs' } });
    expect(onChange).toHaveBeenLastCalledWith({ q: 'eggs', period: '7d', sort: 'oldest' });

    fireEvent.change(screen.getByLabelText('Updated'), { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith({ q: 'milk', period: '', sort: 'oldest' });

    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'newest' } });
    expect(onChange).toHaveBeenLastCalledWith({ q: 'milk', period: '7d', sort: 'newest' });
  });

  it('limits the search text to 100 characters, like the server', () => {
    render(<SearchBar filters={filters} onChange={jest.fn()} />);

    expect(screen.getByLabelText('Search')).toHaveAttribute('maxLength', '100');
  });
});
