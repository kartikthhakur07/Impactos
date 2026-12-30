import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { apiFetch } from '../api.js';

mermaid.initialize({
  startOnLoad: false,
  theme: 'neutral',
  securityLevel: 'strict',
});

export default function DiagramsPanel({ owner, repo, commitSha, architecture = [] }) {
  const [state, setState] = useState({ status: 'idle', data: null, error: '' });
  const [activeTab, setActiveTab] = useState('architecture'); // architecture | dataflow
  const [svgMarkup, setSvgMarkup] = useState('');
  const [renderError, setRenderError] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedStepNum, setSelectedStepNum] = useState(null);
  const [copyNotice, setCopyNotice] = useState('');
  const renderId = useId().replace(/:/g, '_');

  async function loadDiagrams(regenerate = false) {
    setState({ status: 'loading', data: state.data, error: '' });
    setCopyNotice('');
    try {
      const res = await apiFetch('/api/diagrams/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner, repo, commitSha, regenerate }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not generate diagrams.');
      }
      setState({ status: 'ready', data: payload, error: '' });
      setSelectedNodeId(payload.nodes?.[0]?.id || null);
      setSelectedStepNum(payload.mainAction?.steps?.[0]?.step || null);
    } catch (err) {
      setState({
        status: 'error',
        data: null,
        error: err.message || 'Could not generate diagrams.',
      });
    }
  }

  useEffect(() => {
    setState({ status: 'idle', data: null, error: '' });
    setSvgMarkup('');
    setRenderError('');
  }, [owner, repo, commitSha]);

  const data = state.data;
  const activeMermaid =
    activeTab === 'architecture' ? data?.architectureMermaid : data?.sequenceMermaid;

  useEffect(() => {
    let cancelled = false;
    async function renderDiagram() {
      if (!activeMermaid) {
        setSvgMarkup('');
        setRenderError('');
        return;
      }

      setRenderError('');
      try {
        const uniqueId = `mermaid_${renderId}_${activeTab}_${Date.now()}`;
        const { svg } = await mermaid.render(uniqueId, activeMermaid);
        if (!cancelled) {
          setSvgMarkup(svg);
        }
      } catch (err) {
        if (!cancelled) {
          setSvgMarkup('');
          setRenderError(
            err?.message || 'Mermaid could not render this diagram cleanly.'
          );
        }
      }
    }

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [activeMermaid, activeTab, renderId]);

  async function handleCopy() {
    if (!activeMermaid) return;
    try {
      await navigator.clipboard.writeText(activeMermaid);
      setCopyNotice('Copied Mermaid text.');
    } catch {
      setCopyNotice('Could not access clipboard.');
    }
  }

  function handleDownload() {
    if (!activeMermaid) return;
    const blob = new Blob([activeMermaid], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${owner}-${repo}-${activeTab}.mmd`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (state.status === 'idle') {
    return (
      <section className="section diagrams-box">
        <div className="item-head">
          <div>
            <h2 className="section-title">Architecture &amp; Data Flow Diagrams</h2>
            <p className="item-desc">
              Builds a verified architecture flowchart and a sequence diagram from the analyzed code.
            </p>
          </div>
          <button type="button" className="button-secondary" onClick={() => loadDiagrams(false)}>
            Generate diagrams
          </button>
        </div>
        {architecture.length > 0 && (
          <div style={{ marginTop: '1.25rem' }}>
            <h3 className="d-card-title">Architecture (How the Parts Connect)</h3>
            <ul className="list">
              {architecture.map((item, idx) => (
                <li key={idx} className="list-item">
                  <div className="item-head">
                    <strong>
                      {item.part} → {item.connectsTo}
                    </strong>
                    <code className="file-tag">{item.file}</code>
                  </div>
                  <p className="item-desc">{item.explanation}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }

  if (state.status === 'loading') {
    return (
      <section className="section diagrams-box">
        <h2 className="section-title">Architecture &amp; Data Flow Diagrams</h2>
        <p className="state-message state-loading">
          Extracting code structure and building verified Mermaid diagrams...
        </p>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="section diagrams-box">
        <div className="item-head">
          <h2 className="section-title">Architecture &amp; Data Flow Diagrams</h2>
          <button type="button" className="button-secondary" onClick={() => loadDiagrams(false)}>
            Try again
          </button>
        </div>
        <p className="state-message state-error" role="alert">
          {state.error}
        </p>
      </section>
    );
  }

  const nodeMap = new Map((data.nodes || []).map((n) => [n.id, n]));
  const selectedNode = nodeMap.get(selectedNodeId) || null;
  const selectedStep =
    (data.mainAction?.steps || []).find((s) => s.step === selectedStepNum) || null;

  return (
    <section className="section diagrams-box">
      <div className="item-head">
        <div>
          <h2 className="section-title">Architecture &amp; Data Flow Diagrams</h2>
          <p className="sidebar-muted">
            {data.cached
              ? `Loaded from saved commit cache (${commitSha.slice(0, 7)})`
              : `Generated from verified code facts (${data.model})`}
          </p>
        </div>

        <div className="viva-actions">
          <button type="button" className="button-secondary" onClick={handleCopy} disabled={!activeMermaid}>
            Copy Mermaid
          </button>
          <button type="button" className="button-secondary" onClick={handleDownload} disabled={!activeMermaid}>
            Download .mmd
          </button>
          <button type="button" className="button-secondary" onClick={() => loadDiagrams(true)}>
            Regenerate
          </button>
        </div>
      </div>

      {copyNotice && <p className="state-message state-loading">{copyNotice}</p>}

      {data.isLargeRepo && (
        <p className="state-message state-empty">
          Large repository note: diagram is built from the top analyzed files; some files were skipped due to size/count limits.
        </p>
      )}

      <div className="diagram-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'architecture'}
          className={`diagram-tab ${activeTab === 'architecture' ? 'diagram-tab-active' : ''}`}
          onClick={() => setActiveTab('architecture')}
        >
          Architecture ({data.nodes?.length || 0} boxes)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dataflow'}
          className={`diagram-tab ${activeTab === 'dataflow' ? 'diagram-tab-active' : ''}`}
          onClick={() => setActiveTab('dataflow')}
        >
          Data flow
        </button>
      </div>

      {!activeMermaid ? (
        <p className="state-message state-empty">
          No verified {activeTab === 'architecture' ? 'architecture' : 'data flow'} steps could be extracted from this repository.
        </p>
      ) : renderError ? (
        <div className="diagram-error-box">
          <p className="state-message state-error" role="alert">
            Diagram rendering failed: {renderError}
          </p>
        </div>
      ) : (
        <div
          className="mermaid-canvas"
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />
      )}

      {activeTab === 'architecture' && (
        <div className="diagram-explain">
          <p className="section-body">{data.architectureSummary}</p>

          <p className="label" style={{ marginTop: '1rem' }}>
            Parts in this diagram (click one to inspect its job and source file)
          </p>
          <div className="diagram-chips">
            {(data.nodes || []).map((n) => (
              <button
                key={n.id}
                type="button"
                className={`day-chip ${selectedNodeId === n.id ? 'day-chip-active' : ''}`}
                onClick={() => setSelectedNodeId(n.id)}
              >
                {n.name}
              </button>
            ))}
          </div>

          {selectedNode && (
            <div className="diagram-detail">
              <div className="item-head">
                <strong>
                  {selectedNode.name} ({selectedNode.type})
                </strong>
                <code className="file-tag">{selectedNode.file}</code>
              </div>
              <p className="item-desc">{selectedNode.job}</p>
            </div>
          )}

          {data.connections && data.connections.length > 0 && (
            <ul className="list" style={{ marginTop: '1rem' }}>
              {data.connections.map((c, idx) => (
                <li key={idx} className="list-item">
                  <div className="item-head">
                    <span>
                      <strong>{nodeMap.get(c.from)?.name || c.from}</strong> →{' '}
                      <strong>{nodeMap.get(c.to)?.name || c.to}</strong>:{' '}
                      {c.data}
                      {c.likely && <span className="likely-badge">likely</span>}
                    </span>
                    <code className="file-tag">{c.file}</code>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {architecture.length > 0 && (
            <div style={{ marginTop: '1.25rem' }}>
              <h3 className="d-card-title">How the Parts Connect</h3>
              <ul className="list">
                {architecture.map((item, idx) => (
                  <li key={idx} className="list-item">
                    <div className="item-head">
                      <strong>
                        {item.part} → {item.connectsTo}
                      </strong>
                      <code className="file-tag">{item.file}</code>
                    </div>
                    <p className="item-desc">{item.explanation}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {activeTab === 'dataflow' && (
        <div className="diagram-explain">
          <p className="section-body">
            <strong>{data.mainAction?.title}:</strong> {data.dataFlowSummary}
          </p>

          <p className="label" style={{ marginTop: '1rem' }}>
            Ordered steps (click a step to see its job and source file)
          </p>
          <ol className="diagram-step-list">
            {(data.mainAction?.steps || []).map((s) => (
              <li key={s.step}>
                <button
                  type="button"
                  className={`diagram-step-btn ${selectedStepNum === s.step ? 'diagram-step-active' : ''}`}
                  onClick={() => setSelectedStepNum(s.step)}
                >
                  <span>
                    {s.step}. {nodeMap.get(s.from)?.name || s.from} →{' '}
                    {nodeMap.get(s.to)?.name || s.to}
                  </span>
                  {s.likely && <span className="likely-badge">likely</span>}
                </button>
              </li>
            ))}
          </ol>

          {selectedStep && (
            <div className="diagram-detail">
              <div className="item-head">
                <strong>
                  Step {selectedStep.step}: {nodeMap.get(selectedStep.from)?.name || selectedStep.from} →{' '}
                  {nodeMap.get(selectedStep.to)?.name || selectedStep.to}
                </strong>
                <code className="file-tag">{selectedStep.file}</code>
              </div>
              <p className="item-desc">
                {selectedStep.rawWhat || selectedStep.what}
                {selectedStep.likely ? ' (Marked as likely)' : ''}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
