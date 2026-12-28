"use client";

export function ConfirmButton({ question, children }: { question: string; children: string }) {
  return (
    <button
      className="plain"
      onClick={(e) => {
        if (!confirm(question)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
