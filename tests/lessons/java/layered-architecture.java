static TicketRepository repository; static Service service;
interface Service { TicketResponse findByNumber(String n); }
public void check() {
  repository = Mockito.mock(TicketRepository.class); Mockito.when(repository.findByNumber("TCK-102")).thenReturn(Optional.of(ticket("TCK-102", "ravi"))); Mockito.when(repository.findByNumber("x")).thenReturn(Optional.empty());
  service = this::findByNumber; same("ravi", get("TCK-102").owner()); fails(TicketNotFoundException.class, () -> get("x"));
}
