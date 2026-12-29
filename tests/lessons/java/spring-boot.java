record RequestSummary(String number, String title, String owner) {}
static class TicketRegister { final List<Ticket> l = new ArrayList<>(); void add(Ticket t) { l.add(t); } List<Ticket> all() { return l; } }
public void check() { same("TCK-102", new TicketController(new SmartDeskApplication().ticketRegister()).list().getFirst().number()); }
