export default function HistoryPanel({ projects = [], vivaHistory = [], onOpenProject }) {
  const projectVivaMap = new Map();

  for (const p of projects) {
    const key = `${p.owner}/${p.repo}`;
    projectVivaMap.set(key, {
      key,
      owner: p.owner,
      repo: p.repo,
      sessions: [],
    });
  }

  for (const v of vivaHistory) {
    const key = `${v.owner}/${v.repo}`;
    if (!projectVivaMap.has(key)) {
      projectVivaMap.set(key, {
        key,
        owner: v.owner,
        repo: v.repo,
        sessions: [],
      });
    }
    projectVivaMap.get(key).sessions.push(v);
  }

  const projectVivaGroups = [...projectVivaMap.values()];
  const totalVivasDone = vivaHistory.length;
  const completedVivasDone = vivaHistory.filter((v) => v.status === 'completed').length;

  return (
    <div className="pl-page">
      <header className="pl-header" style={{ paddingBottom: '1rem' }}>
        <div>
          <h1 className="pl-title">History</h1>
          <p className="pl-subtitle">
            {totalVivasDone} {totalVivasDone === 1 ? 'viva' : 'vivas'} done · {completedVivasDone}{' '}
            completed across {projectVivaGroups.length}{' '}
            {projectVivaGroups.length === 1 ? 'project' : 'projects'}
          </p>
        </div>
      </header>

      <section className="pl-panel">
        <div className="pl-panel-head">
          <div>
            <h2 className="pl-panel-title">Project-wise viva history</h2>
            <span className="pl-panel-meta">
              See how many vivas you have completed in each repository.
            </span>
          </div>
        </div>

        {projectVivaGroups.length === 0 ? (
          <p className="state-message state-empty">
            No projects or viva sessions yet. Analyze a repository and take a five question viva to see your history here.
          </p>
        ) : (
          <div className="pl-history-groups">
            {projectVivaGroups.map((group) => {
              const completed = group.sessions.filter((s) => s.status === 'completed').length;
              return (
                <div key={group.key} className="pl-history-group">
                  <div className="pl-history-group-head">
                    <div>
                      <strong>{group.key}</strong>
                      <span className="pl-panel-meta" style={{ display: 'block' }}>
                        {group.sessions.length}{' '}
                        {group.sessions.length === 1 ? 'viva done' : 'vivas done'} · {completed}{' '}
                        completed
                      </span>
                    </div>
                    {onOpenProject && (
                      <button
                        type="button"
                        className="status-link"
                        onClick={() => onOpenProject(group.owner, group.repo)}
                      >
                        Open project
                      </button>
                    )}
                  </div>

                  {group.sessions.length === 0 ? (
                    <p className="item-desc" style={{ margin: '0.5rem 0 0' }}>
                      No vivas taken for this project yet.
                    </p>
                  ) : (
                    <ul className="list" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                      {group.sessions.map((v) => (
                        <li key={v.id} className="list-item">
                          <div className="item-head">
                            <span>
                              <strong>
                                {v.status === 'completed' ? 'Completed' : 'In progress'}
                              </strong>{' '}
                              · commit <code>{String(v.commit_sha || '').slice(0, 7)}</code>
                            </span>
                            <span className="item-desc">
                              {new Date(v.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          {v.final_report && (
                            <p className="item-desc" style={{ marginTop: '0.25rem' }}>
                              Strong: {v.final_report.strongTopics?.length || 0} · Weak:{' '}
                              {v.final_report.weakTopics?.length || 0}
                              {v.final_report.weakTopics?.length > 0
                                ? ` (${v.final_report.weakTopics.join(', ')})`
                                : ''}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
