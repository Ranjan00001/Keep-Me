import React, { useState, useEffect, useCallback, useRef } from 'react';
import { TOPIC_LABELS } from '../../constants.js';

export default function FlashcardGallery({
  dueCards,
  allCards,
  showAll,
  onToggleShowAll,
  onCheckCard,
  onDeleteCard,
  onOpenAddModal
}) {
  const [flippedIds, setFlippedIds] = useState(new Set());
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [studyMode, setStudyMode] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const gridContainerRef = useRef(null);

  const cardsToDisplay = (showAll ? allCards : dueCards).filter(c => {
    if (selectedTopic === 'all') return true;
    return c.topic === parseInt(selectedTopic);
  });

  // Clamp activeIndex whenever the filtered list length changes
  useEffect(() => {
    setActiveIndex(prev => {
      if (cardsToDisplay.length === 0) return 0;
      return Math.min(prev, cardsToDisplay.length - 1);
    });
  }, [cardsToDisplay.length]);

  const toggleFlip = useCallback((id) => {
    setFlippedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleReviewActive = useCallback(async (cardId) => {
    if (isSubmitting || !cardId) return;
    setIsSubmitting(true);
    try {
      await onCheckCard(cardId);
      // In study mode, keep activeIndex within new bounds
      setActiveIndex(prev => Math.min(prev, Math.max(0, cardsToDisplay.length - 2)));
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, onCheckCard, cardsToDisplay.length]);

  const handleNextCard = useCallback(() => {
    if (cardsToDisplay.length === 0) return;
    setActiveIndex(prev => (prev + 1) % cardsToDisplay.length);
  }, [cardsToDisplay.length]);

  const handlePrevCard = useCallback(() => {
    if (cardsToDisplay.length === 0) return;
    setActiveIndex(prev => (prev - 1 + cardsToDisplay.length) % cardsToDisplay.length);
  }, [cardsToDisplay.length]);

  // Global Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore shortcut keys when typing inside input fields, textareas, selects, or editable elements
      const target = e.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (cardsToDisplay.length === 0) {
        if (e.key === 'Escape' && studyMode) {
          e.preventDefault();
          setStudyMode(false);
        }
        return;
      }

      const currentCard = cardsToDisplay[activeIndex];

      switch (e.key) {
        case ' ': // Space: Flip card
          e.preventDefault();
          if (currentCard) toggleFlip(currentCard.id);
          break;

        case 'ArrowRight':
        case 'j':
        case 'J':
          e.preventDefault();
          handleNextCard();
          break;

        case 'ArrowLeft':
        case 'k':
        case 'K':
          e.preventDefault();
          handlePrevCard();
          break;

        case 'Enter':
        case 'r':
        case 'R':
          e.preventDefault();
          if (currentCard) {
            handleReviewActive(currentCard.id);
          }
          break;

        case 'Delete':
        case 'Backspace':
          // Only trigger delete if explicitly in focus
          if (e.shiftKey && currentCard) {
            e.preventDefault();
            if (confirm('Archive this card?')) onDeleteCard(currentCard.id);
          }
          break;

        case 'Escape':
          e.preventDefault();
          if (studyMode) {
            setStudyMode(false);
          }
          break;

        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    cardsToDisplay,
    activeIndex,
    studyMode,
    toggleFlip,
    handleNextCard,
    handlePrevCard,
    handleReviewActive,
    onDeleteCard
  ]);

  const activeCard = cardsToDisplay[activeIndex];

  return (
    <div className="card-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {/* Header & Controls */}
      <div className="card-header" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', margin: 0 }}>
            Flashcards ({cardsToDisplay.length})
          </h3>
          <button
            className="btn"
            style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem' }}
            onClick={onToggleShowAll}
          >
            {showAll ? 'Show Due Only' : 'Show All'}
          </button>
          <button
            className={`btn ${studyMode ? 'btn-primary' : ''}`}
            style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
            onClick={() => setStudyMode(!studyMode)}
            title="Toggle Focused Study Session (Keyboard Friendly)"
          >
            {studyMode ? '📋 Grid View' : '🎯 Study Mode'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <select
            className="select-input"
            style={{ width: 'auto', fontSize: '0.78rem' }}
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
          >
            <option value="all">All Topics</option>
            {TOPIC_LABELS.map((lbl, idx) => (
              <option key={idx} value={idx}>{lbl}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Keyboard Shortcuts Hint Bar */}
      <div className="shortcut-legend">
        <span className="shortcut-hint"><kbd className="kbd-pill">Space</kbd> Flip</span>
        <span className="shortcut-hint"><kbd className="kbd-pill">←</kbd> / <kbd className="kbd-pill">→</kbd> Prev/Next</span>
        <span className="shortcut-hint"><kbd className="kbd-pill">Enter</kbd> / <kbd className="kbd-pill">R</kbd> Review</span>
        {studyMode && <span className="shortcut-hint"><kbd className="kbd-pill">Esc</kbd> Exit</span>}
      </div>

      {/* Study Mode Single Card View */}
      {studyMode ? (
        <div className="study-session-view">
          {cardsToDisplay.length === 0 ? (
            <div className="study-complete-card">
              <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🎉</div>
              <h4 style={{ color: 'var(--text-main)', margin: '0 0 0.5rem 0' }}>
                All Cards Completed!
              </h4>
              <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem', maxWidth: '300px', margin: '0 auto 1.25rem' }}>
                {showAll
                  ? 'You have reviewed all available flashcards in this topic.'
                  : 'You have cleared all flashcards due for review today. Great work!'}
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                <button className="btn" onClick={() => setStudyMode(false)}>
                  Back to Grid
                </button>
                {!showAll && (
                  <button className="btn btn-primary" onClick={onToggleShowAll}>
                    Review All Cards
                  </button>
                )}
              </div>
            </div>
          ) : (
            activeCard && (
              <div className="study-card-container">
                {/* Progress Bar & Counter */}
                <div className="study-progress-header">
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                    Card {activeIndex + 1} of {cardsToDisplay.length}
                  </span>
                  <div className="study-progress-track">
                    <div
                      className="study-progress-fill"
                      style={{ width: `${((activeIndex + 1) / cardsToDisplay.length) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Interactive Flippable Study Card */}
                <div
                  className={`card-scene study-card-scene ${flippedIds.has(activeCard.id) ? 'is-flipped' : ''}`}
                  onClick={() => toggleFlip(activeCard.id)}
                  tabIndex={0}
                  role="button"
                  aria-pressed={flippedIds.has(activeCard.id)}
                  aria-label={flippedIds.has(activeCard.id) ? 'Flashcard answer' : 'Flashcard question'}
                >
                  <div className="card-flipper">
                    {/* Front Side */}
                    <div className="card-face card-face-front study-card-face">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="status-badge status-active" style={{ fontSize: '0.7rem' }}>
                          {TOPIC_LABELS[activeCard.topic] || 'General'}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                          Reviewed {activeCard.review_count || 0}x
                        </span>
                      </div>

                      <div className="study-card-content">
                        {activeCard.front}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="study-flip-hint">
                          Press <kbd className="kbd-pill">Space</kbd> or click to reveal answer ↺
                        </span>
                        <button
                          className="btn-danger-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Archive this card?')) onDeleteCard(activeCard.id);
                          }}
                          title="Archive card (Shift + Backspace)"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {/* Back Side */}
                    <div className="card-face card-face-back study-card-face">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--accent-blue)', fontWeight: 600, textTransform: 'uppercase' }}>
                          Answer / Explanation
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                          Interval: {activeCard.interval || 7} days
                        </span>
                      </div>

                      <div className="study-card-content" style={{ whiteSpace: 'pre-wrap' }}>
                        {activeCard.back}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <button
                          className="btn btn-primary"
                          style={{ fontSize: '0.8rem', padding: '0.35rem 0.8rem' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReviewActive(activeCard.id);
                          }}
                          disabled={isSubmitting}
                        >
                          ✓ Mark Reviewed <kbd className="kbd-pill" style={{ marginLeft: '4px' }}>Enter</kbd>
                        </button>

                        <span className="study-flip-hint">
                          <kbd className="kbd-pill">Space</kbd> flip back ↺
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Study Navigation Controls */}
                <div className="study-controls">
                  <button
                    className="btn"
                    onClick={handlePrevCard}
                    disabled={cardsToDisplay.length <= 1}
                    style={{ fontSize: '0.8rem' }}
                  >
                    ← Previous
                  </button>
                  <button
                    className="btn"
                    onClick={() => toggleFlip(activeCard.id)}
                    style={{ fontSize: '0.8rem' }}
                  >
                    {flippedIds.has(activeCard.id) ? 'Show Question' : 'Show Answer'}
                  </button>
                  <button
                    className="btn"
                    onClick={handleNextCard}
                    disabled={cardsToDisplay.length <= 1}
                    style={{ fontSize: '0.8rem' }}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      ) : (
        /* Standard Grid View */
        <div className="flashcard-grid" ref={gridContainerRef}>
          {cardsToDisplay.length === 0 ? (
            <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
              {showAll ? 'No flashcards created yet.' : '🎉 No cards due for review today!'}
            </div>
          ) : (
            cardsToDisplay.map((card, idx) => {
              const isFlipped = flippedIds.has(card.id);
              const isActive = idx === activeIndex;
              const topicName = TOPIC_LABELS[card.topic] || 'General';

              return (
                <div
                  key={card.id}
                  className={`card-scene ${isFlipped ? 'is-flipped' : ''} ${isActive ? 'is-active-card' : ''}`}
                  onClick={() => {
                    setActiveIndex(idx);
                    toggleFlip(card.id);
                  }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isFlipped}
                  aria-label={isFlipped ? 'Flashcard answer' : 'Flashcard question'}
                >
                  <div className="card-flipper">
                    {/* Front Side */}
                    <div className="card-face card-face-front">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="status-badge status-active" style={{ fontSize: '0.65rem' }}>
                          {topicName}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                          Reviewed {card.review_count || 0}x
                        </span>
                      </div>

                      <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-main)', margin: '0.5rem 0' }}>
                        {card.front}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Click to reveal answer ↺
                        </span>
                        <button
                          className="btn-danger-icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Archive this card?')) onDeleteCard(card.id);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {/* Back Side */}
                    <div className="card-face card-face-back">
                      <div style={{ fontSize: '0.72rem', color: 'var(--accent-blue)', fontWeight: 600, textTransform: 'uppercase' }}>
                        Answer / Explanation
                      </div>

                      <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', margin: '0.5rem 0', whiteSpace: 'pre-wrap' }}>
                        {card.back}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <button
                          className="btn btn-primary"
                          style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReviewActive(card.id);
                          }}
                          disabled={isSubmitting}
                        >
                          ✓ Mark Reviewed ({card.interval || 7}d)
                        </button>

                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Click to flip back ↺
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Floating FAB Button */}
      <button className="fab-add-card" onClick={onOpenAddModal}>
        + Card
      </button>
    </div>
  );
}
