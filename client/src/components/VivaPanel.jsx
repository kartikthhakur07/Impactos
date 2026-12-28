import { useState } from 'react';

export default function VivaPanel({ session: initialSession, onExit, onOpenImprovements }) {
  const [session, setSession] = useState(initialSession);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const questions = session.questions || [];
  const answers = session.answers || [];
  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion
    ? answers.find((a) => a.questionId === currentQuestion.id)
    : null;

  if (session.status === 'completed' && session.final_report) {
    const report = session.final_report;
    return (
      <section className="viva">
        <div className="viva-header">
          <div>
            <p className="viva-kicker">Viva report</p>
            <h2 className="section-title">
              {session.owner}/{session.repo}
            </h2>
          </div>
          <div className="viva-actions">
            {onOpenImprovements && (
              <button
                type="button"
                className="button"
                onClick={() => onOpenImprovements(session.id)}
              >
                Get improvements (max 3)
              </button>
            )}
            <button type="button" className="status-link" onClick={onExit}>
              Back to analysis
            </button>
          </div>
        </div>

        <div className="section">
          <h3 className="section-title">Strong topics</h3>
          {report.strongTopics.length > 0 ? (
            <ul className="plain-list">
              {report.strongTopics.map((topic, i) => (
                <li key={i}>{topic}</li>
              ))}
            </ul>
          ) : (
            <p className="item-desc">None marked clear yet.</p>
          )}
        </div>

        <div className="section">
          <h3 className="section-title">Weak topics</h3>
          {report.weakTopics.length > 0 ? (
            <ul className="plain-list">
              {report.weakTopics.map((topic, i) => (
                <li key={i}>{topic}</li>
              ))}
            </ul>
          ) : (
            <p className="item-desc">No weak topics in this viva.</p>
          )}
        </div>

        <div className="section">
          <h3 className="section-title">What to revise</h3>
          {report.reviseList.length > 0 ? (
            <ul className="list">
              {report.reviseList.map((item, i) => (
                <li key={i} className="list-item">
                  <div className="item-head">
                    <strong>{item.topic}</strong>
                    <code className="file-tag">{item.file}</code>
                  </div>
                  <p className="item-desc">{item.reason}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="item-desc">Nothing flagged for revision.</p>
          )}
        </div>

        {report.disputedItems && report.disputedItems.length > 0 && (
          <div className="section">
            <h3 className="section-title">Disputed marks</h3>
            <ul className="list">
              {report.disputedItems.map((item, i) => (
                <li key={i} className="list-item">
                  <div className="item-head">
                    <strong>
                      {item.topic} (marked {item.mark})
                    </strong>
                    <code className="file-tag">{item.file}</code>
                  </div>
                  <p className="item-desc">Your note: {item.reason}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }

  if (!currentQuestion) {
    return (
      <section className="viva">
        <p className="state-message state-empty">No viva questions available.</p>
        <button type="button" className="status-link" onClick={onExit}>
          Back to analysis
        </button>
      </section>
    );
  }

  async function submitAnswer(isFollowUp) {
    const text = isFollowUp ? followUpText : answerText;
    if (!text.trim()) {
      setError('Please type an answer before submitting.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/viva/${session.id}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          answer: text.trim(),
          isFollowUp,
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not grade your answer.');
      }

      setSession(payload.session);
      if (isFollowUp) {
        setFollowUpText('');
      } else {
        setAnswerText('');
      }
    } catch (err) {
      setError(err.message || 'Could not grade your answer.');
    } finally {
      setLoading(false);
    }
  }

  async function submitDispute() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/viva/${session.id}/disagree`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          reason: disputeReason.trim(),
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not save disagreement.');
      }

      setSession(payload.session);
      setDisputeOpen(false);
      setDisputeReason('');
    } catch (err) {
      setError(err.message || 'Could not save disagreement.');
    } finally {
      setLoading(false);
    }
  }

  async function finishViva() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/viva/${session.id}/finish`, {
        method: 'POST',
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not finish viva.');
      }
      setSession(payload.session);
    } catch (err) {
      setError(err.message || 'Could not finish viva.');
    } finally {
      setLoading(false);
    }
  }

  function goToNext() {
    setError('');
    setDisputeOpen(false);
    setDisputeReason('');
    setAnswerText('');
    setFollowUpText('');
    setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1));
  }

  const isLastQuestion = currentIndex === questions.length - 1;
  const activeMark = currentAnswer?.followUpMark || currentAnswer?.mark;

  return (
    <section className="viva">
      <div className="viva-header">
        <div>
          <p className="viva-kicker">
            Question {currentIndex + 1} of {questions.length} · {currentQuestion.topic}
          </p>
          <h2 className="section-title">{currentQuestion.question}</h2>
        </div>
        <button type="button" className="status-link" onClick={onExit}>
          Exit viva
        </button>
      </div>

      <div className="code-block-wrap">
        <div className="code-block-header">
          <code className="file-tag">{currentQuestion.file}</code>
        </div>
        <pre className="code-block">
          <code>{currentQuestion.codeSnippet || '// No snippet available'}</code>
        </pre>
      </div>

      {!currentAnswer && (
        <div className="viva-form">
          <label className="label" htmlFor="viva-answer">
            Your answer
          </label>
          <textarea
            id="viva-answer"
            className="textarea"
            rows={4}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Explain how this code works in your own words..."
            disabled={loading}
          />
          <div className="viva-actions">
            <button
              type="button"
              className="button"
              disabled={loading}
              onClick={() => submitAnswer(false)}
            >
              {loading ? 'Checking answer...' : 'Submit answer'}
            </button>
          </div>
        </div>
      )}

      {currentAnswer && (
        <div className="viva-feedback">
          <div className="item-head">
            <span>
              Mark:{' '}
              <strong className={`mark-badge mark-${activeMark}`}>
                {activeMark}
              </strong>
            </span>
            {currentAnswer.disputed && (
              <span className="disputed-note">Marked as disputed</span>
            )}
          </div>
          <p className="section-body">{currentAnswer.feedback}</p>

          {currentAnswer.followUpQuestion && !currentAnswer.followUpAnswer && (
            <div className="viva-followup">
              <p className="label">Follow-up question</p>
              <p className="section-body">{currentAnswer.followUpQuestion}</p>
              <textarea
                className="textarea"
                rows={3}
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                placeholder="Answer the follow-up question..."
                disabled={loading}
              />
              <div className="viva-actions">
                <button
                  type="button"
                  className="button"
                  disabled={loading}
                  onClick={() => submitAnswer(true)}
                >
                  {loading ? 'Checking follow-up...' : 'Submit follow-up'}
                </button>
              </div>
            </div>
          )}

          {currentAnswer.followUpAnswer && (
            <div className="viva-followup">
              <p className="label">Follow-up feedback</p>
              <p className="section-body">{currentAnswer.followUpFeedback}</p>
            </div>
          )}

          <div className="viva-actions">
            {!currentAnswer.disputed && (
              <button
                type="button"
                className="button-secondary"
                disabled={loading}
                onClick={() => setDisputeOpen((v) => !v)}
              >
                Disagree with mark
              </button>
            )}

            {!isLastQuestion ? (
              <button
                type="button"
                className="button"
                disabled={loading}
                onClick={goToNext}
              >
                Next question
              </button>
            ) : (
              <button
                type="button"
                className="button"
                disabled={loading}
                onClick={finishViva}
              >
                {loading ? 'Building report...' : 'Finish & view report'}
              </button>
            )}
          </div>

          {disputeOpen && (
            <div className="viva-followup">
              <label className="label" htmlFor="dispute-reason">
                Why do you disagree? (optional)
              </label>
              <input
                id="dispute-reason"
                className="input"
                type="text"
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="For example: I explained the middleware order in my answer."
              />
              <div className="viva-actions">
                <button
                  type="button"
                  className="button"
                  disabled={loading}
                  onClick={submitDispute}
                >
                  Save disagreement
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="state-message state-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
