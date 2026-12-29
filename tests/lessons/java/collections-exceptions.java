public void check() {
  var r = new TicketRegister(); r.add(ticket("TCK-102", "ravi")); fails(IllegalArgumentException.class, () -> r.add(ticket("TCK-102", "asha")));
  same("ravi", r.get("TCK-102").getOwner()); fails(TicketNotFoundException.class, () -> r.get("TCK-9")); fails(UnsupportedOperationException.class, () -> r.all().clear());
}
