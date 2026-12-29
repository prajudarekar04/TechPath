record Chunk(String id, float[] vector) {} static double cosine(float[] a, float[] b) { return a[0] * b[0]; } static float[] questionVector = {1}; static List<Chunk> allowedChunks = List.of(new Chunk("low", new float[] {.4f}), new Chunk("b", new float[] {.69f}), new Chunk("a", new float[] {.81f}), new Chunk("c", new float[] {.6f}), new Chunk("d", new float[] {.56f}));
// before
// after
same(List.of("a", "b", "c"), hits.stream().map(h -> h.chunk().id()).toList());
