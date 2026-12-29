public void check() { fails(IllegalArgumentException.class, () -> cosine(new float[1], new float[2])); }
// before
// after
near(0.99, cosine(question, tg07), 0.005); near(0.27, cosine(question, calendar), 0.005);
