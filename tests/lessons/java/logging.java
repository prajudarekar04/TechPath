static class ReviewTaskAssigner {} record Assignee(boolean enabled, String id) {} static Assignee assignee = new Assignee(false, "u-318"); static Ticket request = ticket("TCK-102", "ravi");
public void check() throws Exception {
  var seen = new ArrayList<String>(); new RequestIdFilter().doFilter(new org.springframework.mock.web.MockHttpServletRequest(), new org.springframework.mock.web.MockHttpServletResponse(), (a, b) -> seen.add(MDC.get("requestId")));
  same(8, seen.getFirst().length()); same(null, MDC.get("requestId"));
}
// before
// after
