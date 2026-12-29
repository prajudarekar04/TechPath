static ObjectMapper mapper = new ObjectMapper();
public void check() {
  var ok = "{\"errorCode\":\"WF-2041\",\"causeFound\":true,\"likelyCause\":\"Disabled\",\"nextChecks\":[\"a\"],\"category\":\"WORKFLOW\"}"; yes(read(ok, "WF-2041").isPresent(), "good answer"); yes(read(ok, "LG-1").isEmpty(), "other code"); yes(read(ok.replace("\"Disabled\"", "null"), "WF-2041").isEmpty(), "no cause");
  for (var x : List.of("{", "null", "{}", ok.replace("WORKFLOW", "PIZZA"), "Sure! " + ok)) yes(read(x, "WF-2041").isEmpty(), x);
}
