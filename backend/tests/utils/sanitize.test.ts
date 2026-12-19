import { expect } from 'chai';
import { sanitizeNoteHtml } from '../../src/utils/sanitize';

describe('sanitizeNoteHtml', () => {
  it('keeps the formatting the editor produces', () => {
    const html = '<h2>List</h2><p><strong>bold</strong>, <em>italic</em> and <u>underlined</u></p><ul><li>one</li></ul><pre><code>x = 1</code></pre>';

    expect(sanitizeNoteHtml(html)).to.equal(html);
  });

  it('removes script tags and their contents', () => {
    expect(sanitizeNoteHtml('<p>hi</p><script>alert(1)</script>')).to.equal('<p>hi</p>');
  });

  it('removes event handler attributes', () => {
    expect(sanitizeNoteHtml('<p onclick="steal()">hi</p>')).to.equal('<p>hi</p>');
  });

  it('removes links and images, which the editor does not use', () => {
    const dirty = '<p><a href="javascript:alert(1)">click</a><img src="x" onerror="alert(1)"></p>';

    expect(sanitizeNoteHtml(dirty)).to.equal('<p>click</p>');
  });

  it('returns an empty string for empty content', () => {
    expect(sanitizeNoteHtml('')).to.equal('');
  });
});
