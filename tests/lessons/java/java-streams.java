public void check() {
  var a = ticket("TCK-103", "ravi"); var b = ticket("TCK-102", "ravi"); var c = ticket("TCK-104", "asha"); var d = ticket("TCK-101", "asha"); d.setState("RESOLVED");
  same(List.of("TCK-104", "TCK-102", "TCK-103"), new WorkloadReport().unfinished(List.of(a, b, c, d)).stream().map(RequestSummary::number).toList());
  same(Map.of(TicketState.OPEN, 3L, TicketState.RESOLVED, 1L), new WorkloadReport().countByState(List.of(a, b, c, d)));
}
