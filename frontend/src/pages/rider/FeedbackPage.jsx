import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, AlertTriangle, CheckCircle, ChevronRight } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { feedbackService } from '../../services/driverService';
import { useRide } from '../../context/RideContext';

const ISSUE_TYPES = [
  { value: 'rash_driving', label: '🚨 Rash Driving', desc: 'Dangerous or aggressive driving' },
  { value: 'late_arrival', label: '⏰ Late Arrival', desc: 'Driver arrived much later than ETA' },
  { value: 'misbehavior', label: '😠 Misbehavior', desc: 'Rude or inappropriate conduct' },
  { value: 'wrong_route', label: '🗺️ Wrong Route', desc: 'Took an unexpected or longer route' },
];

export default function FeedbackPage() {
  const { rideId } = useParams();
  const navigate = useNavigate();
  const { clearRide } = useRide();

  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(null);
  const [hadIssue, setHadIssue] = useState(false);
  const [selectedIssues, setSelectedIssues] = useState([]);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const toggleIssue = (val) => {
    setSelectedIssues((prev) =>
      prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await feedbackService.submit({
        rideId,
        rating,
        hadIssue,
        issueTypes: hadIssue ? selectedIssues : [],
        comment,
      });
      setSubmitted(true);
      clearRide();
      setTimeout(() => navigate('/rider'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit feedback.');
    } finally {
      setLoading(false);
    }
  };

  const displayRating = hoveredRating || rating;

  if (submitted) {
    return (
      <div className="min-h-screen bg-surface-900 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center px-4 pt-16">
          <div className="text-center max-w-sm animate-slide-up">
            <div className="w-20 h-20 bg-emerald-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-white font-bold text-2xl mb-2">Thank you!</h2>
            <p className="text-slate-400">Your feedback helps make SafeRide safer for everyone.</p>
            <p className="text-slate-500 text-sm mt-4">Returning to dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-900 flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-start justify-center px-4 pt-24 pb-10">
        <div className="w-full max-w-lg space-y-5 animate-slide-up">
          <div>
            <h1 className="text-white font-bold text-2xl">Rate Your Ride</h1>
            <p className="text-slate-400 text-sm mt-1">Your feedback helps improve driver quality and platform safety.</p>
          </div>

          <form onSubmit={handleSubmit} id="feedback-form" className="space-y-5">
            {/* Star Rating */}
            <div className="glass-card rounded-2xl p-5">
              <p className="text-slate-300 font-medium mb-4">How was your experience?</p>
              <div className="flex items-center justify-center gap-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    id={`star-${star}`}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(null)}
                    onClick={() => setRating(star)}
                    className="transition-transform hover:scale-125 active:scale-95"
                  >
                    <Star
                      className={`w-10 h-10 transition-colors duration-150 ${
                        star <= displayRating ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-center text-slate-400 text-sm mt-3">
                {displayRating === 5 ? '⭐ Excellent!' : displayRating === 4 ? '😊 Good' : displayRating === 3 ? '😐 Okay' : displayRating === 2 ? '😔 Poor' : '😡 Very Bad'}
              </p>
            </div>

            {/* Issue Question */}
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-slate-300 font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Did you face any issues?
                </p>
                <button
                  type="button"
                  id="toggle-issue-btn"
                  onClick={() => { setHadIssue(!hadIssue); setSelectedIssues([]); }}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${hadIssue ? 'bg-red-500' : 'bg-slate-600'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${hadIssue ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>

              {hadIssue && (
                <div className="space-y-2 animate-fade-in">
                  <p className="text-slate-400 text-sm">Select all that apply:</p>
                  <div className="grid grid-cols-1 gap-2">
                    {ISSUE_TYPES.map((issue) => (
                      <button
                        key={issue.value}
                        type="button"
                        id={`issue-${issue.value}`}
                        onClick={() => toggleIssue(issue.value)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          selectedIssues.includes(issue.value)
                            ? 'border-red-500/50 bg-red-500/10 text-red-300'
                            : 'border-white/8 bg-white/3 text-slate-300 hover:border-white/15'
                        }`}
                      >
                        <p className="font-medium text-sm">{issue.label}</p>
                        <p className="text-slate-500 text-xs mt-0.5">{issue.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Comment */}
            <div className="glass-card rounded-2xl p-5">
              <label htmlFor="feedback-comment" className="block text-slate-300 font-medium mb-3">
                Additional comments <span className="text-slate-500 font-normal text-sm">(optional)</span>
              </label>
              <textarea
                id="feedback-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell us more about your experience..."
                rows={3}
                maxLength={500}
                className="input-field resize-none"
              />
              <p className="text-slate-600 text-xs mt-1 text-right">{comment.length}/500</p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-sm">
                {error}
              </div>
            )}

            <button
              id="submit-feedback-btn"
              type="submit"
              disabled={loading || (hadIssue && selectedIssues.length === 0)}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Submitting...</>
              ) : (
                <>Submit Feedback <ChevronRight className="w-4 h-4" /></>
              )}
            </button>

            <button
              type="button"
              id="skip-feedback-btn"
              onClick={() => { clearRide(); navigate('/rider'); }}
              className="w-full text-center text-slate-500 hover:text-slate-400 text-sm transition-colors py-2"
            >
              Skip for now
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
