@RestController static class Fails { @GetMapping("/{x}") String get(@PathVariable("x") String x) { throw switch (x) { case "a" -> new TicketNotFoundException("TCK-9"); case "b" -> new IllegalStateException("is OPEN"); default -> new RuntimeException("secret"); }; } }
public void check() throws Exception {
  var mvc = org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(new Fails()).setControllerAdvice(new ApiExceptionHandler()).build();
  for (var e : Map.of("a", 404, "b", 409, "c", 500).entrySet()) { var r = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/" + e.getKey())).andReturn().getResponse(); same(e.getValue(), r.getStatus()); yes(!r.getContentAsString().contains("secret"), "details are sent to the user"); }
}
