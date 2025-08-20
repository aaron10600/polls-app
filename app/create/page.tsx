"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Calendar, Users, Settings } from "lucide-react";
import { createClient } from "@/lib/supabase";
import Navbar from "@/components/navbar";

export default function CreatePollPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [maxVotes, setMaxVotes] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const addOption = () => {
    setOptions([...options, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const createPoll = async () => {
    if (!title.trim() || options.some((opt) => !opt.trim())) {
      alert("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    const supabase = createClient();

    try {
      // Create poll
      const { data: poll, error: pollError } = await supabase
        .from("polls")
        .insert({
          title: title.trim(),
          allow_multiple: allowMultiple,
          max_votes: maxVotes ? parseInt(maxVotes) : null,
          expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        })
        .select()
        .single();

      if (pollError) throw pollError;

      // Create options
      const optionsData = options
        .filter((opt) => opt.trim())
        .map((opt) => ({
          text: opt.trim(),
          poll_id: poll.id,
        }));

      const { error: optionsError } = await supabase
        .from("poll_options")
        .insert(optionsData);

      if (optionsError) throw optionsError;

      router.push(`/p/${poll.id}`);
    } catch (error) {
      console.error("Error creating poll:", error);
      alert("Error creating poll. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar />

      <div className="max-w-md mx-auto pt-8 px-4">
        <div className="bg-gray-800 shadow-2xl border-2 border-gray-700 rounded-2xl overflow-hidden">
          <div className="bg-purple-600 text-white p-6">
            <div className="flex items-center justify-center">
              <Settings className="w-6 h-6 mr-3" />
              <h2 className="text-2xl font-bold">Create New Poll</h2>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Title */}
            <div className="space-y-3">
              <label className="text-xl font-bold text-white block">
                Poll Question
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What would you like to ask?"
                className="w-full text-lg p-4 rounded-xl border-2 border-gray-600 focus:border-purple-500 focus:outline-none bg-gray-700 text-white placeholder-gray-400 transition-colors"
              />
            </div>

            {/* Options */}
            <div className="space-y-4">
              <label className="text-xl font-bold text-white block">
                Answer Options
              </label>
              {options.map((option, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <input
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    className="flex-1 p-4 rounded-xl border-2 border-gray-600 focus:border-purple-500 focus:outline-none bg-gray-700 text-white placeholder-gray-400 transition-colors"
                  />
                  {options.length > 2 && (
                    <button
                      onClick={() => removeOption(index)}
                      className="bg-red-500 hover:bg-red-600 text-white p-3 rounded-xl shadow-md transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addOption}
                className="w-full border-2 border-dashed border-gray-600 hover:border-purple-500 hover:bg-gray-700 p-4 rounded-xl transition-colors flex items-center justify-center text-gray-400 hover:text-purple-400 font-medium"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Another Option
              </button>
            </div>

            {/* Settings */}
            <div className="space-y-4 bg-gray-700 p-5 rounded-xl border-2 border-gray-600">
              <h3 className="font-bold text-white text-lg">Poll Settings</h3>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Users className="w-5 h-5 text-gray-400" />
                  <label className="font-medium text-white">
                    Allow multiple selections
                  </label>
                </div>
                <button
                  onClick={() => setAllowMultiple(!allowMultiple)}
                  className={`w-14 h-8 rounded-full transition-colors ${
                    allowMultiple ? "bg-purple-500" : "bg-gray-600"
                  }`}
                >
                  <div
                    className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform ${
                      allowMultiple ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-2">
                <label className="font-medium text-white flex items-center">
                  <Users className="w-5 h-5 mr-2 text-gray-400" />
                  Maximum voters (optional)
                </label>
                <input
                  type="number"
                  value={maxVotes}
                  onChange={(e) => setMaxVotes(e.target.value)}
                  placeholder="No limit"
                  className="w-full p-3 rounded-xl border-2 border-gray-600 focus:border-purple-500 focus:outline-none bg-gray-800 text-white placeholder-gray-400"
                />
              </div>

              <div className="space-y-2">
                <label className="font-medium text-white flex items-center">
                  <Calendar className="w-5 h-5 mr-2 text-gray-400" />
                  Expiration date (optional)
                </label>
                <input
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full p-3 rounded-xl border-2 border-gray-600 focus:border-purple-500 focus:outline-none bg-gray-800 text-white"
                />
              </div>
            </div>

            <button
              onClick={createPoll}
              disabled={isLoading}
              className="w-full bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 text-white font-bold py-5 rounded-xl text-xl shadow-lg transform transition-all duration-200 hover:scale-105 hover:-translate-y-1 disabled:scale-100 disabled:translate-y-0"
            >
              {isLoading ? "Creating Poll..." : "Create Poll"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
