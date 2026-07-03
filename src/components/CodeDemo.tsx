"use client";

import React, { useState } from "react";
import { CheckCircleIcon, CodeIcon, ZapIcon } from "@/components/icons";

/** Interactive code demo showing AI problem-solving for technical interviews */
export default function CodeDemo() {
  const [showSolution, setShowSolution] = useState(false);

  return (
    <section className="py-20 bg-white">
      <div className="container-page">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Screenshot & Solve — AI Tackles Any Exam Question Instantly
          </h2>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {["Real-Time Response", "Precise Analysis", "All Question Types", "Code/MCQ/Diagrams/Logic/Language"].map(
              (tag) => (
                <span
                  key={tag}
                  className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full font-medium"
                >
                  {tag}
                </span>
              )
            )}
          </div>
        </div>

        {/* Code demo panel */}
        <div className="max-w-3xl mx-auto">
          <div className="bg-gray-950 rounded-2xl border border-gray-800 overflow-hidden shadow-2xl">
            {/* Title bar */}
            <div className="flex items-center gap-2 px-4 py-3 bg-gray-900 border-b border-gray-800">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <div className="w-3 h-3 rounded-full bg-green-500" />
              </div>
              <span className="ml-3 text-xs text-gray-400 font-mono">
                problem.py
              </span>
              <span className="ml-auto text-xs text-gray-500">AI Smart Solver</span>
            </div>

            {/* Code area */}
            <div className="p-6 font-mono text-sm leading-relaxed">
              {/* Problem */}
              <div className="text-gray-400">
                <span className="text-gray-600"># Palindrome Check</span>
                {"\n"}
                <span className="text-purple-400">def</span>{" "}
                <span className="text-blue-400">is_palindrome</span>(
                <span className="text-orange-300">s</span>:{" "}
                <span className="text-green-400">str</span>) →{" "}
                <span className="text-green-400">bool</span>:
                {"\n"}
                {"  "}
                <span className="text-gray-500"># TODO: Implement this function</span>
                {"\n"}
                {"  "}
                <span className="text-purple-400">pass</span>
              </div>

              {/* AI Solution (revealed on click) */}
              {showSolution && (
                <div className="mt-6 pt-6 border-t border-gray-800 animate-fade-in">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircleIcon size={16} />
                    <span className="text-green-400 text-xs font-semibold">
                      AI Solution Complete
                    </span>
                  </div>
                  <div className="text-gray-300">
                    <span className="text-purple-400">def</span>{" "}
                    <span className="text-blue-400">is_palindrome</span>(
                    <span className="text-orange-300">s</span>:{" "}
                    <span className="text-green-400">str</span>) →{" "}
                    <span className="text-green-400">bool</span>:
                    {"\n"}
                    {"  "}
                    <span className="text-gray-500"># Preprocess: lowercase + remove spaces</span>
                    {"\n"}
                    {"  "}
                    s = s.lower().replace(
                    <span className="text-yellow-300">&apos; &apos;</span>,{" "}
                    <span className="text-yellow-300">&apos;&apos;</span>)
                    {"\n"}
                    {"  "}
                    <span className="text-purple-400">return</span> s == s[:
                    <span className="text-orange-300">:-1</span>]
                  </div>

                  {/* Complexity analysis */}
                  <div className="mt-4 p-3 bg-gray-900 rounded-lg text-xs text-gray-400">
                    <div className="font-semibold text-gray-300 mb-1">
                      📊 Complexity Analysis
                    </div>
                    <div>Time Complexity: O(n) — iterates through the string once</div>
                    <div>Space Complexity: O(n) — creates a new string</div>
                  </div>
                </div>
              )}
            </div>

            {/* Action bar */}
            <div className="px-6 py-4 bg-gray-900 border-t border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-4 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <ZapIcon size={12} />
                  Live Analysis
                </span>
                <span className="flex items-center gap-1">
                  <CodeIcon size={12} />
                  Python
                </span>
              </div>
              <button
                onClick={() => setShowSolution(!showSolution)}
                className="text-xs bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                {showSolution ? "Hide Solution" : "View AI Solution"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
