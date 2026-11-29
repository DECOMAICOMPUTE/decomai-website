// Words brighten in order as the statement scrolls up into reading position, and
// are fully lit well before it reaches the middle of the screen. Browsers without
// scroll-driven animations, and reduced motion, simply show the text.
export function ScrollWords({ text }: { text: string }) {
  return (
    <span className="scroll-words">
      {text.split(" ").map((word, i) => (
        <span key={i} className="scroll-word" style={{ "--i": i } as React.CSSProperties}>
          {word}{" "}
        </span>
      ))}
    </span>
  );
}
