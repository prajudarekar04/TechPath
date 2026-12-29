static class Ticket extends Shared.Ticket { Instant at; Ticket(Instant at) { super("TCK-103", "t", "meera"); this.at = at; } Instant getUpdatedAt() { return at; } }
public void check() {
  var p = new OverduePolicy(); var now = clock.instant(); yes(p.isOverdue(new Ticket(now.minus(Duration.ofDays(8))), now), "8 days"); yes(!p.isOverdue(new Ticket(now.minus(Duration.ofDays(6))), now), "6 days");
  try { p.isOverdue(new Ticket(null), now); throw new AssertionError(); } catch (NullPointerException e) { yes(e.getMessage().startsWith("Cannot invoke \"java.time.Instant.isBefore(java.time.Instant)\" because the return value of \"") && e.getMessage().endsWith("getUpdatedAt()\" is null"), e.getMessage()); }
}
