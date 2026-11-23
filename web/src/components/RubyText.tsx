interface RubyTextProps {
  kanji: string;
  furigana?: string;
  showFurigana?: boolean;
}

export function RubyText({ kanji, furigana, showFurigana = true }: RubyTextProps) {
  if (!furigana || !showFurigana || kanji === furigana) {
    return <span>{kanji}</span>;
  }

  return (
    <ruby>
      {kanji}
      <rp>(</rp>
      <rt>{furigana}</rt>
      <rp>)</rp>
    </ruby>
  );
}
