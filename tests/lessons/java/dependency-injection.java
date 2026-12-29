public interface TicketRepository { Optional<Ticket> findByNumber(String n); }
public void check() {
  var t = ticket("TCK-102", "ravi"); var sent = new ArrayList<String>(); var s = new TicketService(n -> n.equals("TCK-102") ? Optional.of(t) : Optional.empty(), (n, title) -> sent.add(n));
  s.submitForReview("TCK-102"); same(List.of("TCK-102"), sent); fails(IllegalStateException.class, () -> s.submitForReview("TCK-102")); same(1, sent.size()); fails(TicketNotFoundException.class, () -> s.submitForReview("x"));
}
