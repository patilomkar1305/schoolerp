"use client";

import { useState } from "react";

interface CmsTab {
  id: string;
  label: string;
  content: React.ReactNode;
}

export function CmsTabs({ tabs }: { tabs: CmsTab[] }) {
  const [activeId, setActiveId] = useState(tabs[0]?.id);
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveId(tab.id)}
            className={`px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab.id === active?.id
                ? "border-b-2 border-accent text-primary"
                : "text-muted-foreground hover:text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {active?.content}
    </div>
  );
}