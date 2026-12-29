interface Info { String embeddingModelId(); } static Info indexInfo = () -> "m1"; static EmbeddingClient embeddings = new EmbeddingClient() { public String modelId() { return "m1"; } public float[] embed(String s) { return new float[] {1}; } };
public void check() { same(1, embedQuestion("q").length); indexInfo = () -> "m2"; fails(IllegalStateException.class, () -> embedQuestion("q")); }
