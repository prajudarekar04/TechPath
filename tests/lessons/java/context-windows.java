static List<String> lines = IntStream.range(0, 100).mapToObj(i -> i == 50 ? "ERROR WF-2041" : "line " + i).toList();
// before
// after
same(41, extract.split("\n").length); yes(extract.startsWith("line 20\n"), "start"); same("", around(lines, "XX", 1, 1)); same("line 0", around(lines, "line 0", 5, 0));
