import { fireEvent, render, screen } from '@testing-library/react';
import RichTextEditor from '../components/RichTextEditor';

function renderEditor(initialContent: string, onChange: (html: string) => void = jest.fn()): void {
  render(
    <>
      <span id="content-label">Content</span>
      <RichTextEditor initialContent={initialContent} labelId="content-label" onChange={onChange} />
    </>,
  );
}

describe('RichTextEditor', () => {
  it('shows the initial content in a labelled text box', () => {
    renderEditor('<p>Hello <strong>world</strong></p>');

    const textbox = screen.getByRole('textbox', { name: 'Content' });
    expect(textbox).toHaveTextContent('Hello world');
    expect(textbox.querySelector('strong')).toHaveTextContent('world');
  });

  it('has a text button for every toolbar action', () => {
    renderEditor('');

    const names = screen.getAllByRole('button').map((button) => button.textContent);
    expect(names).toEqual(['Bold', 'Italic', 'Underline', 'Heading', 'Bullet list', 'Numbered list', 'Quote', 'Undo', 'Redo']);
  });

  // TipTap keeps an empty paragraph after a list or heading, so there is always a line to type below it
  it('turns the current paragraph into a list and reports the new HTML', () => {
    const onChange = jest.fn<void, [string]>();
    renderEditor('<p>Milk</p>', onChange);

    fireEvent.click(screen.getByRole('button', { name: 'Bullet list' }));

    expect(onChange).toHaveBeenLastCalledWith('<ul><li><p>Milk</p></li></ul><p></p>');
    expect(screen.getByRole('button', { name: 'Bullet list' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('makes a heading and can undo it', () => {
    const onChange = jest.fn<void, [string]>();
    renderEditor('<p>Plan</p>', onChange);

    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Heading' }));
    expect(onChange).toHaveBeenLastCalledWith('<h2>Plan</h2><p></p>');

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onChange).toHaveBeenLastCalledWith('<p>Plan</p>');
    expect(screen.getByRole('button', { name: 'Redo' })).toBeEnabled();
  });

  it('reports an empty string, not an empty paragraph, when everything is undone', () => {
    const onChange = jest.fn<void, [string]>();
    renderEditor('', onChange);

    fireEvent.click(screen.getByRole('button', { name: 'Quote' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(onChange).toHaveBeenLastCalledWith('');
  });
});
