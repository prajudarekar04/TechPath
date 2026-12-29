public void check() {
  var t = new Ticket("TCK-102", "Layout", "ravi"); fails(IllegalStateException.class, t::approve); t.submitForReview(); t.approve(); same(TicketState.APPROVED, t.getState());
  fails(NullPointerException.class, () -> new Ticket("TCK-1", null, "ravi"));
}
