record TicketSummary(String text) {} interface Q { TicketSummary load(String n); } static int loads; static Q summaryQuery = n -> new TicketSummary(n + ++loads);
interface Access { void requireReadAccess(String u, String n); } static Access accessService = (u, n) -> { if (!u.equals("ravi")) throw new org.springframework.security.access.AccessDeniedException(n); }; static SummaryService summaryService;
@Configuration @EnableCaching static class Config { @Bean CacheManager cacheManager() { return new ConcurrentMapCacheManager(); } }
public void check() {
  try (var ctx = new AnnotationConfigApplicationContext(Config.class, SummaryService.class)) { summaryService = ctx.getBean(SummaryService.class);
    same("a1", summary("a", () -> "ravi").text()); same("a1", summary("a", () -> "ravi").text()); fails(org.springframework.security.access.AccessDeniedException.class, () -> summary("a", () -> "neha")); summaryService.evictSummary("a"); same("a2", summary("a", () -> "ravi").text()); }
}
