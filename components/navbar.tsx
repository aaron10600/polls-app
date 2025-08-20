"use client";

import { useRouter, usePathname } from "next/navigation";
import { Vote, Plus, Home } from "lucide-react";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <nav className="bg-gray-800 border-b-2 border-gray-700 shadow-lg">
      <div className="max-w-md mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo/Brand */}
          <button
            onClick={() => router.push("/")}
            className="flex items-center space-x-2 text-white hover:text-purple-400 transition-colors"
          >
            <Vote className="w-6 h-6" />
            <span className="font-bold text-lg">Poll Creator</span>
          </button>

          {/* Navigation Links */}
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.push("/")}
              className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors ${
                pathname === "/"
                  ? "bg-purple-600 text-white"
                  : "text-gray-300 hover:text-white hover:bg-gray-700"
              }`}
            >
              <Home className="w-4 h-4" />
              <span className="text-sm font-medium">Home</span>
            </button>

            <button
              onClick={() => router.push("/create")}
              className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors ${
                pathname === "/create"
                  ? "bg-purple-600 text-white"
                  : "text-gray-300 hover:text-white hover:bg-gray-700"
              }`}
            >
              <Plus className="w-4 h-4" />
              <span className="text-sm font-medium">Create</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
