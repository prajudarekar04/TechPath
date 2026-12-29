public interface TicketRepository { Optional<Ticket> findByNumber(String n); } public interface ReviewNotifier { void reviewRequested(String n, String t); }
static class TicketService { final TicketRepository repository; final ReviewNotifier notifier; TicketService(TicketRepository r, ReviewNotifier n) { repository = r; notifier = n; }
  void submitForReview(String n) { var t = repository.findByNumber(n).orElseThrow(); t.submitForReview(); notifier.reviewRequested(t.getNumber(), t.getTitle()); } }
public void check() throws Exception {
  var a = new TicketServiceTest(); try (var m = MockitoAnnotations.openMocks(a)) { a.submittingAnOpenRequestInformsReviewers(); } var b = new TicketServiceTest(); try (var m = MockitoAnnotations.openMocks(b)) { b.submittingTwiceIsRefusedAndSendsNothing(); }
}
