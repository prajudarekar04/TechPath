record T(String question, String expectedChunkId) {} static List<T> testSet = List.of(new T("a", "1"), new T("b", "9")); static CurrentUser testUser; static List<String> search(String q, CurrentUser u, int k) { return List.of("1", "2"); }
// before
// after
near(0.5, recallAt5, 1e-9); same(List.of("b", "a"), fuse(List.of(List.of("a", "b"), List.of("b", "c")), 2));
