// components/PollsPredictions.jsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { BarChart3, TrendingUp, Clock, Users, Check, X, Plus, Minus } from "lucide-react";

// ============= POLLS =============
export function PollCreator({ streamId, socket }) {
  const [isCreating, setIsCreating] = useState(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [duration, setDuration] = useState(60);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const addOption = useCallback(() => {
    if (options.length < 5) {
      setOptions(prev => [...prev, ""]);
    }
  }, [options.length]);

  const removeOption = useCallback((index) => {
    if (options.length > 2) {
      setOptions(prev => prev.filter((_, i) => i !== index));
    }
  }, [options.length]);

  const updateOption = useCallback((index, value) => {
    setOptions(prev => prev.map((opt, i) => i === index ? value : opt));
  }, []);

  const submitPoll = useCallback(() => {
    const validOptions = options.filter(opt => opt.trim());
    if (!question.trim() || validOptions.length < 2) return;

    socket?.emit("create-poll", {
      streamId,
      question,
      options: validOptions.map(opt => ({ text: opt, votes: 0 })),
      duration
    });

    setIsSubmitted(true);
    setTimeout(() => {
      setIsCreating(false);
      setIsSubmitted(false);
      setQuestion("");
      setOptions(["", ""]);
    }, 2000);
  }, [question, options, duration, streamId, socket]);

  return (
    <div className="bg-gray-900 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-blue-400" />
          Polls
        </h3>
        <button
          onClick={() => setIsCreating(!isCreating)}
          className="text-sm text-blue-400 hover:text-blue-300"
        >
          {isCreating ? "Cancel" : "+ New Poll"}
        </button>
      </div>

      {isCreating && (
        <div className="space-y-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question..."
            className="w-full p-2 bg-gray-800 rounded-lg text-sm"
            maxLength={120}
          />

          {options.map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="text-gray-500 text-sm w-5">{index + 1}.</span>
              <input
                type="text"
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                placeholder={`Option ${index + 1}`}
                className="flex-1 p-2 bg-gray-800 rounded-lg text-sm"
                maxLength={60}
              />
              {options.length > 2 && (
                <button
                  onClick={() => removeOption(index)}
                  className="text-gray-500 hover:text-red-400"
                >
                  <Minus className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}

          {options.length < 5 && (
            <button onClick={addOption} className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
              <Plus className="w-3 h-3" /> Add Option
            </button>
          )}

          <div>
            <label className="text-xs text-gray-400">Duration</label>
            <div className="flex gap-1 mt-1">
              {[30, 60, 120, 300].map(secs => (
                <button
                  key={secs}
                  onClick={() => setDuration(secs)}
                  className={`px-3 py-1 rounded-full text-xs transition-colors ${
                    duration === secs ? "bg-blue-500 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                  }`}
                >
                  {secs >= 60 ? `${secs / 60}m` : `${secs}s`}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={submitPoll}
            disabled={isSubmitted || !question.trim() || options.filter(o => o.trim()).length < 2}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 rounded-lg text-sm font-medium transition-colors"
          >
            {isSubmitted ? "✓ Poll Created!" : "Create Poll"}
          </button>
        </div>
      )}
    </div>
  );
}

export function PollViewer({ streamId, socket, userId }) {
  const [activePoll, setActivePoll] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);

  useEffect(() => {
    if (!socket || !streamId) return;

    const handlePollStart = (poll) => {
      setActivePoll(poll);
      setHasVoted(false);
    };

    const handlePollUpdate = (poll) => {
      setActivePoll(prev => prev?.id === poll.id ? poll : prev);
    };

    const handlePollEnd = () => {
      setActivePoll(null);
      setHasVoted(false);
    };

    socket.on("poll-started", handlePollStart);
    socket.on("poll-updated", handlePollUpdate);
    socket.on("poll-ended", handlePollEnd);

    return () => {
      socket.off("poll-started", handlePollStart);
      socket.off("poll-updated", handlePollUpdate);
      socket.off("poll-ended", handlePollEnd);
    };
  }, [socket, streamId]);

  const vote = useCallback((optionIndex) => {
    if (hasVoted || !activePoll) return;
    
    socket?.emit("poll-vote", {
      streamId,
      pollId: activePoll.id,
      optionIndex
    });
    setHasVoted(true);
  }, [hasVoted, activePoll, streamId, socket]);

  if (!activePoll) return null;

  const totalVotes = activePoll.options.reduce((sum, opt) => sum + opt.votes, 0);
  const timeLeft = Math.max(0, Math.floor((activePoll.endsAt - Date.now()) / 1000));

  return (
    <div className="bg-gray-900/95 backdrop-blur-sm rounded-xl p-4 border border-blue-500/30">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-bold text-sm flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-blue-400" />
          Live Poll
        </h4>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Users className="w-3 h-3" />
          {totalVotes} votes
          <Clock className="w-3 h-3 ml-2" />
          {timeLeft}s
        </div>
      </div>

      <p className="font-medium mb-3">{activePoll.question}</p>

      <div className="space-y-2">
        {activePoll.options.map((option, index) => {
          const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
          const isLeading = option.votes === Math.max(...activePoll.options.map(o => o.votes));

          return (
            <button
              key={index}
              onClick={() => vote(index)}
              disabled={hasVoted}
              className={`w-full relative p-3 rounded-lg border text-left transition-all overflow-hidden ${
                hasVoted && isLeading 
                  ? "border-green-500 bg-green-500/10" 
                  : hasVoted 
                    ? "border-gray-700 bg-gray-800/50" 
                    : "border-gray-700 hover:border-blue-500 bg-gray-800/50 hover:bg-gray-800"
              }`}
            >
              {/* Progress bar */}
              {hasVoted && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                    isLeading ? "bg-green-500/20" : "bg-gray-700/50"
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              )}
              
              <div className="relative flex items-center justify-between">
                <span className="text-sm">{option.text}</span>
                {hasVoted && (
                  <span className="text-sm font-bold text-gray-400">
                    {percentage.toFixed(0)}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============= PREDICTIONS =============
export function PredictionCreator({ streamId, socket }) {
  const [isCreating, setIsCreating] = useState(false);
  const [question, setQuestion] = useState("");
  const [outcomes, setOutcomes] = useState([
    { text: "", color: "blue" },
    { text: "", color: "red" }
  ]);
  const [duration, setDuration] = useState(120);
  const [lockTime, setLockTime] = useState(30); // Lock predictions before end

  const COLORS = [
    { id: "blue", bg: "bg-blue-500", text: "text-blue-400", light: "bg-blue-500/20" },
    { id: "red", bg: "bg-red-500", text: "text-red-400", light: "bg-red-500/20" },
    { id: "green", bg: "bg-green-500", text: "text-green-400", light: "bg-green-500/20" },
    { id: "purple", bg: "bg-purple-500", text: "text-purple-400", light: "bg-purple-500/20" },
  ];

  const updateOutcome = useCallback((index, field, value) => {
    setOutcomes(prev => prev.map((out, i) => i === index ? { ...out, [field]: value } : out));
  }, []);

  const submitPrediction = useCallback(() => {
    if (!question.trim() || outcomes.some(o => !o.text.trim())) return;

    socket?.emit("create-prediction", {
      streamId,
      question,
      outcomes: outcomes.map(o => ({ ...o, points: 0, channelPoints: 0 })),
      duration,
      lockTime
    });

    setIsCreating(false);
    setQuestion("");
    setOutcomes([
      { text: "", color: "blue" },
      { text: "", color: "red" }
    ]);
  }, [question, outcomes, duration, lockTime, streamId, socket]);

  return (
    <div className="bg-gray-900 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-green-400" />
          Predictions
        </h3>
        <button
          onClick={() => setIsCreating(!isCreating)}
          className="text-sm text-green-400 hover:text-green-300"
        >
          {isCreating ? "Cancel" : "+ New Prediction"}
        </button>
      </div>

      {isCreating && (
        <div className="space-y-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="What will happen?"
            className="w-full p-2 bg-gray-800 rounded-lg text-sm"
            maxLength={120}
          />

          {outcomes.map((outcome, index) => {
            const colorData = COLORS.find(c => c.id === outcome.color);
            return (
              <div key={index} className={`flex items-center gap-2 p-2 rounded-lg ${colorData?.light}`}>
                <div className="flex gap-1">
                  {COLORS.map(color => (
                    <button
                      key={color.id}
                      onClick={() => updateOutcome(index, "color", color.id)}
                      className={`w-5 h-5 rounded-full ${color.bg} ${
                        outcome.color === color.id ? "ring-2 ring-white" : ""
                      }`}
                    />
                  ))}
                </div>
                <input
                  type="text"
                  value={outcome.text}
                  onChange={(e) => updateOutcome(index, "text", e.target.value)}
                  placeholder={`Outcome ${index + 1}`}
                  className="flex-1 p-2 bg-gray-800 rounded-lg text-sm"
                  maxLength={40}
                />
              </div>
            );
          })}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-400">Duration</label>
              <select 
                value={duration} 
                onChange={(e) => setDuration(parseInt(e.target.value))}
                className="w-full p-2 bg-gray-800 rounded-lg text-sm mt-1"
              >
                <option value={60}>1 min</option>
                <option value={120}>2 min</option>
                <option value={300}>5 min</option>
                <option value={600}>10 min</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400">Lock before end</label>
              <select 
                value={lockTime} 
                onChange={(e) => setLockTime(parseInt(e.target.value))}
                className="w-full p-2 bg-gray-800 rounded-lg text-sm mt-1"
              >
                <option value={10}>10s</option>
                <option value={30}>30s</option>
                <option value={60}>1 min</option>
              </select>
            </div>
          </div>

          <button
            onClick={submitPrediction}
            disabled={!question.trim() || outcomes.some(o => !o.text.trim())}
            className="w-full py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 rounded-lg text-sm font-medium transition-colors"
          >
            Create Prediction
          </button>
        </div>
      )}
    </div>
  );
}

export function PredictionViewer({ streamId, socket, userId, points }) {
  const [activePrediction, setActivePrediction] = useState(null);
  const [userPrediction, setUserPrediction] = useState(null);
  const [wagerAmount, setWagerAmount] = useState(100);
  const [showWagerInput, setShowWagerInput] = useState(null);

  useEffect(() => {
    if (!socket || !streamId) return;

    const handlePredictionStart = (prediction) => {
      setActivePrediction(prediction);
      setUserPrediction(null);
      setShowWagerInput(null);
    };

    const handlePredictionUpdate = (prediction) => {
      setActivePrediction(prev => prev?.id === prediction.id ? prediction : prev);
    };

    const handlePredictionEnd = (result) => {
      if (userPrediction) {
        const won = userPrediction.outcomeIndex === result.winningOutcomeIndex;
        // Show result notification
        if (won) {
          const winnings = Math.floor(userPrediction.amount * result.multiplier);
          // Emit points earned event
        }
      }
      setTimeout(() => {
        setActivePrediction(null);
        setUserPrediction(null);
      }, 5000);
    };

    socket.on("prediction-started", handlePredictionStart);
    socket.on("prediction-updated", handlePredictionUpdate);
    socket.on("prediction-ended", handlePredictionEnd);

    return () => {
      socket.off("prediction-started", handlePredictionStart);
      socket.off("prediction-updated", handlePredictionUpdate);
      socket.off("prediction-ended", handlePredictionEnd);
    };
  }, [socket, streamId, userPrediction]);

  const placeBet = useCallback((outcomeIndex) => {
    if (!activePrediction || points < wagerAmount) return;
    
    socket?.emit("prediction-bet", {
      streamId,
      predictionId: activePrediction.id,
      outcomeIndex,
      amount: wagerAmount
    });
    
    setUserPrediction({ outcomeIndex, amount: wagerAmount });
    setShowWagerInput(null);
  }, [activePrediction, points, wagerAmount, streamId, socket]);

  if (!activePrediction) return null;

  const isLocked = activePrediction.status === "locked";
  const isResolved = activePrediction.status === "resolved";
  const totalPoints = activePrediction.outcomes.reduce((sum, o) => sum + o.channelPoints, 0);

  const getColorClasses = (colorId) => {
    const colors = {
      blue: { bg: "bg-blue-500", text: "text-blue-400", light: "bg-blue-500/20", border: "border-blue-500" },
      red: { bg: "bg-red-500", text: "text-red-400", light: "bg-red-500/20", border: "border-red-500" },
      green: { bg: "bg-green-500", text: "text-green-400", light: "bg-green-500/20", border: "border-green-500" },
      purple: { bg: "bg-purple-500", text: "text-purple-400", light: "bg-purple-500/20", border: "border-purple-500" },
    };
    return colors[colorId] || colors.blue;
  };

  return (
    <div className="bg-gray-900/95 backdrop-blur-sm rounded-xl p-4 border border-green-500/30">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-bold text-sm flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-green-400" />
          Prediction
        </h4>
        <div className="flex items-center gap-2 text-xs">
          {isLocked && !isResolved && (
            <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded-full">LOCKED</span>
          )}
          {isResolved && (
            <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full">RESOLVED</span>
          )}
        </div>
      </div>

      <p className="font-medium mb-3">{activePrediction.question}</p>

      {/* Outcomes */}
      <div className="space-y-2">
        {activePrediction.outcomes.map((outcome, index) => {
          const colors = getColorClasses(outcome.color);
          const percentage = totalPoints > 0 ? (outcome.channelPoints / totalPoints) * 100 : 50;
          const isWinner = isResolved && index === activePrediction.winningOutcomeIndex;
          const isUserPick = userPrediction?.outcomeIndex === index;

          return (
            <div key={index} className={`relative rounded-lg border overflow-hidden ${isWinner ? colors.border : "border-gray-700"}`}>
              {/* Progress bar */}
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-500 ${colors.light}`}
                style={{ width: `${percentage}%` }}
              />
              
              <div className="relative p-3">
                {showWagerInput === index ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={wagerAmount}
                      onChange={(e) => setWagerAmount(parseInt(e.target.value) || 0)}
                      className="flex-1 p-1 bg-gray-800 rounded text-sm"
                      min="10"
                      max={points}
                    />
                    <button onClick={() => placeBet(index)} className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-sm">
                      Bet
                    </button>
                    <button onClick={() => setShowWagerInput(null)} className="px-2 py-1 bg-gray-700 rounded text-sm">
                      ×
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => !userPrediction && !isLocked && !isResolved && setShowWagerInput(index)}
                    disabled={!!userPrediction || isLocked || isResolved}
                    className="w-full flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${colors.bg}`} />
                      <span className={`font-medium text-sm ${isWinner ? colors.text : ""}`}>{outcome.text}</span>
                      {isUserPick && (
                        <span className="text-xs text-gray-400">
                          ({userPrediction.amount} pts)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {isWinner && <span className="text-green-400 text-sm">✓ Winner!</span>}
                      <span className="text-sm text-gray-400">{percentage.toFixed(0)}%</span>
                    </div>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* User's prediction status */}
      {userPrediction && !isResolved && (
        <div className="mt-2 p-2 bg-gray-800 rounded-lg text-xs text-gray-400">
          You predicted: {activePrediction.outcomes[userPrediction.outcomeIndex]?.text} ({userPrediction.amount} pts)
        </div>
      )}

      {/* Quick wager buttons when showing input */}
      {showWagerInput !== null && (
        <div className="flex gap-1 mt-2">
          {[10, 50, 100, 500, 1000].filter(a => a <= points).map(amount => (
            <button
              key={amount}
              onClick={() => setWagerAmount(amount)}
              className={`px-2 py-1 rounded text-xs ${
                wagerAmount === amount ? "bg-yellow-500 text-black" : "bg-gray-800 text-gray-400"
              }`}
            >
              {amount}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
