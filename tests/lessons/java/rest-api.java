public record TicketResponse(String number, String title, TicketState state, String owner) {}
interface TicketService { List<TicketResponse> findByState(TicketState s, int page, int size); TicketResponse create(CreateTicket c); }
public void check() throws Exception {
  var service = Mockito.mock(TicketService.class); Mockito.when(service.create(Mockito.any())).thenReturn(new TicketResponse("TCK-105", "A", TicketState.OPEN, "ravi"));
  var mvc = org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(new TicketController(service)).build();
  var post = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/tickets").contentType("application/json");
  var ok = mvc.perform(post.content("{\"title\":\"A\",\"owner\":\"ravi\"}")).andReturn().getResponse(); same(201, ok.getStatus()); same("/api/tickets/TCK-105", ok.getHeader("Location"));
  same(400, mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/tickets").contentType("application/json").content("{\"title\":\"\"}")).andReturn().getResponse().getStatus());
  mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/tickets?state=OPEN&page=-1&size=5000")); Mockito.verify(service).findByState(TicketState.OPEN, 0, 100);
}
