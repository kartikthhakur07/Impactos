import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api.js';

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export default function VivaPanel({ session: initialSession, onExit, onOpenImprovements }) {
  const [session, setSession] = useState(initialSession);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    Boolean(getSpeechRecognitionCtor());

  const [voiceMode, setVoiceMode] = useState(() => {
    if (!speechSupported) return false;
    try {
      const saved = localStorage.getItem('impactos_viva_mode');
      return saved ? saved === 'voice' : true;
    } catch {
      return true;
    }
  });
  const [voiceStatus, setVoiceStatus] = useState('idle'); // idle | speaking | listening
  const [voiceNotice, setVoiceNotice] = useState('');
  const recognitionRef = useRef(null);

  const questions = session.questions || [];
  const answers = session.answers || [];
  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion
    ? answers.find((a) => a.questionId === currentQuestion.id)
    : null;

  const isFollowUpActive = Boolean(
    currentAnswer && currentAnswer.followUpQuestion && !currentAnswer.followUpAnswer
  );

  function stopVoiceActivity() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped.
      }
      recognitionRef.current = null;
    }
    setVoiceStatus('idle');
  }

  function startListening(targetIsFollowUp) {
    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) {
      setVoiceMode(false);
      setVoiceNotice('Voice recognition is not supported in this browser — using typing mode.');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = '';

    recognition.onstart = () => {
      setVoiceStatus('listening');
      setVoiceNotice('Listening (en-IN)... Speak your answer, then click Done.');
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += `${transcript} `;
        } else {
          interim += transcript;
        }
      }

      const combined = `${finalTranscript}${interim}`.trim();
      if (targetIsFollowUp) {
        setFollowUpText(combined);
      } else {
        setAnswerText(combined);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed' || event.error === 'audio-capture') {
        stopVoiceActivity();
        setVoiceMode(false);
        setVoiceNotice('Microphone access was denied or unavailable. Switched to typing mode.');
        return;
      }
      if (event.error === 'network') {
        stopVoiceActivity();
        setVoiceMode(false);
        setVoiceNotice(
          'Browser speech-to-text could not reach the speech service (Brave blocks it by default, or connection is offline). Switched to typing mode — use Chrome/Edge for voice input.'
        );
        return;
      }
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setVoiceNotice(`Mic error (${event.error}). You can edit or type your answer below.`);
      }
    };

    recognition.onend = () => {
      setVoiceStatus('idle');
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      stopVoiceActivity();
      setVoiceMode(false);
      setVoiceNotice('Could not start microphone. Switched to typing mode.');
    }
  }

  function speakThenListen(textToSpeak, targetIsFollowUp) {
    if (!speechSupported || !textToSpeak) return;

    stopVoiceActivity();
    setVoiceStatus('speaking');
    setVoiceNotice('Speaking question (en-IN)...');

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'en-IN';
    utterance.onend = () => {
      startListening(targetIsFollowUp);
    };
    utterance.onerror = () => {
      setVoiceStatus('idle');
      setVoiceNotice('Could not play speech. You can type your answer below.');
    };

    window.speechSynthesis.speak(utterance);
  }

  useEffect(() => {
    return () => {
      stopVoiceActivity();
    };
  }, []);

  useEffect(() => {
    if (!voiceMode || !currentQuestion || session.status === 'completed') return;

    if (!currentAnswer) {
      speakThenListen(currentQuestion.question, false);
    } else if (isFollowUpActive) {
      speakThenListen(currentAnswer.followUpQuestion, true);
    }
  }, [voiceMode, currentIndex, isFollowUpActive, session.status]);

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
    stopVoiceActivity();
    const text = isFollowUp ? followUpText : answerText;
    if (!text.trim()) {
      setError('Please type or speak an answer before submitting.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/viva/${session.id}/answer`, {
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
      const res = await apiFetch(`/api/viva/${session.id}/disagree`, {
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
    stopVoiceActivity();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/viva/${session.id}/finish`, {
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
    stopVoiceActivity();
    setError('');
    setVoiceNotice('');
    setDisputeOpen(false);
    setDisputeReason('');
    setAnswerText('');
    setFollowUpText('');
    setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1));
  }

  function toggleVoiceMode() {
    if (!speechSupported) {
      setVoiceNotice('Voice mode is not supported in this browser — using typing mode.');
      return;
    }

    if (voiceMode) {
      stopVoiceActivity();
      setVoiceMode(false);
      setVoiceNotice('Voice mode off. Using typing mode.');
    } else {
      setVoiceNotice('');
      setVoiceMode(true);
    }
  }

  function handleRepeat() {
    const text = isFollowUpActive ? currentAnswer.followUpQuestion : currentQuestion.question;
    speakThenListen(text, isFollowUpActive);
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
        <div className="viva-actions">
          <button
            type="button"
            className="button-secondary"
            onClick={toggleVoiceMode}
            disabled={!speechSupported}
          >
            {voiceMode ? 'Voice mode: On (en-IN)' : 'Voice mode: Off'}
          </button>
          <button
            type="button"
            className="status-link"
            onClick={() => {
              stopVoiceActivity();
              onExit();
            }}
          >
            Exit viva
          </button>
        </div>
      </div>

      {!speechSupported && (
        <p className="state-message state-empty">
          Voice mode is not supported in this browser — using typing mode.
        </p>
      )}
      {voiceNotice && <p className="state-message state-loading">{voiceNotice}</p>}

      {voiceMode && (!currentAnswer || isFollowUpActive) && (
        <div className="voice-controls">
          <button
            type="button"
            className="button-secondary"
            disabled={voiceStatus !== 'listening'}
            onClick={() => {
              stopVoiceActivity();
              setVoiceNotice('Mic stopped. Review or edit your answer below before submitting.');
            }}
          >
            Done
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={handleRepeat}
          >
            Repeat
          </button>
        </div>
      )}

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
            Your answer (graded on knowledge only)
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

          {isFollowUpActive && (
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
