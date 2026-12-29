import java.util.regex.Pattern;
record Chunk(String t) {} record SourceLink(String id) { static SourceLink from(String id, Chunk c) { return new SourceLink(id); } } record CheckedAnswer(String a, List<SourceLink> sources, boolean needsReview) {}
public void check() { var sent = Map.of("S1", new Chunk("x")); var ok = check("Disabled [S1]. Really [S1].", sent); same(1, ok.sources().size()); yes(!ok.needsReview(), "good"); yes(check("Text [S9] [S1]", sent).needsReview(), "unknown source"); yes(check("No source", sent).needsReview(), "none"); }
