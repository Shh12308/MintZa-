import React from "react";
import { BarChart2 } from "lucide-react";

export default function PollView({ poll, onVote, fromSelf }) {
  if (!poll) return null;

  return (
    <div className="min-w-[220px]">
      <p className="font-bold text-sm mb-2.5 text-[var(--text-primary)]">{poll.question}</p>
      <div className="space-y-1.5">
        {poll.options.map((opt, i) => {
          const votes = Object.values(poll.voters || {}).filter(v => v === i).length;
          const pct = poll.totalVotes > 0 ? Math.round((votes / poll.totalVotes) * 100) : 0;
          return (
            <button
              key={i}
              onClick={() => !fromSelf && onVote(i)}
              disabled={fromSelf}
              className="relative w-full text-left rounded-xl p-2.5 overflow-hidden border border-[var(--border-color)] transition-all"
              style={{ background: "var(--bg-primary)" }}
            >
              <div
                className="absolute inset-0 opacity-20 transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: "linear-gradient(90deg, var(--accent-color), var(--accent-hover))",
                }}
              />
              <div className="relative flex justify-between z-10 text-xs font-medium text-[var(--text-secondary)]">
                <span>{opt}</span>
                <span>{pct}%</span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] mt-2 flex items-center gap-1 text-[var(--text-dim)]">
        <BarChart2 size={10} /> {poll.totalVotes} vote{poll.totalVotes !== 1 ? "s" : ""} · {poll.duration}
      </p>
    </div>
  );
}
