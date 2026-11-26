import React, { useRef } from 'react';

export default function DesignTab({ design, setDesign }) {
  const fileInputRef = useRef(null);

  const addTestCase = () => {
    setDesign(d => ({
      ...d,
      tests: [...(d.tests || []), { input: '', expected: '', notes: '' }]
    }));
  };

  const updateTestCase = (idx, field, val) => {
    setDesign(d => {
      const tests = [...(d.tests || [])];
      if (tests[idx]) tests[idx][field] = val;
      return { ...d, tests };
    });
  };

  const removeTestCase = (idx) => {
    setDesign(d => {
      const tests = [...(d.tests || [])];
      tests.splice(idx, 1);
      return { ...d, tests };
    });
  };

  const saveDesign = () => {
    const blob = new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'design.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const openDesign = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setDesign(d => ({ ...d, ...parsed }));
      } catch (err) {
        alert('Could not open design file: invalid JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="design-grid">
      {/* 1. Test cases */}
      <div className="canvas-panel panel-tests">
        <div className="panel-header test-cases-header">
          <span>1. Test Cases</span>
          <div className="test-header-actions">
            <button className="btn-sm" onClick={saveDesign}>Save Design</button>
            <button className="btn-sm" onClick={() => fileInputRef.current?.click()}>Open Design</button>
            <button className="btn-sm" onClick={addTestCase}>+ Add Case</button>
          </div>
        </div>
        <div className="panel-body tests-table-wrapper">
          <table className="tests-table">
            <thead>
              <tr>
                <th className="col-input">Input</th>
                <th className="col-expected">Expected Output</th>
                <th className="col-notes">Notes / Boundary</th>
                <th className="col-action"></th>
              </tr>
            </thead>
            <tbody>
              {(design.tests || []).map((t, idx) => (
                <tr key={idx}>
                  <td>
                    <input
                      type="text"
                      value={t.input || ''}
                      onChange={(e) => updateTestCase(idx, 'input', e.target.value)}
                      placeholder="Input params..."
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      value={t.expected || ''}
                      onChange={(e) => updateTestCase(idx, 'expected', e.target.value)}
                      placeholder="Expected..."
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      value={t.notes || ''}
                      onChange={(e) => updateTestCase(idx, 'notes', e.target.value)}
                      placeholder="Notes..."
                    />
                  </td>
                  <td className="cell-action">
                    <button className="btn-danger-icon" onClick={() => removeTestCase(idx)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Ideas */}
      <div className="canvas-panel panel-ideas">
        <div className="panel-header">2. Ideas & Strategy</div>
        <div className="panel-body">
          <textarea
            className="panel-textarea"
            value={design.ideas || ''}
            onChange={(e) => setDesign(d => ({ ...d, ideas: e.target.value }))}
            placeholder="Describe 1-3 algorithmic ideas, trade-offs..."
          />
        </div>
      </div>

      {/* 3. Code */}
      <div className="canvas-panel panel-code">
        <div className="panel-header">3. Implementation (HTML)</div>
        <div className="panel-body">
          <textarea
            className="panel-textarea code-textarea"
            value={design.code || ''}
            onChange={(e) => setDesign(d => ({ ...d, code: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                const start = e.target.selectionStart;
                const end = e.target.selectionEnd;
                const val = e.target.value;
                e.target.value = val.substring(0, start) + '    ' + val.substring(end);
                e.target.selectionStart = e.target.selectionEnd = start + 4;
                setDesign(d => ({ ...d, code: e.target.value }));
              }
            }}
            spellCheck="false"
            placeholder="<!-- Write your HTML here -->"
          />
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={openDesign}
      />
    </div>
  );
}
