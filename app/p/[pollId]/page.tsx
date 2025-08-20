"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  Check,
  Users,
  Calendar,
  Clock,
  X,
  AlertTriangle,
  Clipboard,
  ClockIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

interface Poll {
  id: string;
  title: string;
  allow_multiple: boolean;
  max_votes: number | null;
  expires_at: string | null;
  created_at: string;
}

interface PollOption {
  id: string;
  text: string;
  poll_id: string;
  vote_count: number;
}

interface UserVote {
  id: string;
  poll_id: string;
  option_id: string;
  voter_name: string;
  voter_uid: string;
}

interface RateLimit {
  actions: number;
  resetTime: number;
}

export default function PollPage() {
  console.log("[v0] PollPage component loading");

  const params = useParams();
  const pollId = params.pollId as string;

  const [poll, setPoll] = useState<Poll | null>(null);
  const [options, setOptions] = useState<PollOption[]>([]);
  const [userVotes, setUserVotes] = useState<string[]>([]);
  const [voterName, setVoterName] = useState("");
  const [voterUid, setVoterUid] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isVoting, setIsVoting] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [totalVotes, setTotalVotes] = useState(0);
  const [showCopiedMessage, setShowCopiedMessage] = useState(false);

  const [rateLimit, setRateLimit] = useState<RateLimit>({
    actions: 0,
    resetTime: 0,
  });
  const [showRateLimitWarning, setShowRateLimitWarning] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);

  const supabase = createClient();

  const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute in milliseconds

  const getRateLimit = () => {
    return options.length * 2; // Allow votes + deletions equal to number of options * 2
  };

  const isRateLimited = () => {
    const now = Date.now();
    const limit = getRateLimit();

    // Reset if time window has passed
    if (now > rateLimit.resetTime) {
      setRateLimit({ actions: 0, resetTime: now + RATE_LIMIT_WINDOW });
      return false;
    }

    return rateLimit.actions >= limit;
  };

  const incrementRateLimit = () => {
    const now = Date.now();

    if (now > rateLimit.resetTime) {
      // Reset window
      setRateLimit({ actions: 1, resetTime: now + RATE_LIMIT_WINDOW });
    } else {
      // Increment counter
      setRateLimit((prev) => ({ ...prev, actions: prev.actions + 1 }));
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (showRateLimitWarning) {
      interval = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(
          0,
          Math.ceil((rateLimit.resetTime - now) / 1000)
        );
        setTimeRemaining(remaining);

        if (remaining === 0) {
          setShowRateLimitWarning(false);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [showRateLimitWarning, rateLimit.resetTime]);

  useEffect(() => {
    let uid = localStorage.getItem("voter_uid");
    if (!uid) {
      uid =
        "voter_" + Math.random().toString(36).substr(2, 9) + "_" + Date.now();
      localStorage.setItem("voter_uid", uid);
    }
    setVoterUid(uid);

    const storedName = localStorage.getItem("voter_name");
    if (storedName) {
      setVoterName(storedName);
    } else {
      setShowNameModal(true);
    }
  }, []);

  useEffect(() => {
    if (!pollId || !voterUid) return;
    console.log("[v0] Loading poll data for:", pollId);
    loadPollData();
  }, [pollId, voterUid]);

  const loadPollData = async () => {
    try {
      console.log("[v0] Fetching poll data...");
      const { data: pollData, error: pollError } = await supabase
        .from("polls")
        .select("*")
        .eq("id", pollId)
        .single();

      if (pollError) throw pollError;
      setPoll(pollData);
      console.log("[v0] Poll data loaded:", pollData);

      const { data: optionsData, error: optionsError } = await supabase
        .from("poll_options")
        .select(
          `
          *,
          votes(count)
        `
        )
        .eq("poll_id", pollId);

      if (optionsError) throw optionsError;

      const optionsWithCounts = optionsData.map((option) => ({
        ...option,
        vote_count: option.votes?.[0]?.count || 0,
      }));

      setOptions(optionsWithCounts);
      console.log("[v0] Options loaded:", optionsWithCounts);

      const total = optionsWithCounts.reduce(
        (sum, option) => sum + option.vote_count,
        0
      );
      setTotalVotes(total);

      const { data: userVotesData, error: votesError } = await supabase
        .from("votes")
        .select("option_id, voter_name")
        .eq("poll_id", pollId)
        .eq("voter_uid", voterUid);

      if (votesError) throw votesError;

      if (userVotesData && userVotesData.length > 0) {
        setUserVotes(userVotesData.map((vote) => vote.option_id));
        setVoterName(userVotesData[0].voter_name);
        console.log("[v0] User votes loaded:", userVotesData);
      }
    } catch (error) {
      console.error("[v0] Error loading poll:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptionClick = async (optionId: string) => {
    if (isVoting || !voterName.trim()) {
      if (!voterName.trim()) {
        setShowNameModal(true);
      }
      return;
    }

    const isExpired =
      poll?.expires_at && new Date(poll.expires_at) < new Date();
    if (isExpired) return;

    if (isRateLimited()) {
      setShowRateLimitWarning(true);
      const now = Date.now();
      setTimeRemaining(Math.ceil((rateLimit.resetTime - now) / 1000));
      return;
    }

    const isCurrentlyVoted = userVotes.includes(optionId);

    if (isCurrentlyVoted) {
      await removeVoteForOption(optionId);
      return;
    }

    if (!poll?.allow_multiple && userVotes.length > 0) {
      return;
    }

    await addVoteForOption(optionId);
  };

  const addVoteForOption = async (optionId: string) => {
    setIsVoting(true);
    try {
      const { error } = await supabase.from("votes").insert({
        poll_id: pollId,
        option_id: optionId,
        voter_name: voterName.trim(),
        voter_uid: voterUid,
      });

      if (error) throw error;

      incrementRateLimit();

      setUserVotes([...userVotes, optionId]);
      await loadPollData();
    } catch (error) {
      console.error("Error adding vote:", error);
      alert("Error submitting vote. Please try again.");
    } finally {
      setIsVoting(false);
    }
  };

  const removeVoteForOption = async (optionId: string) => {
    console.log("[v0] Removing vote for option:", optionId);
    setIsVoting(true);
    try {
      const { error } = await supabase
        .from("votes")
        .delete()
        .eq("poll_id", pollId)
        .eq("voter_uid", voterUid)
        .eq("option_id", optionId);

      if (error) throw error;

      incrementRateLimit();

      setUserVotes(userVotes.filter((id) => id !== optionId));
      await loadPollData();
    } catch (error) {
      console.error("Error removing vote:", error);
      alert("Error removing vote. Please try again.");
    } finally {
      setIsVoting(false);
    }
  };

  const handleNameSubmit = () => {
    if (!voterName.trim()) return;
    localStorage.setItem("voter_name", voterName.trim());
    setShowNameModal(false);
  };

  const isExpired = poll?.expires_at && new Date(poll.expires_at) < new Date();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading poll...</div>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Poll not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {showNameModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border-2 border-gray-700">
            <h3 className="text-white text-xl font-bold mb-4 text-center">
              Enter Your Name
            </h3>
            <p className="text-gray-400 text-sm mb-4 text-center">
              We need your name to track your votes
            </p>
            <input
              type="text"
              value={voterName}
              onChange={(e) => setVoterName(e.target.value)}
              placeholder="Your name"
              className="w-full p-3 rounded-xl border-2 border-gray-600 focus:border-purple-500 focus:outline-none bg-gray-700 text-white placeholder-gray-400 mb-4"
              onKeyPress={(e) => e.key === "Enter" && handleNameSubmit()}
              autoFocus
            />
            <button
              onClick={handleNameSubmit}
              disabled={!voterName.trim()}
              className="w-full bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition-all"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto pt-8 px-4">
        <div className="bg-gray-800 shadow-2xl border-2 border-gray-700 rounded-2xl overflow-hidden">
          <div className="bg-purple-600 text-white p-6">
            <div className="flex items-center justify-center mb-4">
              <Clock className="w-8 h-8 mr-3" />
              <h1 className="text-3xl font-bold">Poll</h1>
            </div>
            <h2 className="text-xl text-center">{poll.title}</h2>
            {voterName && (
              <p className="text-purple-200 text-center mt-2">
                Voting as: {voterName}
              </p>
            )}
          </div>

          <div className="p-6 border-b border-gray-700">
            <div className="flex flex-wrap gap-4 text-sm text-gray-400">
              <div className="flex items-center">
                <Users className="w-4 h-4 mr-2" />
                {totalVotes} votes
              </div>
              {poll.allow_multiple && (
                <div className="flex items-center">
                  <Check className="w-4 h-4 mr-2" />
                  Multiple selections allowed
                </div>
              )}
              {poll.expires_at && (
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Expires: {new Date(poll.expires_at).toLocaleDateString()}
                </div>
              )}
              {isExpired && (
                <div className="flex items-center text-red-400">
                  <Clock className="w-4 h-4 mr-2" />
                  Expired
                </div>
              )}

              <div className="flex items-center ml-auto">
                <button
                  className="ml-auto text-gray-400 hover:text-purple-400 transition-colors cursor-pointer"
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `${window.location.origin}/p/${pollId}`
                    );
                    setShowCopiedMessage(true);
                    setTimeout(() => {
                      setShowCopiedMessage(false);
                    }, 2000);
                  }}
                >
                  <Clipboard className="w-4 h-4 mr-2" />
                </button>
                <span className="text-gray-400">Share Poll</span>
              </div>
            </div>
          </div>

          {showRateLimitWarning && (
            <div className="p-4 mx-6 mt-6 bg-orange-500/20 border-2 border-orange-500 rounded-xl">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5 text-orange-400 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-orange-400 font-medium">
                    Rate limit exceeded!
                  </p>
                  <p className="text-orange-300 text-sm">
                    You can perform {getRateLimit()} actions per minute. Please
                    wait {timeRemaining} seconds.
                  </p>
                </div>
              </div>
            </div>
          )}

          {showCopiedMessage && (
            <div className="p-4 mx-6 mt-6 bg-green-500/20 border-2 border-green-500 rounded-xl">
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0" />
                <p className="text-green-400 font-medium">
                  Poll link copied to clipboard!
                </p>
              </div>
            </div>
          )}

          <div className="p-6 space-y-4">
            {options.map((option) => {
              const isVoted = userVotes.includes(option.id);
              const percentage =
                totalVotes > 0 ? (option.vote_count / totalVotes) * 100 : 0;
              const canClickOption =
                !isExpired && voterName.trim() && !isVoting;
              const canVoteForThis =
                canClickOption &&
                !isVoted &&
                (poll?.allow_multiple || userVotes.length === 0);
              const canRemoveThis = canClickOption && isVoted;

              return (
                <div
                  key={option.id}
                  onClick={() => handleOptionClick(option.id)}
                  className={`relative p-4 rounded-xl border-2 transition-all ${
                    isVoted
                      ? "border-green-500 bg-green-500/20 cursor-pointer hover:border-red-400"
                      : canVoteForThis
                      ? "border-gray-600 hover:border-purple-400 bg-gray-700 cursor-pointer"
                      : "border-gray-600 bg-gray-700 cursor-not-allowed opacity-75"
                  }`}
                >
                  <div
                    className="absolute inset-0 bg-gray-600/30 rounded-xl transition-all"
                    style={{ width: `${percentage}%` }}
                  />

                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {isVoted ? (
                        <div className="flex items-center space-x-2">
                          <Check className="w-5 h-5 text-green-400" />
                          {/* <X className="w-4 h-4 text-red-400 opacity-60" /> */}
                        </div>
                      ) : null}
                      <span className="text-white font-medium">
                        {option.text}
                      </span>
                    </div>
                    <div className="text-gray-300 text-sm">
                      {option.vote_count} ({percentage.toFixed(1)}%)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-6 border-t border-gray-700">
            {isExpired ? (
              <div className="text-center text-red-400 font-medium">
                This poll has expired and is no longer accepting votes.
              </div>
            ) : !poll?.allow_multiple && userVotes.length > 0 ? (
              <div className="text-center text-gray-400">
                <p className="font-medium text-green-400 mb-2">
                  You have voted!
                </p>
                <p className="text-sm">
                  Click your selected option to remove your vote and choose a
                  different one.
                </p>
              </div>
            ) : poll?.allow_multiple ? (
              <div className="text-center text-gray-400 text-sm">
                <p>
                  Click options to vote instantly. Click again to remove votes.
                </p>
                <p className="mt-1">Multiple selections allowed.</p>
                <p className="mt-2 text-xs text-gray-500">
                  Rate limit: {getRateLimit()} actions per minute (
                  {rateLimit.actions}/{getRateLimit()} used)
                </p>
              </div>
            ) : (
              <div className="text-center text-gray-400 text-sm">
                <p>Click an option to vote instantly.</p>
                <p className="mt-2 text-xs text-gray-500">
                  Rate limit: {getRateLimit()} actions per minute (
                  {rateLimit.actions}/{getRateLimit()} used)
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
