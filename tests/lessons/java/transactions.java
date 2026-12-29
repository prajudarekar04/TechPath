static class Ticket { String s; Ticket(String s) { this.s = s; } String getState() { return s; } void setState(String x) { s = x; } Long getId() { return 7L; } }
static class InvalidStateException extends RuntimeException { InvalidStateException(String n, String s) { super(n + s); } }
record HistoryEntry(long id, String state, String by) {} record TicketApproved(String number) {}
interface Repo { Optional<Ticket> findByNumber(String n); } interface Tasks { void completeOpenTask(long id); } interface History { void save(HistoryEntry e); } interface Mail { void sendApproved(String n); }
static Repo repository; static Tasks taskRepository; static History historyRepository; static ApplicationEventPublisher events; static Mail mailService;
public void check() {
  var t = new Ticket("UNDER_REVIEW"); var did = new ArrayList<Object>(); repository = n -> n.equals("a") ? Optional.of(t) : Optional.empty(); taskRepository = did::add; historyRepository = did::add; events = did::add; mailService = did::add;
  approve("a", "asha"); same("APPROVED", t.s); same(3, did.size()); fails(InvalidStateException.class, () -> approve("a", "asha")); fails(NotFoundException.class, () -> approve("b", "asha")); same(3, did.size());
}
