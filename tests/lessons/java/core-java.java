public void check() throws Exception {
  same("Update checkout page layout (urgent)\nfalse\ntrue\nfalse\ntrue\n", printed(() -> ReferencePitfalls.main(new String[0])));
}
