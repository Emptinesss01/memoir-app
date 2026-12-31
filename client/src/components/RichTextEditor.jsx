import { useEffect, useRef, useState } from 'react';
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, RemoveFormatting } from 'lucide-react';

const commands = [
  { icon: Bold, label: 'Bold', command: 'bold' },
  { icon: Italic, label: 'Italic', command: 'italic' },
  { icon: Heading2, label: 'Heading', command: 'formatBlock', value: 'h2' },
  { icon: Heading3, label: 'Subheading', command: 'formatBlock', value: 'h3' },
  { icon: List, label: 'Bulleted list', command: 'insertUnorderedList' },
  { icon: ListOrdered, label: 'Numbered list', command: 'insertOrderedList' },
  { icon: Quote, label: 'Quote', command: 'formatBlock', value: 'blockquote' },
];

function isEditorEmpty(element) {
  if (!element) return true;
  const text = element.innerText?.trim() ?? '';
  return text.length === 0 && !element.querySelector('img, hr');
}

export function RichTextEditor({ initialHtml = '', onChange, placeholder = 'Start writing…' }) {
  const editorRef = useRef(null);
  const [empty, setEmpty] = useState(isEditorEmpty(null));

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && initialHtml && editor.innerHTML !== initialHtml) {
      editor.innerHTML = initialHtml;
      setEmpty(isEditorEmpty(editor));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHtml]);

  function sync() {
    const editor = editorRef.current;
    setEmpty(isEditorEmpty(editor));
    onChange?.(editor.innerHTML);
  }

  function runCommand(command, value) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    sync();
  }

  function addLink() {
    const url = window.prompt('Enter a link URL (https://…)');
    if (!url) return;
    if (!/^(https?:\/\/|mailto:)/i.test(url.trim())) {
      window.alert('Please enter a valid http(s) or mailto link.');
      return;
    }
    runCommand('createLink', url.trim());
  }

  return (
    <div className="rich-editor">
      <div className="rich-toolbar" role="toolbar" aria-label="Text formatting">
        {commands.map(({ icon: Icon, label, command, value }) => (
          <button key={label} type="button" className="toolbar-button" title={label} aria-label={label}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(command, value)}>
            <Icon size={16} />
          </button>
        ))}
        <button type="button" className="toolbar-button" title="Insert link" aria-label="Insert link"
          onMouseDown={(event) => event.preventDefault()}
          onClick={addLink}>
          <Link2 size={16} />
        </button>
        <button type="button" className="toolbar-button" title="Clear formatting" aria-label="Clear formatting"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand('removeFormat')}>
          <RemoveFormatting size={16} />
        </button>
      </div>
      <div
        ref={editorRef}
        className={`rich-content ${empty ? 'is-empty' : ''}`}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Note content"
        data-placeholder={placeholder}
        onInput={sync}
        onBlur={sync}
      />
    </div>
  );
}
