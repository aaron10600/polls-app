"use client";

import { useRouter } from "next/navigation";
import { Plus, Vote, TrendingUp, Users } from "lucide-react";
import Navbar from "@/components/navbar";

export default function HomePage() {
  const router = useRouter();

  const navigateToCreate = () => {
    router.push("/create");
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar />

      <div className="max-w-md mx-auto pt-8 px-4">
        <div className="bg-gray-800 shadow-2xl border-2 border-gray-700 rounded-2xl overflow-hidden">
          <div className="bg-purple-600 text-white p-6">
            <div className="flex items-center justify-center">
              <Vote className="w-6 h-6 mr-3" />
              <h1 className="text-2xl font-bold">Poll Creator</h1>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Welcome Section */}
            <div className="text-center space-y-4">
              <h2 className="text-xl font-bold text-white">
                Create and Share Polls
              </h2>
              <p className="text-gray-400 text-lg">
                Get instant feedback from your audience with beautiful,
                customizable polls
              </p>
            </div>

            {/* Features */}
            <div className="space-y-4">
              <div className="flex items-center space-x-3 text-gray-300">
                <Users className="w-5 h-5 text-purple-400" />
                <span>Multiple voting options</span>
              </div>
              <div className="flex items-center space-x-3 text-gray-300">
                <TrendingUp className="w-5 h-5 text-purple-400" />
                <span>Real-time results</span>
              </div>
              <div className="flex items-center space-x-3 text-gray-300">
                <Vote className="w-5 h-5 text-purple-400" />
                <span>Custom expiration dates</span>
              </div>
            </div>

            {/* Create Poll Button */}
            <button
              onClick={navigateToCreate}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white font-bold py-5 rounded-xl text-xl shadow-lg transform transition-all duration-200 hover:scale-105 hover:-translate-y-1 flex items-center justify-center"
            >
              <Plus className="w-6 h-6 mr-3" />
              Create New Poll
            </button>

            {/* Additional Info */}
            <div className="bg-gray-700 p-5 rounded-xl border-2 border-gray-600 text-center">
              <p className="text-gray-300 text-sm">
                Start creating engaging polls in seconds. Share with your
                audience and watch the results come in live!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
