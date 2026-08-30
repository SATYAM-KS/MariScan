import React from 'react';
import ReactMarkdown from 'react-markdown';
import readme from '../../README.md?raw';

export const Documentation: React.FC = () => {
  return (
    <div className="h-full w-full overflow-y-auto p-6 md:p-8 custom-scrollbar">
      <div className="max-w-4xl mx-auto bg-slate-900/60 border border-slate-800 rounded-xl p-8">
        <article className="prose prose-invert prose-slate max-w-none prose-img:rounded-xl prose-img:border prose-img:border-slate-800">
          <ReactMarkdown>{readme}</ReactMarkdown>
        </article>
      </div>
    </div>
  );
};
