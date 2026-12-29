public void check() { var c = chunkSection("TG-07 > 4.2", "aaaa\n\nbbbb\n\ncccc", 11); same(List.of("TG-07 > 4.2\naaaa\n\nbbbb", "TG-07 > 4.2\ncccc"), c); same(1, chunkSection("h", "x".repeat(99), 10).size()); same(0, chunkSection("h", "", 10).size()); }
// before
// after
